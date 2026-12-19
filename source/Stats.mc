// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.Application as App;
using Toybox.WatchUi as Ui;
using Toybox.Graphics as Gfx;
using Toybox.Time as Time;
using Toybox.Time.Gregorian as Greg;
using Toybox.Lang as Lang;
using Toybox.Math as Math;

// Season statistics kept on the watch (Application.Storage), one record per
// season. A season runs from 1 July to 30 June, so one winter is one season.
module Stats {

    function currentSeason() {
        var g = Greg.info(Time.now(), Time.FORMAT_SHORT);
        return (g.month >= 7) ? g.year : (g.year - 1);
    }

    function empty(season) {
        return { "season" => season, "cold" => 0, "sauna" => 0, "coldTime" => 0, "saunaTime" => 0, "longest" => 0, "longestSauna" => 0 };
    }

    // All seasons on record, as a dictionary season -> record.
    function loadAll() {
        var d = null;
        try {
            d = App.Storage.getValue("seasons");
        } catch (e) {
            // storage could not be read: the same as nothing stored
        }
        if (d == null || !(d instanceof Lang.Dictionary)) {
            d = {};
        }
        return d;
    }

    // Seasons that have data, newest first.
    function seasons() {
        var keys = loadAll().keys();
        var out = [];
        for (var i = 0; i < keys.size(); i += 1) {
            var k = keys[i];
            if (k instanceof Lang.Number) {
                out.add(k);
            }
        }
        // simple descending sort (a handful of entries)
        for (var i = 0; i < out.size(); i += 1) {
            for (var j = i + 1; j < out.size(); j += 1) {
                if (out[j] > out[i]) {
                    var t = out[i];
                    out[i] = out[j];
                    out[j] = t;
                }
            }
        }
        return out;
    }

    function load(season) {
        var all = loadAll();
        var d = all[season];
        if (d == null || !(d instanceof Lang.Dictionary)) {
            return empty(season);
        }
        // records written by older versions may miss a key (the sauna record was
        // added later): a missing or non-numeric value counts as 0
        var keys = ["cold", "sauna", "coldTime", "saunaTime", "longest", "longestSauna"];
        for (var i = 0; i < keys.size(); i += 1) {
            var v = d[keys[i]];
            if (v == null || !(v instanceof Lang.Number)) {
                d[keys[i]] = 0;
            }
        }
        d["season"] = season;
        return d;
    }

    // Called once after a session whose activities were saved.
    function record(coldCount, coldTotal, coldLongest, saunaCount, saunaTotal, saunaLongest) {
        var season = currentSeason();
        var all = loadAll();
        var d = load(season);
        d["cold"] = d["cold"] + coldCount;
        d["sauna"] = d["sauna"] + saunaCount;
        d["coldTime"] = d["coldTime"] + coldTotal;
        d["saunaTime"] = d["saunaTime"] + saunaTotal;
        if (coldLongest > d["longest"]) {
            d["longest"] = coldLongest;
        }
        if (saunaLongest > d["longestSauna"]) {
            d["longestSauna"] = saunaLongest;
        }
        all[season] = d;
        try {
            App.Storage.setValue("seasons", all);
        } catch (e) {
        }
    }

    // Last used temperatures / water type, offered as defaults next time.
    function loadLast() {
        var d = null;
        try {
            d = App.Storage.getValue("last");
        } catch (e) {
            // storage could not be read: the defaults below are used
        }
        if (d == null || !(d instanceof Lang.Dictionary)) {
            d = {};
        }
        // every key must hold a number: the pickers start from these values
        if (!(d["wt"] instanceof Lang.Number)) {
            d["wt"] = 4;
        }
        if (!(d["st"] instanceof Lang.Number)) {
            d["st"] = 85;
        }
        if (!(d["wtype"] instanceof Lang.Number) || d["wtype"] < 0 || d["wtype"] > 6) {
            d["wtype"] = 1;
        }
        if (!(d["stype"] instanceof Lang.Number) || d["stype"] < 0 || d["stype"] > 10) {
            d["stype"] = 0;         // the first sauna type in the list
        }
        return d;
    }

    function saveLast(waterTemp, saunaTemp, waterType, saunaType) {
        var d = loadLast();
        if (waterTemp != null) {
            d["wt"] = waterTemp;
        }
        if (saunaTemp != null) {
            d["st"] = saunaTemp;
        }
        if (waterType != null) {
            d["wtype"] = waterType;
        }
        if (saunaType != null) {
            d["stype"] = saunaType;
        }
        try {
            App.Storage.setValue("last", d);
        } catch (e) {
        }
    }
}

