// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;
using Toybox.Graphics as Gfx;
using Toybox.Math as Math;

// ---------------------------------------------------------------------------
// The app's own list menu. It is drawn with the app's typeface, so the main
// menu and the settings look like the rest of the app (the watch's built-in
// menus always use the system font).
//
//   UP / DOWN   previous / next entry (wraps around)
//   START       choose the entry
//   BACK        leave the menu
// ---------------------------------------------------------------------------

class ListMenuView extends Ui.View {

    var title;
    var items;          // list of [label, value text or null, id, icon symbol or absent]
    var focus = 0;
    var font;           // font of the chosen entry: large in the main menu, smaller for the long setting names

    function initialize(aTitle, aItems, aFont) {
        View.initialize();
        title = aTitle;
        items = aItems;
        font = aFont;
    }

    function move(dir) {
        var n = items.size();
        focus = (focus + dir + n) % n;
        Ui.requestUpdate();
    }

    // Small icons of the main menu, centred on (x, y).
    function drawMenuIcon(dc, icon, x, y) {
        var w = dc.getWidth();
        if (icon == :icoCold) {
            Util.drawKindIcon(dc, K_COLD, x, y, ICO_XS);
        } else if (icon == :icoSauna) {
            Util.drawKindIcon(dc, K_SAUNA, x, y, ICO_XS);
        } else if (icon == :icoBoth) {
            Util.drawKindIcon(dc, K_COLD, x - w / 80, y - w / 90, ICO_XS);
            Util.drawKindIcon(dc, K_SAUNA, x + w / 80, y + w / 90, ICO_XS);
        } else if (icon == :icoStats) {
            // three bars
            var u = w / 90;
            dc.setColor(Util.iceColor(), Gfx.COLOR_TRANSPARENT);
            dc.fillRectangle(x - 3 * u, y + u, 2 * u, 2 * u);
            dc.setColor(Util.overColor(), Gfx.COLOR_TRANSPARENT);
            dc.fillRectangle(x - u / 2, y - u, 2 * u, 4 * u);
            dc.setColor(Util.heatColor(), Gfx.COLOR_TRANSPARENT);
            dc.fillRectangle(x + 2 * u, y - 3 * u, 2 * u, 6 * u);
        } else if (icon == :icoSettings) {
            // gear: eight teeth in the heat colour, a blue ring and a dark centre
            var r = w / 22;
            var pts = new [16];
            for (var i = 0; i < 16; i += 1) {
                var a = Math.toRadians(i * 22.5);
                var rr = (i % 2 == 0) ? r : (r * 0.72);
                pts[i] = [(x + rr * Math.cos(a)).toNumber(), (y + rr * Math.sin(a)).toNumber()];
            }
            dc.setColor(Util.heatColor(), Gfx.COLOR_TRANSPARENT);
            dc.fillPolygon(pts);
            dc.setColor(Util.iceColor(), Gfx.COLOR_TRANSPARENT);
            dc.fillCircle(x, y, (r * 0.46).toNumber());
            dc.setColor(Gfx.COLOR_BLACK, Gfx.COLOR_TRANSPARENT);
            dc.fillCircle(x, y, (r * 0.3).toNumber());
        }
    }

