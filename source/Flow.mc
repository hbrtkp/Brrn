// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;

// Order of screens for one session:
//   main menu -> [water temp] -> [water type] -> [sauna temp] -> session
//   (all of them ordinary views; only the main menu and settings are system menus)
//             -> feeling -> summary -> back to the main menu
// The first screen is pushed on top of the menu; every following screen
// replaces the previous one, so one "pop" at the end returns to the menu.
class Flow {

    var model = null;
    var last = null;

    function initialize() {
    }

    function startMode(mode) {
        model = new SessionModel(mode);
        last = Stats.loadLast();
        if (model.hasCold()) {
            var v = waterTempPicker();
            Ui.pushView(v, new NumPickerDelegate(v, method(:onWaterTemp), method(:onWaterTempSkipped)), Ui.SLIDE_LEFT);
        } else {
            var v2 = saunaTempPicker();
            Ui.pushView(v2, new NumPickerDelegate(v2, method(:onSaunaTemp), method(:onSaunaTempSkipped)), Ui.SLIDE_LEFT);
        }
    }

    function waterTempPicker() {
        var f = Util.useF();
        var v = new NumPickerView(
            Util.str(Rez.Strings.TitleWater), Util.iceColor(),
            Util.cToDisp(last["wt"]),
            f ? 28 : -2, f ? 86 : 30, 1,
            Util.unitStr(), null);
        v.icon = ICON_WATER;
        return v;
    }

    function saunaTempPicker() {
        var f = Util.useF();
        var v = new NumPickerView(
            Util.str(Rez.Strings.TitleSaunaT), Util.heatColor(),
            Util.cToDisp(last["st"]),
            f ? 100 : 40, f ? 250 : 120, 1,
            Util.unitStr(), null);
        v.icon = ICON_HEAT;
        return v;
    }

    // Sauna type: a list of words like the water type; the last choice is suggested.
    function saunaTypePicker() {
        var names = saunaTypeNames();
        var v = new NumPickerView(Util.str(Rez.Strings.TitleSaunaType), Util.heatColor(), last["stype"], 0, names.size() - 1, 1, "", names);
        v.textOnly = true;
        v.icon = ICON_HEAT;
        return v;
    }

    // BACK on a question skips it: the value stays unknown for this session
    // (the remembered default is kept for next time). To leave without a
    // session, press BACK on the "ready" screen.
    function onWaterTempSkipped() {
        model.waterTemp = null;
        askWaterType();
    }

    function onWaterTemp(value) {
        model.waterTemp = Util.dispToC(value);
        askWaterType();
    }

    function askWaterType() {
        // water type: the same kind of screen as the temperature, with words
        var names = waterTypeNames();
        var v = new NumPickerView(Util.str(Rez.Strings.TitleWaterType), Util.iceColor(), last["wtype"], 0, names.size() - 1, 1, "", names);
        v.textOnly = true;
        v.icon = ICON_WATER;
        Ui.switchToView(v, new NumPickerDelegate(v, method(:onWaterType), method(:onWaterTypeSkipped)), Ui.SLIDE_LEFT);
    }

    function onWaterType(index) {
        model.waterType = index;
        model.waterTypeName = waterTypeNames()[index];
        afterWaterQuestions();
    }

    function onWaterTypeSkipped() {
        model.waterType = null;
        model.waterTypeName = null;
        afterWaterQuestions();
    }

    function afterWaterQuestions() {
        if (model.hasSauna() && !(model.mode == M_CONTRAST && model.askSauna)) {
            var v = saunaTempPicker();
            Ui.switchToView(v, new NumPickerDelegate(v, method(:onSaunaTemp), method(:onSaunaTempSkipped)), Ui.SLIDE_LEFT);
        } else {
            goSession();
        }
    }

    function onSaunaTempSkipped() {
        model.saunaTemp = null;
        afterSaunaTemp();
    }

    function onSaunaTemp(value) {
        model.saunaTemp = Util.dispToC(value);
        afterSaunaTemp();
    }

    // Sauna mode: the type of the sauna is asked here. In a session it is asked
    // before every sauna instead (see askSaunaThenStart).
    function afterSaunaTemp() {
        if (model.mode == M_SAUNA) {
            var v = saunaTypePicker();
            Ui.switchToView(v, new NumPickerDelegate(v, method(:onSaunaType), method(:onSaunaTypeSkipped)), Ui.SLIDE_LEFT);
        } else {
            goSession();
        }
    }

    function setSaunaType(index) {
        model.saunaType = index;
        model.saunaTypeName = (index == null) ? null : saunaTypeNames()[index];
    }

    function onSaunaType(index) {
        setSaunaType(index);
        goSession();
    }

    function onSaunaTypeSkipped() {
        setSaunaType(null);
        goSession();
    }

    function goSession() {
        Stats.saveLast(model.waterTemp, model.saunaTemp, model.waterType, model.saunaType);
        var v = new SessionView(model);
        Ui.switchToView(v, new SessionDelegate(model, v), Ui.SLIDE_LEFT);
    }

