// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;
using Toybox.System as Sys;
using Toybox.Timer as Timer;
using Toybox.Sensor as Sensor;
using Toybox.Position as Position;
using Toybox.Activity as Activity;
using Toybox.SensorHistory as SensorHistory;
using Toybox.ActivityMonitor as ActivityMonitor;
using Toybox.UserProfile as UserProfile;
using Toybox.Weather as Weather;
using Toybox.Math as Math;

// Number of columns of the heart-rate chart
const HR_COLS = 48;

// Session modes (main menu)
const M_COLD = 0;
const M_SAUNA = 1;
const M_CONTRAST = 2;

// Phase kinds
const K_COLD = 0;
const K_SAUNA = 1;

// States
const ST_READY = 0;   // waiting for the first START
const ST_PHASE = 1;   // in the water / in the sauna - time is counted
const ST_TRANS = 2;   // walking between sauna and water - not counted
const ST_DONE = 3;    // session finished, summary follows

// Everything that happens during one session. The views only draw what is
// stored here and forward the button presses.
class SessionModel {

    var mode;
    var state = ST_READY;
    var plan;                 // list of phase kinds, e.g. [sauna, cold, sauna, cold]
    var idx = 0;              // current phase (or the next one while waiting)
    var started = false;

    // settings snapshot
    var coldTarget;
    var saunaTarget;
    var rounds;
    var unlimited = false;    // session without a fixed number of rounds
    var combined;
    var interval;
    var coldLimit;
    var saunaLimit;
    var hrLimit;
    var breath;
    var gpsWanted;
    var askSauna;             // session: ask for the temperature before every sauna
    var coldFirst;            // session: every round starts with the plunge instead of the sauna

    // answers given before / after the session (temperatures in Celsius)
    var waterTemp = null;
    var saunaTemp = null;
    var waterType = null;
    var waterTypeName = null;
    var saunaType = null;      // index in saunaTypeNames(), null = not given
    var saunaTypeName = null;
    var feeling = null;
    var pendingSave = false;   // separate activities: waiting for the feeling answer before saving

    var rec;
    var timer = null;

    var phaseStartMs = 0;
    var transStartMs = 0;
    var lastSec = 0;
    var tickN = 0;            // ticks since the session screen opened
    var hr = null;
    // heart rate over the whole session, squeezed into at most HR_COLS columns
    var hrCols = [];          // average heart rate per column (0 = no reading)
    var colSec = 2;           // seconds covered by one column; doubles when the chart is full
    var colSum = 0;
    var colN = 0;
    var colT = 0;
    var hrLo = null;          // lowest / highest column value, for scaling
    var hrHi = null;
    var maxHr = 180;          // the user's maximum heart rate (for the colours)

    var rr = [];              // last beat-to-beat intervals (ms), newest last
    var hrvMs = null;         // RMSSD of those intervals; null until enough clean beats
    var hrvOn = false;
    var resp = null;          // breaths per minute, as computed by the watch
    var stress = null;        // stress score 0-100, as computed by the watch
    var bbStart = null;       // Body Battery when the session screen opened
    var bbNow = null;         // Body Battery now ("after" once the session is over)
    var weather = null;       // [air °C, feels like °C, wind km/h, humidity %] read once at the start, or null
    var watchTemp = null;     // temperature measured by the watch (Celsius), shown when none was entered

    // current phase
    var pHrMin = null;
    var pHrMax = null;
    var pPeak = null;
    var sessionStartMs = null;
    var pSettle = null;
    var limitTime = false;
    var limitHr = false;
    var alarmMuted = false;   // BACK was pressed during a limit alarm: silent until the phase ends
    var lastHrAlarm = -1000;

    var backArmedMs = null;
    var discardedMs = null;    // when the last phase was discarded (for the on-screen note)
    var queuedStartMs = null;  // START pressed while the previous activity was still being written
    var gpsActive = false;
    var gpsFix = false;

    // totals, index = phase kind
    var count;
    var total;
    var longest;
    var hrMinCold = null;
    var hrMaxSauna = null;
    var settle = null;        // seconds until HR dropped 10 bpm below the entry peak (first plunge)
    var recHr;                // heart rate 60 s after leaving, index = phase kind
    var recStartMs = null;
    var recKind = K_COLD;