    function onUpdate(dc) {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var C = Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER;
        dc.setColor(Gfx.COLOR_BLACK, Gfx.COLOR_BLACK);
        dc.clear();
        Util.aa(dc);

        // title in the app's accent colour, so it is not mistaken for a list entry
        Util.drawFit(dc, 0.13, Util.font(F_XT), title.toUpper(), Util.iceColor(), EDGE);

        var n = items.size();
        // the entries before and after the chosen one, smaller and grey
        Util.drawFit(dc, 0.31, Util.font(F_ROW), items[(focus - 1 + n) % n][0], Gfx.COLOR_LT_GRAY, EDGE);
        Util.drawFit(dc, 0.73, Util.font(F_ROW), items[(focus + 1) % n][0], Gfx.COLOR_LT_GRAY, EDGE);

        // the chosen entry: white and larger, with small arrows at the sides;
        // a small icon may sit before the name (main menu)
        var cur = items[focus];
        var midY = (h * 0.515).toNumber();
        var ax = (w * 0.07).toNumber();
        dc.setColor(Gfx.COLOR_DK_GRAY, Gfx.COLOR_TRANSPARENT);
        dc.drawText(ax, midY, Util.font(F_MED), "‹", C);
        dc.drawText(w - ax, midY, Util.font(F_MED), "›", C);
        var icon = (cur.size() > 3) ? cur[3] : null;
        var iconW = (icon == null) ? 0 : (w / 11);
        var tw = dc.getTextWidthInPixels(cur[0], font);
        var x0 = cx - (tw + iconW) / 2;
        var textY = (cur[1] == null) ? midY : (h * 0.475).toNumber();
        if (icon != null) {
            drawMenuIcon(dc, icon, x0 + iconW / 2 - w / 60, textY);
        }
        dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
        dc.drawText(x0 + iconW, textY, font, cur[0], Gfx.TEXT_JUSTIFY_LEFT | Gfx.TEXT_JUSTIFY_VCENTER);
        if (cur[1] != null) {
            dc.setColor(Util.iceColor(), Gfx.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.575).toNumber(), Util.font(F_XT), cur[1], C);
        }

        // position in the list
        Util.drawFit(dc, Y_HINT, Util.font(F_XT), (focus + 1).format("%d") + " / " + n.format("%d"), Gfx.COLOR_DK_GRAY, EDGE);
    }
}

class ListMenuDelegate extends ButtonsDelegate {

    var view;
    var onPick;     // Method called with (id, view) when START is pressed

    function initialize(aView, aOnPick) {
        ButtonsDelegate.initialize();
        view = aView;
        onPick = aOnPick;
    }

    function onNextPage() {
        view.move(1);
        return true;
    }

    function onPreviousPage() {
        view.move(-1);
        return true;
    }

    function onSelect() {
        onPick.invoke(view.items[view.focus][2], view);
        return true;
    }

    function onBack() {
        Ui.popView(Ui.SLIDE_RIGHT);
        return true;
    }
}

// ---------------------------------------------------------------------------
// Main menu and settings
// ---------------------------------------------------------------------------

class MenuActions {

    var defs = null;        // the settings, while their menu is open
    var editId = null;      // the setting being edited and the menu it belongs to
    var editView = null;

    function openMain() {
        var items = [
            [Util.str(Rez.Strings.ModeCold), null, :cold, :icoCold],
            [Util.str(Rez.Strings.ModeSauna), null, :sauna, :icoSauna],
            [Util.str(Rez.Strings.ModeContrast), null, :contrast, :icoBoth],
            [Util.str(Rez.Strings.MenuStats), null, :stats, :icoStats],
            [Util.str(Rez.Strings.MenuSettings), null, :settings, :icoSettings]
        ];
        var v = new ListMenuView(Util.str(Rez.Strings.AppName), items, Util.font(F_MED));
        Ui.pushView(v, new ListMenuDelegate(v, method(:onMain)), Ui.SLIDE_LEFT);
    }

    function onMain(id, view) {
        if (id == :cold) {
            getApp().flow.startMode(M_COLD);
        } else if (id == :sauna) {
            getApp().flow.startMode(M_SAUNA);
        } else if (id == :contrast) {
            getApp().flow.startMode(M_CONTRAST);
        } else if (id == :stats) {
            var sv = new StatsView();
            Ui.pushView(sv, new StatsDelegate(sv), Ui.SLIDE_LEFT);
        } else if (id == :settings) {
            openSettings();
        }
    }