    // Session: before every sauna the questions open over the session screen -
    // the sauna type, and with "temperature per sauna" the temperature first.
    // START answers, BACK skips (that sauna is saved without the value); after
    // the last answer the sauna starts.
    function askSaunaThenStart() {
        last = Stats.loadLast();            // suggest the last values entered
        if (model.askSauna) {
            var v = saunaTempPicker();
            Ui.pushView(v, new NumPickerDelegate(v, method(:onSaunaTempForPhase), method(:onSaunaTempForPhaseSkipped)), Ui.SLIDE_UP);
        } else {
            var t = saunaTypePicker();
            Ui.pushView(t, new NumPickerDelegate(t, method(:onSaunaTypeForPhase), method(:onSaunaTypeForPhaseSkipped)), Ui.SLIDE_UP);
        }
    }

    function onSaunaTempForPhase(value) {
        model.saunaTemp = Util.dispToC(value);
        Stats.saveLast(null, model.saunaTemp, null, null);
        askSaunaTypeForPhase();
    }

    function onSaunaTempForPhaseSkipped() {
        model.saunaTemp = null;             // this sauna has no known temperature
        askSaunaTypeForPhase();
    }

    function askSaunaTypeForPhase() {
        var t = saunaTypePicker();
        Ui.switchToView(t, new NumPickerDelegate(t, method(:onSaunaTypeForPhase), method(:onSaunaTypeForPhaseSkipped)), Ui.SLIDE_LEFT);
    }

    function onSaunaTypeForPhase(index) {
        setSaunaType(index);
        Stats.saveLast(null, null, null, index);
        startAfterQuestions();
    }

    function onSaunaTypeForPhaseSkipped() {
        setSaunaType(null);                 // this sauna has no known type
        startAfterQuestions();
    }

    function startAfterQuestions() {
        Ui.popView(Ui.SLIDE_DOWN);
        model.next();
        Ui.requestUpdate();
    }

    // Session ended: ask how the user feels (BACK skips the question).
    // Separate activities: the feeling is asked after each phase, before its activity is saved.
    function askPhaseFeeling() {
        var labels = [
            Util.str(Rez.Strings.Feel1),
            Util.str(Rez.Strings.Feel2),
            Util.str(Rez.Strings.Feel3),
            Util.str(Rez.Strings.Feel4),
            Util.str(Rez.Strings.Feel5)
        ];
        var v = new NumPickerView(Util.str(Rez.Strings.TitleFeeling), Util.iceColor(), 4, 1, 5, 1, "", labels);
        Ui.pushView(v, new NumPickerDelegate(v, method(:onPhaseFeeling), method(:onPhaseFeelingSkipped)), Ui.SLIDE_UP);
    }

    function onPhaseFeeling(value) {
        model.savePending(value);
        endPhaseFeeling();
    }

    function onPhaseFeelingSkipped() {
        model.savePending(null);
        endPhaseFeeling();
    }

    function endPhaseFeeling() {
        Ui.popView(Ui.SLIDE_DOWN);
        if (model.state == ST_DONE) {
            afterSession();
        } else {
            Ui.requestUpdate();
        }
    }

    function afterSession() {
        if (model.needsFeeling()) {
            askPhaseFeeling();          // the finished phase is saved first, then the summary
            return;
        }
        if (model.mode == M_CONTRAST && !model.isCombined()) {
            showSummary();              // every activity already has its own feeling
            return;
        }
        var labels = [
            Util.str(Rez.Strings.Feel1),
            Util.str(Rez.Strings.Feel2),
            Util.str(Rez.Strings.Feel3),
            Util.str(Rez.Strings.Feel4),
            Util.str(Rez.Strings.Feel5)
        ];
        var v = new NumPickerView(Util.str(Rez.Strings.TitleFeeling), Util.iceColor(), 4, 1, 5, 1, "", labels);
        Ui.switchToView(v, new NumPickerDelegate(v, method(:onFeeling), method(:onFeelingSkipped)), Ui.SLIDE_LEFT);
    }

    function onFeeling(value) {
        model.feeling = value;
        showSummary();
    }

    function onFeelingSkipped() {
        model.feeling = null;
        showSummary();
    }

    function showSummary() {
        var v = new SummaryView(model);
        Ui.switchToView(v, new SummaryDelegate(v, model), Ui.SLIDE_LEFT);
    }

    // Summary closed. save == false throws away a recording that is still open.
    function finish(save) {
        if (model != null) {
            model.finish(save);
            model = null;
        }
        Ui.popView(Ui.SLIDE_RIGHT);
    }

    // BACK on the "ready" screen, before anything was recorded.
    function cancel() {
        if (model != null) {
            model.cancel();
            model = null;
        }
        Ui.popView(Ui.SLIDE_RIGHT);
    }

    // The app is being closed by the system.
    function abort() {
        if (model != null) {
            // onStop must never throw: whatever happens, the app is closing anyway
            try {
                model.emergencySave();
            } catch (e) {
            }
            model = null;
        }
    }
}
