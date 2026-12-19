// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;
using Toybox.Graphics as Gfx;
using Toybox.System as Sys;

// ---------------------------------------------------------------------------
// BUTTONS ONLY - how the touch screen is kept out of the app
// ---------------------------------------------------------------------------
// 1. Taps, swipes up / down / left and long touches arrive in onTap(),
//    onSwipe() and onHold() of an InputDelegate and are swallowed there.
//    (A BehaviorDelegate would receive a tap as onSelect() - the same call
//    as the START button - which is why it is not used.) The only exception:
//    on watches that have no UP / DOWN buttons a swipe up or down takes
//    their place (see gTouchUi below).
//
// 2. A swipe to the RIGHT is different: watches such as the Forerunner 955
//    turn it into a BACK key event before the app sees it, by design
//    (Garmin forum, bug report CIQQA-3113). The key event of a swipe and of
//    the BACK button are identical, so onKey() alone cannot tell them apart.
//    What a swipe cannot fake is a finger holding a button down:
//      - a real button reports "went down" (onKeyPressed), stays down for
//        some tens of milliseconds and then reports "released";
//      - a swipe delivers either no "went down" at all, or "down" and
//        "released" within a few milliseconds.
//    BACK is therefore accepted only after a button went down and stayed
//    down for at least BACK_MIN_MS. Everything else that claims to be BACK
//    is ignored.
//
// The rules adapt to the watch: a watch that never reports buttons going
// down (seen on the first START / UP / DOWN press) gets every BACK accepted,
// and a watch that does not report releases is recognised after one press.
// The button test screen (UP on the first screen) shows what the watch
// really sends.

const KEYS_UNKNOWN = 0;         // no button event seen yet: strict
const KEYS_DOWN_REPORTED = 1;   // this watch reports buttons going down
const KEYS_NO_DOWN = 2;         // this watch does not: BACK cannot be checked

// Measured on a Forerunner 955 (firmware 29.52) with the button test screen:
//   BACK button:  down, released after about 185 ms, key event
//   swipe right:  down, released 2 ms later, key event, then onSwipe(right)
// 40 ms leaves room for the watch doing something else between the two
// events of a swipe, and is still far below any real press.
const BACK_MIN_MS = 40;         // shortest time a finger keeps a button down
const BACK_HOLD_MS = 1500;      // BACK held this long = "hold" (discard the phase)

// Touch control: true only on the watches that have no UP / DOWN buttons.
// It comes from a resource compiled into the build of each watch
// (resources/data: 0, resources-<watch>/data: 1), not from the
// firmware and not from a setting, so nothing can switch touch on at run
// time on a five-button watch.
var gTouchUi = false;

function initTouchUi() {
    gTouchUi = false;
    try {
        var v = Ui.loadResource(Rez.JsonData.TouchUi);
        gTouchUi = (v != null && v.toString().equals("1"));
    } catch (e) {
        // the resource could not be read: touch control stays off
    }
}

var gKeyMode = KEYS_UNKNOWN;
var gEscDownMs = null;          // BACK went down at this time and has not been used yet
var gEscHeldMs = null;          // BACK was released after this many ms; its key event follows
var gEscUpMs = 0;               // when it was released
var gEscOnRelease = false;      // the key event came before the release: act when released
var gNoRelease = false;         // this watch does not report releases
var gDiag = null;               // lines of the button test screen (null = screen closed)

function diagLog(text) {
    if (gDiag == null) {
        return;
    }
    gDiag.add(text);
    if (gDiag.size() > 7) {
        gDiag = gDiag.slice(gDiag.size() - 7, null);
    }
    Ui.requestUpdate();
}

function keyName(k) {
    if (k == Ui.KEY_ESC) {
        return "BACK";
    }
    if (k == Ui.KEY_ENTER || k == Ui.KEY_START) {
        return "START";
    }
    if (k == Ui.KEY_UP) {
        return "UP";
    }
    if (k == Ui.KEY_DOWN) {
        return "DOWN";
    }
    if (k == Ui.KEY_MENU) {
        return "MENU";
    }
    if (k == Ui.KEY_CLOCK) {
        return "CLOCK";
    }
    return "KEY" + k;
}