    function initialize(m) {
        mode = m;
        coldTarget = Cfg.get("coldTarget", 600);
        saunaTarget = Cfg.get("saunaTarget", 900);
        rounds = Cfg.get("rounds", 3);          // 0 = no limit
        if (rounds < 0) {
            rounds = 0;
        }
        if (rounds > 20) {
            rounds = 20;
        }
        unlimited = (rounds == 0) && (m == M_CONTRAST);
        combined = (Cfg.get("combined", 0) == 1);
        interval = Cfg.get("interval", 0);
        coldLimit = Cfg.get("coldLimit", 0);
        saunaLimit = Cfg.get("saunaLimit", 0);
        hrLimit = Cfg.get("hrLimit", 0);
        breath = Cfg.get("breath", 0);
        gpsWanted = (Cfg.get("gps", 1) == 1);
        askSauna = (Cfg.get("askSauna", 0) == 1);
        coldFirst = (Cfg.get("coldFirst", 0) == 1);

        if (mode == M_COLD) {
            plan = [K_COLD];
        } else if (mode == M_SAUNA) {
            plan = [K_SAUNA];
        } else {
            var n = unlimited ? 20 : rounds;    // plan grows as needed when unlimited
            plan = new [n * 2];
            for (var i = 0; i < n; i += 1) {
                plan[i * 2] = firstKind();
                plan[i * 2 + 1] = secondKind();
            }
        }

        count = [0, 0];
        total = [0, 0];
        longest = [0, 0];
        recHr = [null, null];
        rec = new Recorder();
    }

    // ---- simple queries ---------------------------------------------------

    // A session round is two phases; the "Session starts with" setting decides their order.
    function firstKind() {
        return coldFirst ? K_COLD : K_SAUNA;
    }

    function secondKind() {
        return coldFirst ? K_SAUNA : K_COLD;
    }

    function hasCold() {
        return mode != M_SAUNA;
    }

    function hasSauna() {
        return mode != M_COLD;
    }

    function isCombined() {
        return mode == M_CONTRAST && combined;
    }

    function curKind() {
        if (idx < plan.size()) {
            return plan[idx];
        }
        return plan[plan.size() - 1];
    }

    function target(kind) {
        return (kind == K_COLD) ? coldTarget : saunaTarget;
    }

    function limit(kind) {
        return (kind == K_COLD) ? coldLimit : saunaLimit;
    }

    function elapsedSec() {
        return (Sys.getTimer() - phaseStartMs) / 1000;
    }

    function transSec() {
        return (Sys.getTimer() - transStartMs) / 1000;
    }

    // Seconds since the first phase started, transitions included. Only the
    // data pages ask for it, and they exist from the first phase on.
    function sessionSec() {
        return (Sys.getTimer() - sessionStartMs) / 1000;
    }

    // Rounds that have not started yet (a round starts with its first phase, at an even index).
    function roundsLeft() {
        var first = (state == ST_PHASE) ? idx + 1 : idx;
        var n = 0;
        for (var i = first; i < plan.size(); i += 1) {
            if (i % 2 == 0) {
                n += 1;
            }
        }
        return n;
    }

    // Seconds left of the "60 s after leaving" measurement, or null when none is running.
    function recLeft() {
        if (recStartMs == null) {
            return null;
        }
        var left = 60 - (Sys.getTimer() - recStartMs) / 1000;
        return (left < 0) ? 0 : left;
    }

    function roundNo() {
        return idx / 2 + 1;
    }

    // True while the breathing guide is running (first seconds in the water).
    function breathing() {
        return state == ST_PHASE && curKind() == K_COLD && breath > 0 && elapsedSec() < breath;
    }

    // Lowest HR in the water so far, including the plunge in progress.
    function liveHrMinCold() {
        var v = hrMinCold;
        if (state == ST_PHASE && curKind() == K_COLD && pHrMin != null && (v == null || pHrMin < v)) {
            v = pHrMin;
        }
        return v;
    }

    // "min / max", "min" or "max" - only the halves this session can have.
    function hrSummaryLabel() {
        if (mode == M_COLD) {
            return Util.str(Rez.Strings.SumHrMin);
        }
        if (mode == M_SAUNA) {
            return Util.str(Rez.Strings.SumHrMax);
        }
        return Util.str(Rez.Strings.SumHr);
    }

    function hrSummaryValue() {
        var lo = liveHrMinCold();
        var loT = (lo == null) ? "--" : lo.format("%d");
        var hiT = (hrMaxSauna == null) ? "--" : hrMaxSauna.format("%d");
        if (mode == M_COLD) {
            return loT;
        }
        if (mode == M_SAUNA) {
            return hiT;
        }
        return loT + " / " + hiT;
    }

