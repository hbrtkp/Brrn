// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.ActivityRecording as Rec;
using Toybox.Activity as Activity;
using Toybox.FitContributor as Fit;
using Toybox.System as Sys;

// What one recording contains.
const REC_COLD = 0;      // "Cold plunge" activity
const REC_SAUNA = 1;     // "Sauna" activity
const REC_COMBINED = 2;  // whole session as one activity with laps

// FIT field ids - must match resources/fit/fitcontributions.xml
const FIELD_WATER_TEMP = 0;
const FIELD_SAUNA_TEMP = 1;
const FIELD_WATER_TYPE = 2;
const FIELD_HR_MIN = 3;
const FIELD_SETTLE = 4;
const FIELD_FEELING = 5;
const FIELD_ROUNDS = 6;
const FIELD_COLD_TIME = 7;
const FIELD_SAUNA_TIME = 8;
const FIELD_HRV = 9;          // per-second record field (graph)
const FIELD_HRV_AVG = 10;     // session field
const FIELD_RESP = 11;        // record: breaths per minute (graph)
const FIELD_STRESS = 12;      // record: stress 0-100 (graph)
const FIELD_BB_START = 13;    // session: Body Battery before
const FIELD_BB_END = 14;      // session: Body Battery after
const FIELD_RESP_AVG = 15;    // session: average respiration
const FIELD_STRESS_AVG = 16;  // session: average stress
const FIELD_AIR = 17;         // lap: air temperature
const FIELD_FEELS = 18;       // lap: feels-like temperature
const FIELD_WIND = 19;        // lap: wind, km/h
const FIELD_HUMID = 20;       // lap: relative humidity
const FIELD_PHASE = 21;       // lap: "Sauna" / "Mors" (combined session activity)
const FIELD_SAUNA_TYPE = 22;      // session: sauna type ("Sauna" activity)
const FIELD_SAUNA_TYPE_LAP = 23;  // lap: sauna type (combined session activity, one per sauna lap)

// Two limits apply per message type (session / lap / record): at most 16 developer
// fields and at most 32 bytes. The 16-field limit is reported by developers on the
// Garmin forum (it is shared with data fields running in the same activity); the
// 32-byte limit is in the API documentation of Session.createField.
// Worst case = combined session activity: 14 session fields, 3 record fields. Session message:
//   water 1 + sauna 1 + water type 14 + HR min 1 + settle 2 + feeling 1 + rounds 1 + cold time 2
//   + sauna time 2 + HRV avg 2 + Body Battery 1 + 1 + respiration avg 1 + stress avg 1 = 31 bytes
// Record message: HRV 2 + respiration 1 + stress 1 = 4 bytes
// Lap message (separate budget): air 1 + feels like 1 + wind 1 + humidity 1 + phase name 8
//   + sauna type 14 = 26 bytes
// "Sauna" activity, session message: sauna temp 1 + sauna type 14 + feeling 1 + HRV avg 2
//   + respiration avg 1 + stress avg 1 + Body Battery 1 + 1 = 22 bytes
// The combined activity has no room for the sauna type in its session message
// (31 of 32 bytes), so there it is written per lap.
const WATER_TYPE_BYTES = 14;     // 13 bytes of UTF-8 text + terminator
const SAUNA_TYPE_BYTES = 14;     // the same for the sauna type

// Moment of the last save(), shared by all sessions: the watch needs a few
// seconds to finish writing a file before a new recording may start, also
// when the next session is started right after the previous one was saved.
var gLastSaveMs = null;

// Garmin has no "sauna" or "cold plunge" activity type and Connect IQ apps
// cannot add one, so activities are saved as type "Other" with their own name.
// The watch allows only ONE recording at a time - that is why a session
// session is saved either phase by phase or as one combined activity.
class Recorder {

    var session = null;
    var kind = REC_COLD;
    var savedCount = 0;

    var fHrMin = null;
    var fSettle = null;
    var fFeeling = null;
    var fRounds = null;
    var fColdTime = null;
    var fSaunaTime = null;
    var fHrv = null;
    var fHrvAvg = null;
    var hrvSum = 0;
    var hrvN = 0;
    var fResp = null;
    var fStress = null;
    var fRespAvg = null;
    var fStressAvg = null;
    var respSum = 0;
    var respN = 0;
    var stressSum = 0;
    var stressN = 0;
    var fPhase = null;
    var fBbStart = null;
    // values known before the recording starts; on a real watch a value set
    // before session.start() is lost, so they are written after the start
    var fWaterT = null;
    var fWaterType = null;
    var fSaunaT = null;
    var vWaterT = null;
    var vWaterType = null;
    var vSaunaT = null;
    var fAir = null;
    var fFeels = null;
    var fWind = null;
    var fHumid = null;
    var vWeather = null;
    var fBbEnd = null;
    // summary values (known during or after a phase); written again just before saving
    var vHrMin = null;
    var vSettle = null;
    var vFeeling = null;
    var vBbStart = null;
    var vBbEnd = null;
    var vRounds = null;
    var vColdTime = null;
    var vSaunaTime = null;
    var vPhase = null;
    var fSaunaType = null;      // session field ("Sauna" activity) or lap field (combined activity)
    var vSaunaType = null;
    var lapPending = false;     // one-activity session: close the lap of the finished phase when the next one starts