// Base of every input handler in the app.
class ButtonsDelegate extends Ui.InputDelegate {

    function initialize() {
        InputDelegate.initialize();
    }

    // ---- physical buttons -------------------------------------------------

    function onKeyPressed(evt) {
        var k = evt.getKey();
        gKeyMode = KEYS_DOWN_REPORTED;
        if (k == Ui.KEY_ESC) {
            if (gEscOnRelease) {
                // the previous BACK waited for a release that never came
                gNoRelease = true;
                gEscOnRelease = false;
            }
            gEscDownMs = Sys.getTimer();
            gEscHeldMs = null;
        }
        diagLog("down " + keyName(k));
        return false;
    }

    function onKeyReleased(evt) {
        var k = evt.getKey();
        if (k == Ui.KEY_ESC && gEscDownMs != null) {
            var held = Sys.getTimer() - gEscDownMs;
            gEscDownMs = null;
            diagLog("up BACK " + held + "ms");
            if (gEscOnRelease) {
                gEscOnRelease = false;
                return backPressed(held);
            }
            if (held >= BACK_HOLD_MS) {
                // A long hold is acted on here, at the release: some watches turn a
                // long press into another key (menu, watch face) and never send the
                // BACK key event for it. A swipe cannot get here - it "holds" for 2 ms.
                // If the BACK key event does follow, escKey() finds no press waiting
                // for it and ignores it, so the hold acts once.
                return backPressed(held);
            }
            gEscHeldMs = held;          // the key event follows
            gEscUpMs = Sys.getTimer();
            return false;
        }
        diagLog("up " + keyName(k));
        return false;
    }

    function onKey(evt) {
        var k = evt.getKey();
        if (k == Ui.KEY_ESC) {
            return escKey();
        }
        if (gKeyMode == KEYS_UNKNOWN) {
            gKeyMode = KEYS_NO_DOWN;    // a button was used and no "went down" came first
        }
        diagLog("key " + keyName(k));
        if (k == Ui.KEY_ENTER || k == Ui.KEY_START) {
            return onSelect();
        }
        if (k == Ui.KEY_UP) {
            return onPreviousPage();
        }
        if (k == Ui.KEY_DOWN) {
            return onNextPage();
        }
        if (k == Ui.KEY_MENU) {
            return onMenu();
        }
        if (k == Ui.KEY_CLOCK) {
            return onLongBack();
        }
        return false;       // light and other keys: left to the watch
    }

    // A BACK key event: from the button or from a swipe to the right.
    function escKey() {
        if (gKeyMode == KEYS_NO_DOWN) {
            diagLog("BACK accepted (no check)");
            return onBack();            // false = the watch leaves the screen itself
        }
        if (gEscHeldMs != null) {
            // the usual order: down, released, key event
            var held = gEscHeldMs;
            var fresh = (Sys.getTimer() - gEscUpMs) < 1000;
            gEscHeldMs = null;
            if (fresh) {
                return backPressed(held);
            }
            diagLog("BACK ignored (stale)");
            return true;
        }
        if (gEscDownMs != null) {
            // the key event came while the button is still down
            if (gNoRelease) {
                gEscDownMs = null;
                return backPressed(BACK_MIN_MS);
            }
            gEscOnRelease = true;
            return true;
        }
        diagLog("BACK ignored (swipe)");
        return true;        // no button went down: a swipe delivered as BACK
    }

    function backPressed(held) {
        if (held < BACK_MIN_MS) {
            diagLog("BACK ignored (" + held + "ms)");
            return true;    // too short for a finger on a button
        }
        diagLog("BACK = button");
        var handled = (held >= BACK_HOLD_MS) ? onBackHold() : onBack();
        if (!handled) {
            Ui.popView(Ui.SLIDE_RIGHT);     // leaves the screen; on the first screen: leaves the app
        }
        return true;
    }