    // ---- life cycle -------------------------------------------------------

    // Called when the session screen appears for the first time.
    function begin() {
        if (started) {
            return;
        }
        started = true;
        Sensor.setEnabledSensors([Sensor.SENSOR_HEARTRATE]);
        readHr();               // show the heart rate at once, not after the first tick
        readWatchTemp();
        readBody();
        readMaxHr();
        if (hasCold()) {
            readWeather();      // only a plunge stores weather; a sauna-only session never asks the watch
        }
        bbStart = readBodyBattery();
        bbNow = bbStart;
        hrvStart();
        if (plan[0] == K_COLD) {
            gpsOn();
        }
        timer = new Timer.Timer();
        timer.start(method(:onTick), 1000, true);
    }

    // START button.
    function next() {
        backArmedMs = null;
        if (state == ST_READY || state == ST_TRANS) {
            if (rec.busy()) {
                // The previous activity is still being written and a new
                // recording cannot start yet. The press is not lost: the phase
                // starts by itself as soon as the watch is ready and its time
                // counts from this moment.
                if (queuedStartMs == null) {
                    queuedStartMs = Sys.getTimer();
                    Util.vibeShort();
                }
                return;
            }
            startPhase();
        } else if (state == ST_PHASE) {
            endPhase();
            if (idx >= plan.size()) {
                state = ST_DONE;
                gpsOff();       // a short last plunge may end before the GPS was switched off
            }
        }
    }

    // BACK pressed twice: finish the session now. (A START that was still
    // waiting for the watch is dropped by the next tick.)
    function finishEarly() {
        if (state == ST_PHASE) {
            endPhase();
        }
        gpsOff();
        state = ST_DONE;
    }

    // Throws away the phase in progress: nothing of it is saved or counted.
    // Session with separate activities: the recording is discarded and the
    // same phase can be started again. Single modes: nothing is left, the
    // session is over. One-activity session: the phase is not counted (its
    // seconds stay in the file, a FIT file cannot be cut).
    // Called only while a phase is running.
    function discardPhase() {
        var k = plan[idx];
        if (isCombined()) {
            rec.pause();
        } else {
            rec.discard();
        }
        recStartMs = null;
        backArmedMs = null;
        discardedMs = Sys.getTimer();
        Util.vibeLong();
        if (mode == M_CONTRAST) {
            state = ST_TRANS;           // idx unchanged: the same phase comes next
            transStartMs = Sys.getTimer();
            if (k == K_COLD) {
                gpsOn();
            }
        } else {
            state = ST_DONE;
        }
    }

    // Called only when the watch is ready for a new recording (see next() and onTick()).
    function startPhase() {
        var k = plan[idx];
        if (isCombined()) {
            if (!rec.isOpen()) {
                rec.open(REC_COMBINED, Util.str(Rez.Strings.ActContrast), waterTemp, saunaTemp, waterTypeName, weather, null);
            } else {
                rec.resume();
            }
        } else if (k == K_COLD) {
            rec.open(REC_COLD, Util.str(Rez.Strings.ActCold), waterTemp, null, waterTypeName, weather, null);
        } else {
            rec.open(REC_SAUNA, Util.str(Rez.Strings.ActSauna), null, saunaTemp, null, null, saunaTypeName);
        }

        rec.setPhase(Util.str((k == K_COLD) ? Rez.Strings.ShortCold : Rez.Strings.ShortSauna));
        rec.setSaunaType((k == K_SAUNA) ? saunaTypeName : null);     // one-activity session: per lap

        phaseStartMs = Sys.getTimer();
        if (sessionStartMs == null) {
            sessionStartMs = phaseStartMs;
        }
        lastSec = 0;
        pHrMin = null;
        pHrMax = null;
        pPeak = null;
        pSettle = null;
        limitTime = false;
        limitHr = false;
        alarmMuted = false;
        lastHrAlarm = -1000;
        recStartMs = null;      // a new phase cancels the "60 s after leaving" measurement
        if (k == K_SAUNA) {
            gpsOff();
        }
        state = ST_PHASE;
        Util.vibeShort();
    }