    function openSettings() {
        defs = settingDefs();
        var items = [];
        for (var i = 0; i < defs.size(); i += 1) {
            items.add([Util.str(defs[i][1]), settingText(defs[i]), i]);
        }
        // the same smaller font for every setting, so the long names fit
        var v = new ListMenuView(Util.str(Rez.Strings.MenuSettings), items, Util.font(F_TINY));
        Ui.pushView(v, new ListMenuDelegate(v, method(:onSetting)), Ui.SLIDE_LEFT);
    }

    // Goals and time alarms are stored in seconds and edited in whole minutes.
    function inMinutes(key) {
        return key.equals("coldTarget") || key.equals("saunaTarget") || key.equals("coldLimit") || key.equals("saunaLimit");
    }

    // START on a setting opens its own screen: a number (minutes, rounds,
    // heart rate) or a list of values (everything else). START there saves,
    // BACK leaves the old value.
    function onSetting(id, view) {
        var def = defs[id];
        var key = def[0];
        var title = Util.str(def[1]);
        var cur = Cfg.get(key, def[4]);
        var off = Util.str(Rez.Strings.Off);
        editId = id;
        editView = view;
        var p;
        if (inMinutes(key)) {
            // 1-minute steps, wraps around; 0 = no goal / no alarm
            var cold = key.equals("coldTarget") || key.equals("coldLimit");
            p = new NumPickerView(title, cold ? Util.iceColor() : Util.heatColor(), cur / 60, 0, cold ? 60 : 180, 1, Util.str(Rez.Strings.UMin), null);
            p.zeroLabel = off;
        } else if (key.equals("rounds")) {
            // 0 = no limit: phases alternate until the session is ended with BACK
            p = new NumPickerView(title, Gfx.COLOR_WHITE, cur, 0, 20, 1, "", null);
            p.zeroLabel = Util.str(Rez.Strings.NoLimit);
        } else if (key.equals("hrLimit")) {
            // alarm above this heart rate, 5-bpm steps; 0 = off
            p = new NumPickerView(title, Util.heatColor(), cur, 0, 220, 5, "bpm", null);
            p.zeroLabel = off;
        } else {
            // a list of the allowed values, shown as words
            var opts = def[2];
            var labels = new [opts.size()];
            var idx = 0;
            for (var i = 0; i < opts.size(); i += 1) {
                labels[i] = valueText(opts[i], def[3]);
                if (opts[i] == cur) {
                    idx = i;
                }
            }
            p = new NumPickerView(title, Gfx.COLOR_WHITE, idx, 0, opts.size() - 1, 1, "", labels);
            p.textOnly = true;
        }
        p.wrap = true;          // numbers wrap around at the ends (a list always does)
        p.canSkip = false;
        Ui.pushView(p, new NumPickerDelegate(p, method(:onValueEntered), null), Ui.SLIDE_LEFT);
    }

    function onValueEntered(value) {
        var def = defs[editId];
        var key = def[0];
        if (inMinutes(key)) {
            Cfg.put(key, value * 60, false);
        } else if (def[2] == null) {
            Cfg.put(key, value, false);         // rounds, heart-rate alarm: the number itself
        } else {
            Cfg.put(key, def[2][value], def[3] == FMT_BOOL || def[3] == FMT_SAVE || def[3] == FMT_FIRST);
        }
        editView.items[editId][1] = settingText(def);
        Ui.popView(Ui.SLIDE_RIGHT);
        Ui.requestUpdate();
    }
}

// ---------------------------------------------------------------------------
// Water type (asked before a cold plunge) and sauna type (before a sauna)
// ---------------------------------------------------------------------------

function waterTypeNames() {
    return [
        Util.str(Rez.Strings.WT0),
        Util.str(Rez.Strings.WT1),
        Util.str(Rez.Strings.WT2),
        Util.str(Rez.Strings.WT3),
        Util.str(Rez.Strings.WT4),
        Util.str(Rez.Strings.WT5),
        Util.str(Rez.Strings.WT6)
    ];
}