    // Overridden by the screens. onBack: false = not handled (the screen is left).
    function onSelect() {
        return false;
    }

    function onBack() {
        return false;
    }

    // BACK held for BACK_HOLD_MS; the same as a short BACK unless a screen says otherwise.
    function onBackHold() {
        return onBack();
    }

    function onPreviousPage() {
        return true;
    }

    function onNextPage() {
        return true;
    }

    function onMenu() {
        return true;
    }

    // Long press of BACK is a system hot key (watch face) on five-button
    // watches. Taken by the app, so that a session cannot be left by accident.
    function onLongBack() {
        return true;
    }

    // ---- touch screen ----------------------------------------------------
    // Five-button watches (gTouchUi == false): everything is ignored.
    // Watches without UP / DOWN buttons (gTouchUi == true): a swipe up or
    // down replaces DOWN / UP. Taps, holds and swipes to the side are
    // ignored there as well, so drops of water cannot start or stop anything.

    function onTap(evt) {
        diagLog("tap");
        return true;
    }

    function onSwipe(evt) {
        var dir = evt.getDirection();
        diagLog("swipe " + dir);
        if (!gTouchUi) {
            return true;
        }
        if (dir == Ui.SWIPE_UP) {
            return onSwipePage(1);
        }
        if (dir == Ui.SWIPE_DOWN) {
            return onSwipePage(-1);
        }
        return true;
    }

    // Touch watches only. Swipe up = DOWN button (next), swipe down = UP
    // button (previous), as in Garmin's own screens.
    function onSwipePage(step) {
        return (step > 0) ? onNextPage() : onPreviousPage();
    }

    function onHold(evt) {
        diagLog("hold");
        return true;
    }

    function onRelease(evt) {
        return true;
    }

    function onDrag(evt) {
        return true;
    }

    function onFlick(evt) {
        return true;
    }
}

// ---------------------------------------------------------------------------
// Button test (UP on the first screen): lists the events the watch sends, so
// that it can be seen on the wrist how a swipe and the BACK button arrive.
// START leaves the screen.
// ---------------------------------------------------------------------------

class DiagView extends Ui.View {

    function initialize() {
        View.initialize();
    }

    function onUpdate(dc) {
        var h = dc.getHeight();
        var cx = dc.getWidth() / 2;
        var C = Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER;
        var X = Util.font(F_XT);
        dc.setColor(Gfx.COLOR_BLACK, Gfx.COLOR_BLACK);
        dc.clear();
        dc.setColor(Gfx.COLOR_LT_GRAY, Gfx.COLOR_TRANSPARENT);
        dc.drawText(cx, (h * Y_TITLE).toNumber(), X, "BUTTON TEST", C);
        var lines = (gDiag == null) ? [] : gDiag;
        dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
        var step = dc.getFontHeight(X) + 2;
        var y = (h * 0.27).toNumber();
        for (var i = 0; i < lines.size(); i += 1) {
            dc.drawText(cx, y + i * step, X, lines[i], C);
        }
        // also tells whether touch control is on in this build (it must be "off" on a five-button watch)
        Util.drawFit(dc, Y_HINT, X, "START: exit · touch " + (gTouchUi ? "on" : "off"), Util.iceColor(), EDGE);
    }
}

class DiagDelegate extends ButtonsDelegate {

    function initialize() {
        ButtonsDelegate.initialize();
    }

    function onSelect() {
        gDiag = null;
        Ui.popView(Ui.SLIDE_RIGHT);
        return true;
    }

    function onBack() {
        return true;        // stays on the screen: BACK is what is being tested
    }
}

function openButtonTest() {
    gDiag = [];
    Ui.pushView(new DiagView(), new DiagDelegate(), Ui.SLIDE_LEFT);
}