    function endPhase() {
        var k = plan[idx];
        var dur = elapsedSec();

        count[k] = count[k] + 1;
        total[k] = total[k] + dur;
        if (dur > longest[k]) {
            longest[k] = dur;
        }
        if (k == K_COLD) {
            if (pHrMin != null && (hrMinCold == null || pHrMin < hrMinCold)) {
                hrMinCold = pHrMin;
            }
            if (settle == null && pSettle != null) {
                settle = pSettle;
            }
            rec.setHrMin(isCombined() ? hrMinCold : pHrMin);
            rec.setSettle(isCombined() ? settle : pSettle);
        }

        bbNow = keepBodyBattery(readBodyBattery(), bbNow);
        rec.setBodyBattery(bbStart, bbNow);
        if (isCombined()) {
            rec.lap();          // one lap per phase
            rec.pause();        // the walk between sauna and water is not counted
        } else if (mode == M_CONTRAST) {
            rec.pause();        // the time of the feeling question is not part of the phase
            pendingSave = true; // each phase becomes its own activity, saved after the feeling question
        } else {
            rec.pause();        // single mode: saved or discarded on the summary screen
        }

        // the heart rate is read again 60 seconds from now
        recKind = k;
        recStartMs = Sys.getTimer();

        idx += 1;
        if (unlimited && idx + 2 > plan.size()) {
            plan.add(firstKind());
            plan.add(secondKind());
        }
        if (idx < plan.size()) {
            state = ST_TRANS;
            transStartMs = Sys.getTimer();
            if (plan[idx] == K_COLD) {
                gpsOn();
            }
        }
        Util.vibeShort();
    }

    // Feeling of this phase (1-5, null = skipped), then the activity is saved.
    function needsFeeling() {
        return pendingSave;
    }

    function savePending(f) {
        pendingSave = false;
        if (f != null) {
            rec.setFeeling(f);
        }
        rec.save();
        transStartMs = Sys.getTimer();     // the question is not part of the transition
    }

    // Called from the summary screen. save == false discards an open recording.
    function finish(save) {
        if (rec.isOpen()) {
            if (save) {
                bbNow = keepBodyBattery(readBodyBattery(), bbNow);
                rec.setBodyBattery(bbStart, bbNow);
                saveOpen();
            } else {
                rec.discard();
            }
        }
        if (rec.savedCount > 0) {
            recordStats();
        }
        shutdown();
    }

    // Writes the values of the whole session into the open recording and saves it.
    function saveOpen() {
        rec.setFeeling(feeling);
        rec.setTotals(count[K_SAUNA] > count[K_COLD] ? count[K_SAUNA] : count[K_COLD], total[K_COLD], total[K_SAUNA]);
        rec.save();
    }

    // Season statistics. A session counts as ONE entry to the water and ONE to
    // the sauna, however many rounds it had; times and records use every phase.
    function recordStats() {
        var nC = count[K_COLD];
        var nS = count[K_SAUNA];
        if (mode == M_CONTRAST) {
            nC = (nC > 0) ? 1 : 0;
            nS = (nS > 0) ? 1 : 0;
        }
        Stats.record(nC, total[K_COLD], longest[K_COLD], nS, total[K_SAUNA], longest[K_SAUNA]);
    }

    // Leaving before anything was recorded.
    function cancel() {
        rec.discard();
        shutdown();
    }

    // The app is closing unexpectedly: keep whatever was recorded. A recording
    // in which every phase was discarded holds nothing worth keeping.
    function emergencySave() {
        if (state == ST_PHASE) {
            endPhase();             // book the phase in progress, it is being saved anyway
        }
        if (rec.isOpen()) {
            if (nothingDone()) {
                rec.discard();
            } else {
                saveOpen();
            }
        }
        if (rec.savedCount > 0) {
            recordStats();          // finished phases still count, even without the summary
        }
        shutdown();
    }

    function shutdown() {
        if (timer != null) {
            timer.stop();
            timer = null;
        }
        gpsOff();
        Util.lightOff();
        hrvStop();
        Sensor.setEnabledSensors([]);
    }

    // A limit alarm (time or heart rate) is sounding and has not been silenced yet.
    function alarmActive() {
        return state == ST_PHASE && (limitTime || limitHr) && !alarmMuted;
    }

    // Silences the limit alarm until the end of this phase. The red ring stays.
    function muteAlarm() {
        alarmMuted = true;
        Util.lightOff();
    }

    // Nothing was counted and nothing was saved (every phase was discarded).
    function nothingDone() {
        return count[K_COLD] + count[K_SAUNA] == 0 && rec.savedCount == 0;
    }