// Sauna types in the order chosen for the list; the first one is the default.
function saunaTypeNames() {
    return [
        Util.str(Rez.Strings.ST0),
        Util.str(Rez.Strings.ST1),
        Util.str(Rez.Strings.ST2),
        Util.str(Rez.Strings.ST3),
        Util.str(Rez.Strings.ST4),
        Util.str(Rez.Strings.ST5),
        Util.str(Rez.Strings.ST6),
        Util.str(Rez.Strings.ST7),
        Util.str(Rez.Strings.ST8),
        Util.str(Rez.Strings.ST9),
        Util.str(Rez.Strings.ST10)
    ];
}

// ---------------------------------------------------------------------------
// Settings: values and how they are shown
// ---------------------------------------------------------------------------

const FMT_TIME = 0;     // 180 -> "3:00", 0 -> "Off"
const FMT_COUNT = 1;    // 3 -> "3"
const FMT_BPM = 2;      // 150 -> "150 bpm", 0 -> "Off"
const FMT_BOOL = 3;     // 1 -> "On", 0 -> "Off"
const FMT_SAVE = 4;     // 1 -> "one activity", 0 -> "separate activities"
const FMT_FIRST = 5;    // 1 -> "cold plunge", 0 -> "sauna" (first phase of a session round)

// [ property key, title, selectable values, format, default ]
function settingDefs() {
    return [
        ["coldTarget", Rez.Strings.SetColdTarget, null, FMT_TIME, 600],      // edited in a picker, 1-minute steps
        ["saunaTarget", Rez.Strings.SetSaunaTarget, null, FMT_TIME, 900],    // edited in a picker, 1-minute steps
        ["rounds", Rez.Strings.SetRounds, null, FMT_COUNT, 3],              // edited in a picker; 0 = no limit
        ["coldFirst", Rez.Strings.SetFirst, [0, 1], FMT_FIRST, 0],
        ["combined", Rez.Strings.SetCombined, [0, 1], FMT_SAVE, 0],
        ["interval", Rez.Strings.SetInterval, [0, 30, 60, 120, 300, 600, 900, 1200, 1800], FMT_TIME, 0],
        ["coldLimit", Rez.Strings.SetColdLimit, null, FMT_TIME, 0],         // picker, minutes
        ["saunaLimit", Rez.Strings.SetSaunaLimit, null, FMT_TIME, 0],       // picker, minutes
        ["hrLimit", Rez.Strings.SetHrLimit, null, FMT_BPM, 0],              // picker, bpm
        ["breath", Rez.Strings.SetBreath, [0, 30, 60, 90], FMT_TIME, 0],
        ["gps", Rez.Strings.SetGps, [0, 1], FMT_BOOL, 1],
        ["askSauna", Rez.Strings.SetAskSauna, [0, 1], FMT_BOOL, 0]
    ];
}

function settingText(def) {
    var v = Cfg.get(def[0], def[4]);
    if (def[0].equals("rounds") && v == 0) {
        return Util.str(Rez.Strings.NoLimit);
    }
    return valueText(v, def[3]);
}

// One value of a setting as text.
function valueText(v, fmt) {
    if (fmt == FMT_SAVE) {
        return Util.str((v != 0) ? Rez.Strings.SaveOne : Rez.Strings.SaveSeparate);
    }
    if (fmt == FMT_FIRST) {
        return Util.str((v != 0) ? Rez.Strings.FirstCold : Rez.Strings.FirstSauna);
    }
    if (fmt == FMT_BOOL) {
        return Util.str((v != 0) ? Rez.Strings.On : Rez.Strings.Off);
    }
    if (fmt == FMT_COUNT) {
        return v.format("%d");
    }
    if (v == 0) {
        return Util.str(Rez.Strings.Off);
    }
    if (fmt == FMT_BPM) {
        return v.format("%d") + " bpm";
    }
    return Util.fmtTime(v);
}
