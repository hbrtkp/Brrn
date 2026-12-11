// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.Application as App;
using Toybox.WatchUi as Ui;
using Toybox.Graphics as Gfx;
using Toybox.Timer as Timer;

class BrrnApp extends App.AppBase {

    var flow = null;
    var menus = null;

    function initialize() {
        AppBase.initialize();
    }

    function onStart(state) {
        initTouchUi();
        flow = new Flow();
        menus = new MenuActions();
    }

    // If the app is closed in the middle of a session, keep what was recorded.
    function onStop(state) {
        if (flow != null) {
            flow.abort();
        }
    }

    function getInitialView() {
        return [new HomeView(), new HomeDelegate()];
    }
}

function getApp() {
    return App.getApp();
}

// First screen: logo and name. The menu opens by itself after 3 seconds,
// or at once with START.
class HomeView extends Ui.View {

    var timer = null;
    var shown = false;

    function initialize() {
        View.initialize();
    }

    function onShow() {
        if (!shown) {
            shown = true;
            timer = new Timer.Timer();
            timer.start(method(:onTimeout), 3000, false);
        }
    }

    function onHide() {
        if (timer != null) {
            timer.stop();
            timer = null;
        }
    }

    function onTimeout() {
        timer = null;
        getApp().menus.openMain();
    }

    function onUpdate(dc) {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var C = Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER;
        dc.setColor(Gfx.COLOR_BLACK, Gfx.COLOR_BLACK);
        dc.clear();
        Util.aa(dc);
        Util.drawThermo(dc, cx, (h * 0.34).toNumber(), (h * 0.3).toNumber());

        dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * 0.63).toNumber(), Util.font(F_MED), Util.str(Rez.Strings.AppName), C);
        dc.setColor(Gfx.COLOR_DK_GRAY, Gfx.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * 0.72).toNumber(), Util.font(F_XT), "v" + APP_VERSION, C);

        Util.drawFit(dc, Y_HINT, Util.font(F_XT), Util.str(Rez.Strings.HintMenu), Util.iceColor(), EDGE);
    }
}

class HomeDelegate extends ButtonsDelegate {

    function initialize() {
        ButtonsDelegate.initialize();
    }

    function openMenu() {
        getApp().menus.openMain();
    }

    function onSelect() {
        openMenu();
        return true;
    }

    function onMenu() {
        openMenu();
        return true;
    }

    // hidden: UP opens the button test (what the watch sends for buttons and touch)
    function onPreviousPage() {
        openButtonTest();
        return true;
    }

    // first screen, no session running: the system may take a long BACK
    function onLongBack() {
        return false;
    }
}