    // ---- once per second --------------------------------------------------

    function onTick() {
        readHr();
        tickN += 1;
        if (tickN % 5 == 0) {
            readWatchTemp();    // these change slowly, every 5 s is plenty
            readBody();
            bbNow = keepBodyBattery(readBodyBattery(), bbNow);
        }

        if (queuedStartMs != null) {
            if (state != ST_READY && state != ST_TRANS) {
                queuedStartMs = null;           // the session went on another way
            } else if (!rec.busy()) {
                var firstPhase = (sessionStartMs == null);
                startPhase();
                phaseStartMs = queuedStartMs;   // the phase began when START was pressed
                if (firstPhase) {
                    sessionStartMs = queuedStartMs;
                }
                queuedStartMs = null;
            }
        }

        if (state == ST_PHASE) {
            tickPhase();
            rec.setHrv(hrvMs);
            rec.setBody(resp, stress);
        }

        if (sessionStartMs != null && state != ST_DONE) {
            chartTick();
        }

        if (recStartMs != null && (Sys.getTimer() - recStartMs) >= 60000) {
            if (hr != null && recHr[recKind] == null) {
                recHr[recKind] = hr;
            }
            recStartMs = null;
        }

        Util.lightTick();

        if (backArmedMs != null && (Sys.getTimer() - backArmedMs) > 3000) {
            backArmedMs = null;
        }

        Ui.requestUpdate();
    }

    function readHr() {
        var v = null;
        var si = Sensor.getInfo();
        if (si != null && (si has :heartRate)) {
            v = si.heartRate;
        }
        if (v == null) {
            var ai = Activity.getActivityInfo();
            if (ai != null && (ai has :currentHeartRate)) {
                v = ai.currentHeartRate;
            }
        }
        hr = v;
    }

    // ---- heart-rate chart of the whole session --------------------------------

    // Maximum heart rate from the user's Garmin profile (top of zone 5).
    function readMaxHr() {
        if ((Toybox has :UserProfile) && (UserProfile has :getHeartRateZones)) {
            var z = UserProfile.getHeartRateZones(UserProfile.HR_ZONE_SPORT_GENERIC);
            if (z != null && z.size() > 5 && z[5] != null && z[5] > 100) {
                maxHr = z[5];
            }
        }
    }

    // Colour of a heart-rate value: five steps by percent of the maximum.
    // These five colours exist on every watch screen, also the 64-colour ones.
    function hrColor(v) {
        var p = (v * 100) / maxHr;
        if (p < 50) {
            return 0x00AAFF;
        }
        if (p < 60) {
            return 0x00FF00;
        }
        if (p < 70) {
            return 0xFFFF00;
        }
        if (p < 80) {
            return 0xFFAA00;
        }
        return 0xFF0000;
    }

    // Called once per second from the first START to the end of the session.
    function chartTick() {
        if (hr != null) {
            colSum += hr;
            colN += 1;
        }
        colT += 1;
        if (colT < colSec) {
            return;
        }
        var v = (colN > 0) ? (colSum / colN) : 0;
        hrCols.add(v);
        if (v > 0) {
            if (hrLo == null || v < hrLo) {
                hrLo = v;
            }
            if (hrHi == null || v > hrHi) {
                hrHi = v;
            }
        }
        colSum = 0;
        colN = 0;
        colT = 0;
        if (hrCols.size() >= HR_COLS) {
            // chart is full: merge neighbouring columns, each now covers twice the time
            var half = [];
            for (var i = 0; i + 1 < hrCols.size(); i += 2) {
                var a = hrCols[i];
                var b = hrCols[i + 1];
                if (a > 0 && b > 0) {
                    half.add((a + b) / 2);
                } else {
                    half.add((a > 0) ? a : b);
                }
            }
            hrCols = half;
            colSec = colSec * 2;
        }
    }

    // ---- heart-rate variability -------------------------------------------
    // The watch can report the time between single heart beats. With a chest
    // strap this is reliable; from the wrist sensor it may deliver nothing,
    // in which case the screen simply shows no variability.

    const RR_KEEP = 40;       // intervals kept (about 30-40 s)
    const RR_MIN = 300;       // plausible interval range in ms (30 - 200 bpm)
    const RR_MAX = 2000;
    const RR_JUMP = 300;      // a larger step between two beats is treated as an artefact