    function initialize() {
    }

    function isOpen() {
        return session != null;
    }

    // For a few seconds after saving the watch is still writing the file;
    // starting a new recording in that window is unreliable.
    function busy() {
        return gLastSaveMs != null && (Sys.getTimer() - gLastSaveMs) < 3000;
    }

    // Creates and starts a new recording.
    // weather = [air, feelsLike, windKmh, humidity] or null
    function open(k, name, waterTemp, saunaTemp, waterTypeName, weather, saunaTypeName) {
        if (!(Toybox has :ActivityRecording)) {
            return;
        }
        kind = k;
        clearFields();

        try {
            session = Rec.createSession({
                :name => name,
                :sport => Activity.SPORT_GENERIC,
                :subSport => Activity.SUB_SPORT_GENERIC
            });

            var S = Fit.MESG_TYPE_SESSION;
            var hasCold = (k != REC_SAUNA);
            var hasSauna = (k != REC_COLD);

            if (hasCold) {
                if (waterTemp != null) {
                    fWaterT = session.createField("water_temp", FIELD_WATER_TEMP, Fit.DATA_TYPE_SINT8, { :mesgType => S, :units => "C" });
                    vWaterT = waterTemp;
                }
                if (waterTypeName != null) {
                    // All developer fields of one FIT message share 32 bytes, so the
                    // text gets WATER_TYPE_BYTES of them (text + terminator).
                    fWaterType = session.createField("water_type", FIELD_WATER_TYPE, Fit.DATA_TYPE_STRING, { :mesgType => S, :count => WATER_TYPE_BYTES });
                    vWaterType = fitText(waterTypeName, WATER_TYPE_BYTES - 1);
                }
                fHrMin = session.createField("hr_min", FIELD_HR_MIN, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "bpm" });
                fSettle = session.createField("settle_time", FIELD_SETTLE, Fit.DATA_TYPE_UINT16, { :mesgType => S, :units => "s" });
            }
            if (hasSauna && saunaTemp != null) {
                fSaunaT = session.createField("sauna_temp", FIELD_SAUNA_TEMP, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "C" });
                vSaunaT = (saunaTemp < 0) ? 0 : saunaTemp;
            }
            if (k == REC_SAUNA && saunaTypeName != null) {
                fSaunaType = session.createField("sauna_type", FIELD_SAUNA_TYPE, Fit.DATA_TYPE_STRING, { :mesgType => S, :count => SAUNA_TYPE_BYTES });
                vSaunaType = fitText(saunaTypeName, SAUNA_TYPE_BYTES - 1);
            }
            fFeeling = session.createField("feeling", FIELD_FEELING, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "/5" });
            if (k == REC_COMBINED) {
                fRounds = session.createField("rounds", FIELD_ROUNDS, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "x" });
                fColdTime = session.createField("cold_time", FIELD_COLD_TIME, Fit.DATA_TYPE_UINT16, { :mesgType => S, :units => "s" });
                fSaunaTime = session.createField("sauna_time", FIELD_SAUNA_TIME, Fit.DATA_TYPE_UINT16, { :mesgType => S, :units => "s" });
            }

            fHrv = session.createField("hrv_rmssd", FIELD_HRV, Fit.DATA_TYPE_UINT16, { :mesgType => Fit.MESG_TYPE_RECORD, :units => "ms" });
            fHrvAvg = session.createField("hrv_avg", FIELD_HRV_AVG, Fit.DATA_TYPE_UINT16, { :mesgType => S, :units => "ms" });
            var R = Fit.MESG_TYPE_RECORD;
            fResp = session.createField("respiration", FIELD_RESP, Fit.DATA_TYPE_UINT8, { :mesgType => R, :units => "brpm" });
            fStress = session.createField("stress", FIELD_STRESS, Fit.DATA_TYPE_UINT8, { :mesgType => R, :units => "/100" });
            fRespAvg = session.createField("resp_avg", FIELD_RESP_AVG, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "brpm" });
            fStressAvg = session.createField("stress_avg", FIELD_STRESS_AVG, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "/100" });
            fBbStart = session.createField("bb_start", FIELD_BB_START, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "/100" });
            fBbEnd = session.createField("bb_end", FIELD_BB_END, Fit.DATA_TYPE_UINT8, { :mesgType => S, :units => "/100" });

            if (weather != null && k != REC_SAUNA) {
                setWeather(weather[0], weather[1], weather[2], weather[3]);
            }
            if (k == REC_COMBINED) {
                fPhase = session.createField("phase", FIELD_PHASE, Fit.DATA_TYPE_STRING, { :mesgType => Fit.MESG_TYPE_LAP, :count => 8 });
                fSaunaType = session.createField("sauna_type_lap", FIELD_SAUNA_TYPE_LAP, Fit.DATA_TYPE_STRING, { :mesgType => Fit.MESG_TYPE_LAP, :count => SAUNA_TYPE_BYTES });
            }

            session.start();
            applyAll();
            // a start that fails (the watch refuses it right after a save) leaves the
            // session created but not recording: the phase still runs, only nothing is written
        } catch (e) {
            // the watch could not create or fill the recording: drop it, keep the app running
            if (session != null) {
                try {
                    session.discard();
                } catch (e2) {
                }
            }
            session = null;
            clearFields();
        }
    }

    // Forgets every field and value of the previous recording. A field object
    // belongs to one recording; using it after that recording was closed is an error.
    function clearFields() {
        fWaterT = null;
        fWaterType = null;
        fSaunaT = null;
        fAir = null;
        fFeels = null;
        fWind = null;
        fHumid = null;
        fHrMin = null;
        fSettle = null;
        fFeeling = null;
        fRounds = null;
        fColdTime = null;
        fSaunaTime = null;
        fHrv = null;
        fHrvAvg = null;
        fResp = null;
        fStress = null;
        fRespAvg = null;
        fStressAvg = null;
        fBbStart = null;
        fBbEnd = null;
        fPhase = null;
        fSaunaType = null;
        vSaunaType = null;
        vWaterT = null;
        vWaterType = null;
        vSaunaT = null;
        vWeather = null;
        vHrMin = null;
        vSettle = null;
        vFeeling = null;
        vBbStart = null;
        vBbEnd = null;
        vRounds = null;
        vColdTime = null;
        vSaunaTime = null;
        vPhase = null;
        lapPending = false;
        hrvSum = 0;
        hrvN = 0;
        respSum = 0;
        respN = 0;
        stressSum = 0;
        stressN = 0;
    }

    function pause() {
        try {
            if (session != null && session.isRecording()) {
                session.stop();
            }
        } catch (e) {
        }
    }

    function resume() {
        try {
            if (session != null && !session.isRecording()) {
                session.start();
                if (lapPending) {
                    // closes the lap of the previous phase (its name is still set), so
                    // that every phase is one lap and no empty lap is left at the end
                    lapPending = false;
                    session.addLap();
                }
                applyAll();
            }
        } catch (e) {
        }
    }

    // One-activity session: the phase that just ended becomes a lap when the next phase starts.
    function lap() {
        lapPending = true;
    }

    function setHrMin(v) {
        if (v != null) {
            vHrMin = v;
        }
        applyAll();
    }

    function setSettle(v) {
        if (v != null) {
            vSettle = v;
        }
        applyAll();
    }

    // Called once per second while recording, with the current RMSSD (ms).
    function setHrv(v) {
        try {
            if (fHrv == null || v == null || session == null || !session.isRecording()) {
                return;
            }
            if (v > 65000) {
                v = 65000;
            }
            fHrv.setData(v);
            hrvSum += v;
            hrvN += 1;
            fHrvAvg.setData(hrvSum / hrvN);
        } catch (e) {
        }
    }

    // Called once per second while recording. Values the watch does not
    // provide (null) or that are out of range are simply not written.
    function setBody(resp, stress) {
        try {
            if (session == null || !session.isRecording()) {
                return;
            }
            if (fResp != null && resp != null && resp > 0 && resp < 100) {
                fResp.setData(resp);
                respSum += resp;
                respN += 1;
                fRespAvg.setData(respSum / respN);
            }
            if (fStress != null && stress != null && stress >= 0 && stress <= 100) {
                fStress.setData(stress);
                stressSum += stress;
                stressN += 1;
                fStressAvg.setData(stressSum / stressN);
            }
        } catch (e) {
        }
    }

    // Weather at the place of the plunge, stored with the lap(s) of the activity.
    // Must be called right after open(); null values are left out.
    function setWeather(air, feels, wind, humid) {
        if (session == null) {
            return;
        }
        try {
            var L = Fit.MESG_TYPE_LAP;
            if (air != null && air > -100 && air < 100) {
                fAir = session.createField("air_temp", FIELD_AIR, Fit.DATA_TYPE_SINT8, { :mesgType => L, :units => "C" });
            }
            if (feels != null && feels > -100 && feels < 100) {
                fFeels = session.createField("feels_like", FIELD_FEELS, Fit.DATA_TYPE_SINT8, { :mesgType => L, :units => "C" });
            }
            if (wind != null && wind >= 0 && wind < 250) {
                fWind = session.createField("wind", FIELD_WIND, Fit.DATA_TYPE_UINT8, { :mesgType => L, :units => "km/h" });
            }
            if (humid != null && humid >= 0 && humid <= 100) {
                fHumid = session.createField("humidity", FIELD_HUMID, Fit.DATA_TYPE_UINT8, { :mesgType => L, :units => "%" });
            }
            vWeather = [air, feels, wind, humid];
        } catch (e) {
        }
    }

    // Writes every remembered value into its field. On a real watch a value
    // set while the recording is not running is lost (seen in the activity
    // files of version 1.0.0), so this is called after every start / resume,
    // whenever a value changes, and once more just before saving - then with
    // the recording running.
    function applyAll() {
        if (session == null) {
            return;
        }
        try {
            if (!session.isRecording()) {
                return;
            }
            put(fWaterT, vWaterT);
            put(fWaterType, vWaterType);
            put(fSaunaT, vSaunaT);
            if (vWeather != null) {
                put(fAir, vWeather[0]);
                put(fFeels, vWeather[1]);
                put(fWind, vWeather[2]);
                put(fHumid, vWeather[3]);
            }
            put(fHrMin, vHrMin);
            put(fSettle, vSettle);
            put(fFeeling, vFeeling);
            put(fBbStart, vBbStart);
            put(fBbEnd, vBbEnd);
            put(fRounds, vRounds);
            put(fColdTime, vColdTime);
            put(fSaunaTime, vSaunaTime);
            put(fPhase, vPhase);
            put(fSaunaType, vSaunaType);
        } catch (e) {
        }
    }

    function put(field, value) {
        if (field != null && value != null) {
            field.setData(value);
        }
    }

    // Name of the phase the current lap belongs to (combined session activity).
    // Name of the phase the current lap belongs to (combined session activity).
    function setPhase(name) {
        if (name == null) {
            return;
        }
        vPhase = fitText(name, 7);
        applyAll();
    }

    // One-activity session: the type of the sauna of the current lap
    // ("-" for a plunge or when the question was skipped; a lap field keeps
    // its last value, so every lap must set one).
    function setSaunaType(name) {
        if (kind != REC_COMBINED) {
            return;
        }
        vSaunaType = (name == null) ? "-" : fitText(name, SAUNA_TYPE_BYTES - 1);
        applyAll();
    }

    // Cuts a text so that its UTF-8 form fits into maxBytes (FIT string fields have a fixed size).
    function fitText(text, maxBytes) {
        var t = text;
        while (t.length() > 1 && t.toUtf8Array().size() > maxBytes) {
            t = t.substring(0, t.length() - 1);
        }
        return t;
    }

    // Body Battery (0-100) at the start of the session and now.
    // Body Battery (0-100) at the start of the session and now.
    function setBodyBattery(before, after) {
        if (before != null && before >= 0 && before <= 100) {
            vBbStart = before;
        }
        if (after != null && after >= 0 && after <= 100) {
            vBbEnd = after;
        }
        applyAll();
    }

    function setFeeling(v) {
        if (v != null && v >= 1 && v <= 5) {
            vFeeling = v;
        }
        applyAll();
    }

    function setTotals(rounds, coldSec, saunaSec) {
        vRounds = (rounds > 255) ? 255 : rounds;
        vColdTime = (coldSec > 65000) ? 65000 : coldSec;
        vSaunaTime = (saunaSec > 65000) ? 65000 : saunaSec;
        applyAll();
    }

    function save() {
        if (session == null) {
            return;
        }
        var ok = false;
        try {
            // the summary values must be written while the recording runs: a
            // paused recording is resumed for the moment of writing
            if (!session.isRecording()) {
                session.start();
            }
            applyAll();
            if (session.isRecording()) {
                session.stop();
            }
            ok = session.save();
        } catch (e) {
            ok = false;
            // a save that fails still leaves the recording open on the watch: close it
            try {
                session.discard();
            } catch (e2) {
            }
        }
        session = null;
        clearFields();
        gLastSaveMs = Sys.getTimer();   // the watch is still writing the file
        if (ok) {
            savedCount += 1;
        }
    }

    function discard() {
        if (session == null) {
            return;
        }
        try {
            if (session.isRecording()) {
                session.stop();
            }
            session.discard();
        } catch (e) {
        }
        session = null;
        clearFields();
        gLastSaveMs = Sys.getTimer();   // same quiet period after a discard as after a save
    }
}