// Shared layout positions (fractions of the screen height), so that titles
// and button hints sit at the same height on every screen.
const Y_TITLE = 0.15;     // small grey title of an information screen
const Y_HINT = 0.87;      // button hint at the bottom
const EDGE = 3;           // free margin at the edge of a screen without a ring
const DASH_INSET = 10;    // the same on the transition screen, whose dashed ring takes the outer 8 px

// Draws "label ........ value" rows; used by the stats, summary and data pages.
// On a round screen the lower and upper rows have less room, so each row is
// pulled in as far as the circle requires.
// inset = free margin at the screen edge (EDGE, or Util.ringInset(dc) when a ring is drawn)
function drawRows(dc, rows, yStart, yStep, inset) {
    var w = dc.getWidth();
    var h = dc.getHeight();
    var cx = w / 2;
    var cy = h / 2;
    var fh = dc.getFontHeight(Util.font(F_ROW));
    var rad = w / 2 - inset;
    // the row closest to the top or bottom of the round screen has the least
    // room; all rows share its margins, so labels and values line up
    var xl = (w * 0.11).toNumber();
    var xr = (w * 0.89).toNumber();
    for (var i = 0; i < rows.size(); i += 1) {
        var y = (h * (yStart + i * yStep)).toNumber();
        var dy = y - cy;
        if (dy < 0) {
            dy = -dy;
        }
        dy += fh / 2;
        if (dy < rad) {
            var halfW = Math.sqrt(rad * rad - dy * dy).toNumber();
            if (cx - halfW > xl) {
                xl = cx - halfW;
            }
            if (cx + halfW < xr) {
                xr = cx + halfW;
            }
        }
    }
    for (var i = 0; i < rows.size(); i += 1) {
        var y = (h * (yStart + i * yStep)).toNumber();
        var row = rows[i];
        dc.setColor(Gfx.COLOR_LT_GRAY, Gfx.COLOR_TRANSPARENT);
        dc.drawText(xl, y, Util.font(F_ROW), row[0], Gfx.TEXT_JUSTIFY_LEFT | Gfx.TEXT_JUSTIFY_VCENTER);
        dc.setColor(row[2], Gfx.COLOR_TRANSPARENT);
        dc.drawText(xr, y, Util.font(F_ROW), row[1], Gfx.TEXT_JUSTIFY_RIGHT | Gfx.TEXT_JUSTIFY_VCENTER);
    }
}

class StatsView extends Ui.View {

    var list = [];      // seasons with data, newest first
    var idx = 0;

    function initialize() {
        View.initialize();
    }

    function onShow() {
        list = Stats.seasons();
        var cur = Stats.currentSeason();
        if (list.size() == 0 || list[0] != cur) {
            list = [cur].addAll(list);     // the current season is always shown, even when empty
        }
        idx = 0;
    }

    function move(dir) {
        var n = list.size();
        idx = (idx + dir + n) % n;
        Ui.requestUpdate();
    }

    function onUpdate(dc) {
        dc.setColor(Gfx.COLOR_BLACK, Gfx.COLOR_BLACK);
        dc.clear();
        Util.aa(dc);
        if (list.size() == 0) {
            onShow();
        }
        var season = list[idx];
        var d = Stats.load(season);

        var title = Util.str(Rez.Strings.StSeason) + " " + season.format("%d") + "/" + ((season + 1) % 100).format("%02d");
        Util.drawFit(dc, Y_TITLE, Util.font(F_XT), title, Gfx.COLOR_LT_GRAY, EDGE);

        var white = Gfx.COLOR_WHITE;
        var rows = [
            [Util.str(Rez.Strings.StCold), d["cold"].format("%d"), Util.iceColor()],
            [Util.str(Rez.Strings.StSauna), d["sauna"].format("%d"), Util.heatColor()],
            [Util.str(Rez.Strings.StColdTime), Util.fmtTime(d["coldTime"]), white],
            [Util.str(Rez.Strings.StSaunaTime), Util.fmtTime(d["saunaTime"]), white],
            [Util.str(Rez.Strings.StLongest), Util.fmtTime(d["longest"]), white],
            [Util.str(Rez.Strings.StLongestSauna), Util.fmtTime(d["longestSauna"]), white]
        ];
        drawRows(dc, rows, 0.28, 0.1, EDGE);
        if (list.size() > 1) {
            Util.drawFit(dc, Y_HINT, Util.font(F_XT), Util.str(gTouchUi ? Rez.Strings.HintYearsTouch : Rez.Strings.HintYears), Gfx.COLOR_DK_GRAY, EDGE);
        }
    }
}

class StatsDelegate extends ButtonsDelegate {

    var view;

    function initialize(aView) {
        ButtonsDelegate.initialize();
        view = aView;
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
        Ui.popView(Ui.SLIDE_RIGHT);
        return true;
    }

    function onBack() {
        Ui.popView(Ui.SLIDE_RIGHT);
        return true;
    }
}