    function hrvStart() {
        if (!(Sensor has :registerSensorDataListener)) {
            return;
        }
        try {
            Sensor.registerSensorDataListener(method(:onBeats), { :period => 1, :heartBeatIntervals => { :enabled => true } });
            hrvOn = true;
        } catch (e) {
            // the watch refused: the session runs without heart-rate variability
        }
    }

    function hrvStop() {
        if (hrvOn && (Sensor has :unregisterSensorDataListener)) {
            Sensor.unregisterSensorDataListener();
        }
        hrvOn = false;
    }

    function onBeats(data) {
        if (data == null || !(data has :heartRateData) || data.heartRateData == null) {
            return;
        }
        var beats = data.heartRateData.heartBeatIntervals;
        if (beats == null) {
            return;
        }
        for (var i = 0; i < beats.size(); i += 1) {
            var v = beats[i];
            if (v != null && v >= RR_MIN && v <= RR_MAX) {
                rr.add(v);
            }
        }
        if (rr.size() > RR_KEEP) {
            rr = rr.slice(rr.size() - RR_KEEP, null);
        }
        // RMSSD: root of the mean squared difference between neighbouring beats
        var sum = 0;
        var n = 0;
        for (var j = 1; j < rr.size(); j += 1) {
            var d = rr[j] - rr[j - 1];
            if (d < 0) {
                d = -d;
            }
            if (d <= RR_JUMP) {
                sum += d * d;
                n += 1;
            }
        }
        hrvMs = (n >= 8) ? Math.sqrt(sum.toFloat() / n).toNumber() : null;
    }

    // ---- values the watch computes itself -----------------------------------
    // Respiration and stress come from the watch's own algorithms. They can be
    // missing (null), especially while an activity is being recorded.

    // Newest value of one of the watch's history series, or null.
    function newest(it) {
        if (it == null) {
            return null;
        }
        var sample = it.next();
        if (sample == null || sample.data == null) {
            return null;
        }
        return Math.round(sample.data).toNumber();
    }

    // Respiration and stress: the activity monitor first, then the sensor
    // history (which may be a few minutes old).
    // Note: the watch's "complications" (the live values shown on watch faces)
    // cannot be used here - Garmin's compiler rejects the required permission
    // for apps of type watch-app.
    function readBody() {
        var r = null;
        var st = null;
        if (Toybox has :ActivityMonitor) {
            var ai = ActivityMonitor.getInfo();
            if (ai != null) {
                if (ai has :respirationRate) {
                    r = ai.respirationRate;
                }
                if (ai has :stressScore) {
                    st = ai.stressScore;
                }
            }
        }
        if (st == null && (Toybox has :SensorHistory) && (SensorHistory has :getStressHistory)) {
            st = newest(SensorHistory.getStressHistory({ :period => 1, :order => SensorHistory.ORDER_NEWEST_FIRST }));
        }
        resp = r;
        stress = st;
    }

    // A missing reading must not erase the last known value (Body Battery
    // history is not always available at the moment it is asked for).
    function keepBodyBattery(now, last) {
        return (now != null) ? now : last;
    }

    function readBodyBattery() {
        if ((Toybox has :SensorHistory) && (SensorHistory has :getBodyBatteryHistory)) {
            return newest(SensorHistory.getBodyBatteryHistory({ :period => 1, :order => SensorHistory.ORDER_NEWEST_FIRST }));
        }
        return null;
    }

    // Weather from the watch (it comes from the phone, so it can be missing or old).
    function readWeather() {
        weather = null;
        if (!(Toybox has :Weather) || !(Weather has :getCurrentConditions)) {
            return;
        }
        try {
            var c = Weather.getCurrentConditions();
            if (c == null) {
                return;
            }
            var air = (c.temperature == null) ? null : Math.round(c.temperature).toNumber();
            var feels = (c.feelsLikeTemperature == null) ? null : Math.round(c.feelsLikeTemperature).toNumber();
            var wind = (c.windSpeed == null) ? null : Math.round(c.windSpeed * 3.6).toNumber();      // m/s -> km/h
            var humid = (c.relativeHumidity == null) ? null : Math.round(c.relativeHumidity).toNumber();
            if (air != null || feels != null || wind != null || humid != null) {
                weather = [air, feels, wind, humid];
            }
        } catch (e) {
            // the weather service failed: the plunge is recorded without it
        }
    }

    // The watch's own thermometer. It sits on the wrist, so it reads warmer
    // than the water and reacts slowly - good only as a rough value.
    function readWatchTemp() {
        var v = null;
        var si = Sensor.getInfo();
        if (si != null && (si has :temperature) && si.temperature != null) {
            v = si.temperature;
        }
        if (v == null && (Toybox has :SensorHistory) && (SensorHistory has :getTemperatureHistory)) {
            var it = SensorHistory.getTemperatureHistory({ :period => 1, :order => SensorHistory.ORDER_NEWEST_FIRST });
            if (it != null) {
                var sample = it.next();
                if (sample != null && sample.data != null) {
                    v = sample.data;
                }
            }
        }
        watchTemp = (v == null) ? null : Math.round(v).toNumber();
    }

    // Temperature entered by the user for this kind of phase (null = skipped).
    function enteredTemp(kind) {
        return (kind == K_COLD) ? waterTemp : saunaTemp;
    }

    // Text for the phase screen: the entered value, else "~" + the watch's reading, else null.
    function tempText(kind) {
        var t = enteredTemp(kind);
        if (t != null) {
            return Util.tempStr(t);
        }
        if (watchTemp != null) {
            return "~" + Util.tempStr(watchTemp);
        }
        return null;
    }

    function tickPhase() {
        var k = plan[idx];
        var sec = elapsedSec();

        // handle every second exactly once, even if a timer tick was late
        if (sec - lastSec > 5) {
            lastSec = sec - 1;
        }
        for (var s = lastSec + 1; s <= sec; s += 1) {
            onSecond(k, s);
        }
        lastSec = sec;

        if (hr != null) {
            if (pHrMin == null || hr < pHrMin) {
                pHrMin = hr;
            }
            if (pHrMax == null || hr > pHrMax) {
                pHrMax = hr;
            }
            if (k == K_SAUNA && (hrMaxSauna == null || hr > hrMaxSauna)) {
                hrMaxSauna = hr;
            }
            if (k == K_COLD) {
                // cold shock: HR jumps after entry, then calms down
                if (sec <= 90 && (pPeak == null || hr > pPeak)) {
                    pPeak = hr;
                }
                if (pSettle == null && pPeak != null && sec > 5 && hr <= pPeak - 10) {
                    pSettle = sec;
                }
            }
        }

        // optional heart-rate limit in the sauna
        limitHr = false;
        if (k == K_SAUNA && hrLimit > 0 && hr != null && hr >= hrLimit) {
            limitHr = true;
            if (!alarmMuted && sec - lastHrAlarm >= 15) {
                lastHrAlarm = sec;
                Util.vibeAlarm();
                Util.lightOn();
            }
        }

        // the GPS is only needed for a moment: a few records with a position give
        // the point on the map, but no distance or speed worth speaking of
        if (k == K_COLD && gpsActive && ((gpsFix && sec >= 3) || sec >= 60)) {
            gpsOff();
        }
    }

    function onSecond(k, s) {
        var tgt = target(k);
        var lim = limit(k);
        var guiding = (k == K_COLD && breath > 0 && s < breath);

        // optional safety limit: strong alarm, repeated every 10 s
        if (lim > 0 && s >= lim) {
            limitTime = true;
            if (!alarmMuted && (s - lim) % 10 == 0) {
                Util.vibeAlarm();
                Util.lightOn();
            }
            return;
        }

        if (tgt > 0 && s == tgt) {
            Util.vibeDouble();
            Util.lightOn();
            return;
        }

        // optional breathing guide: 4 s in (short buzz), 6 s out (long buzz)
        if (guiding) {
            if (s % 10 == 0) {
                Util.vibeShort();
            } else if (s % 10 == 4) {
                Util.vibeLong();
            }
            return;
        }

        if (interval > 0 && s % interval == 0) {
            Util.vibeShort();
        }
    }

    // ---- GPS: one point before entering the water --------------------------

    function gpsOn() {
        if (!gpsWanted || gpsActive) {
            return;
        }
        gpsFix = false;
        gpsActive = true;
        Position.enableLocationEvents(Position.LOCATION_CONTINUOUS, method(:onPosition));
    }

    function gpsOff() {
        if (!gpsActive) {
            return;
        }
        gpsActive = false;
        Position.enableLocationEvents(Position.LOCATION_DISABLE, method(:onPosition));
    }

    function onPosition(info) {
        if (info != null && info.accuracy != null && info.accuracy >= Position.QUALITY_USABLE) {
            gpsFix = true;
        }
    }
}
