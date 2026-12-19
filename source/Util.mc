// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;
using Toybox.System as Sys;
using Toybox.Attention as Att;
using Toybox.Graphics as Gfx;
using Toybox.Math as Math;

// Font roles. The app draws with its own typeface (Outfit, bundled as bitmap
// fonts in resources*/fonts), so the screens look the same on every watch.
const F_XT = 0;         // hints, small labels, titles (DM Mono, as in the first mock-ups)
const F_TINY = 1;       // secondary lines
const F_SMALL = 2;      // heart rate, temperature, screen titles (bold)
const F_MED = 3;        // app name, list entries
const F_NUM_S = 4;      // numbers, small
const F_NUM_M = 5;      // numbers, medium
const F_NUM_L = 6;      // the big timer
const F_ROW = 7;        // table rows, list entries (Outfit, small)

// Icon sizes (phase symbols come from a small icon font: "m" = snowflake, "s" = heat waves)
const ICO_L = 0;        // ready screen
const ICO_M = 1;        // phase screen
const ICO_S = 2;        // phase screen in session mode
const ICO_XS = 3;       // next to the temperature, above question titles

// App version; written from the VERSION file when the project is packed.
const APP_VERSION = "1.4.0";

// Small helpers shared by all screens.
module Util {

    var fonts = null;
    var icons = null;

    // Icon fonts are loaded one by one, the first time each size is drawn.
    function iconFont(size) {
        if (icons == null) {
            icons = [null, null, null, null];
        }
        if (icons[size] == null) {
            var ids = [Rez.Fonts.FIcoL, Rez.Fonts.FIcoM, Rez.Fonts.FIcoS, Rez.Fonts.FIcoXS];
            icons[size] = Ui.loadResource(ids[size]);
        }
        return icons[size];
    }

    // Draws the phase symbol centred on (x, y). The colour must be set by the caller.
    function drawIcon(dc, kind, x, y, size) {
        dc.drawText(x, y, iconFont(size), (kind == K_COLD) ? "m" : "s", Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER);
    }

    // Phase symbol in the colour of its phase.
    function drawKindIcon(dc, kind, x, y, size) {
        dc.setColor(kindColor(kind), Gfx.COLOR_TRANSPARENT);
        drawIcon(dc, kind, x, y, size);
    }

    // Returns the font for a role (F_XT ... F_ROW). Each font is loaded the
    // first time it is used and then kept: custom fonts take the app's
    // memory, so fonts a screen never uses are never loaded.
    function font(role) {
        if (fonts == null) {
            fonts = [null, null, null, null, null, null, null, null];
        }
        if (fonts[role] == null) {
            var ids = [Rez.Fonts.FXt, Rez.Fonts.FTiny, Rez.Fonts.FSmall, Rez.Fonts.FMed, Rez.Fonts.FNumS, Rez.Fonts.FNumM, Rez.Fonts.FNumL, Rez.Fonts.FRow];
            fonts[role] = Ui.loadResource(ids[role]);
        }
        return fonts[role];
    }

    // ---- text -----------------------------------------------------------

    function str(id) {
        return Ui.loadResource(id);
    }

    // 185 -> "3:05"
    function fmtTime(sec) {
        if (sec == null) {
            return "--";
        }
        if (sec < 0) {
            sec = 0;
        }
        var m = sec / 60;
        var s = sec % 60;
        return m.format("%d") + ":" + s.format("%02d");
    }

    // Current time of day, honouring the 12/24 h setting.
    function clockStr() {
        var ct = Sys.getClockTime();
        var h = ct.hour;
        if (!Sys.getDeviceSettings().is24Hour) {
            h = h % 12;
            if (h == 0) {
                h = 12;
            }
        }
        return h.format("%d") + ":" + ct.min.format("%02d");
    }

    // ---- temperature (stored in Celsius, shown in the watch's unit) ------

    function useF() {
        return Sys.getDeviceSettings().temperatureUnits == Sys.UNIT_STATUTE;
    }

    function cToDisp(c) {
        if (useF()) {
            return Math.round(c * 9.0 / 5.0 + 32.0).toNumber();
        }
        return c;
    }

    function dispToC(v) {
        if (useF()) {
            return Math.round((v - 32) * 5.0 / 9.0).toNumber();
        }
        return v;
    }

    function unitStr() {
        return useF() ? "°F" : "°C";
    }

    function tempStr(c) {
        return cToDisp(c).format("%d") + unitStr();
    }

    // ---- colours ----------------------------------------------------------
    // MIP screens only show 64 colours, AMOLED screens show the exact shade.

    function isAmoled() {
        var ds = Sys.getDeviceSettings();
        if (ds has :requiresBurnInProtection) {
            return ds.requiresBurnInProtection;
        }
        return false;
    }

    function iceColor() {
        return isAmoled() ? 0x78CDFF : 0x55AAFF;
    }

    function heatColor() {
        return isAmoled() ? 0xFF963C : 0xFFAA00;
    }

    function iceDim() {
        return isAmoled() ? 0x1E4A6A : Gfx.COLOR_DK_GRAY;
    }

    function heatDim() {
        return isAmoled() ? 0x6E3C19 : Gfx.COLOR_DK_GRAY;
    }

    function kindColor(kind) {
        return (kind == K_COLD) ? iceColor() : heatColor();
    }

    function kindDim(kind) {
        return (kind == K_COLD) ? iceDim() : heatDim();
    }

    // Colour of the second lap of the ring: time beyond the goal.
    function overColor() {
        return 0x55FF55;
    }

    // ---- vibration --------------------------------------------------------

    function vibe(pattern) {
        if (Att has :vibrate) {
            try {
                Att.vibrate(pattern);
            } catch (e) {
                // vibration switched off or refused by the watch: the alert is only visual
            }
        }
    }

    function vibeShort() {
        vibe([new Att.VibeProfile(60, 200)]);
    }

    function vibeDouble() {
        vibe([new Att.VibeProfile(80, 200), new Att.VibeProfile(0, 150), new Att.VibeProfile(80, 200)]);
    }

    function vibeLong() {
        vibe([new Att.VibeProfile(50, 900)]);
    }

    function vibeAlarm() {
        vibe([
            new Att.VibeProfile(100, 500), new Att.VibeProfile(0, 200),
            new Att.VibeProfile(100, 500), new Att.VibeProfile(0, 200),
            new Att.VibeProfile(100, 500)
        ]);
    }

    // ---- backlight together with an alert -----------------------------------
    // The screen lights up for a few seconds when the goal or a limit is
    // reached. It is switched off again by lightTick(), because some screens
    // (AMOLED) do not allow apps to keep the light on for long.

    var lightOffAt = null;

    function lightOn() {
        if (!(Att has :backlight)) {
            return;
        }
        try {
            Att.backlight(true);
            lightOffAt = Sys.getTimer();    // switched on now; lightTick() turns it off 8 s later
        } catch (e) {
            lightOffAt = null;
        }
    }

    function lightOff() {
        if (lightOffAt == null) {
            return;
        }
        lightOffAt = null;      // set only by lightOn(), so the watch has a backlight to switch
        try {
            Att.backlight(false);
        } catch (e) {
        }
    }

    // Called once per second.
    function lightTick() {
        if (lightOffAt != null && (Sys.getTimer() - lightOffAt) >= 8000) {
            lightOff();
        }
    }

    // ---- round-screen layout ---------------------------------------------------

    // Width of the progress ring.
    function ringPen(dc) {
        return dc.getWidth() / 28;
    }

    // Space between the screen edge and usable area when a progress ring is drawn.
    function ringInset(dc) {
        return 2 + ringPen(dc) + 2;
    }

    // Returns a y position (pixels) at which `text` fits inside the round screen.
    // Starts at y and, only if the text is too wide there, moves the line
    // towards the centre step by step. inset = free margin at the screen edge.
    function fitY(dc, y, font, text, inset) {
        var w = dc.getWidth();
        var cy = dc.getHeight() / 2;
        var rad = w / 2 - inset;
        var half = dc.getTextWidthInPixels(text, font) / 2 + 2;
        var fh = dc.getFontHeight(font) / 2;
        var step = w / 130;
        var dir = (y > cy) ? -1 : 1;
        for (var i = 0; i < 14; i += 1) {
            var dy = y - cy;
            if (dy < 0) {
                dy = -dy;
            }
            dy += fh;
            if ((half * half + dy * dy) <= (rad * rad)) {
                return y;
            }
            y += dir * step;
        }
        return y;
    }

    // Centred text on a line that is fitted to the round screen (see fitY).
    function drawFit(dc, fy, font, text, color, inset) {
        var y = fitY(dc, (dc.getHeight() * fy).toNumber(), font, text, inset);
        dc.setColor(color, Gfx.COLOR_TRANSPARENT);
        dc.drawText(dc.getWidth() / 2, y, font, text, Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER);
        return y;
    }

    // ---- small drawings ---------------------------------------------------

    function aa(dc) {
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }
    }

    // Water drop. Colour must be set by the caller.
    function drawDrop(dc, x, y, r) {
        var rc = (r * 2) / 3;               // radius of the round bottom
        var yc = y + r - rc;                // centre of the round bottom
        dc.fillCircle(x, yc, rc);
        dc.fillPolygon([[x, y - r], [x - rc, yc - rc / 3], [x + rc, yc - rc / 3]]);
    }

    // Heart symbol next to the heart rate.
    function drawHeart(dc, x, y, r) {
        dc.setColor(0xFF0055, Gfx.COLOR_TRANSPARENT);
        dc.fillCircle(x - r / 2, y - r / 3, r / 2 + 1);
        dc.fillCircle(x + r / 2, y - r / 3, r / 2 + 1);
        dc.fillPolygon([[x - r - 1, y - r / 6], [x + r + 1, y - r / 6], [x, y + r]]);
    }

    // Logo of the first screen: a thermometer, heat above and ice below.
    function drawThermo(dc, cx, cy, size) {
        var tube = size / 4;                // body width
        var bulb = size / 5;                // bulb radius
        var top = cy - size / 2;
        var bot = cy + size / 2;
        var body = 0x2A2E36;
        dc.setColor(body, Gfx.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(cx - tube / 2, top, tube, bot - bulb - top, tube / 2);
        dc.fillCircle(cx, bot - bulb, bulb);
        var iw = tube * 0.42;
        var ir = bulb * 0.72;
        var mid = top + (bot - bulb - top) * 0.45;
        dc.setColor(heatColor(), Gfx.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(cx - iw / 2, top + tube / 3, iw, mid - top, iw / 2);
        dc.setColor(iceColor(), Gfx.COLOR_TRANSPARENT);
        dc.fillRectangle(cx - iw / 2, mid, iw, bot - bulb - mid);
        dc.fillCircle(cx, bot - bulb, ir);
        dc.setColor(Gfx.COLOR_LT_GRAY, Gfx.COLOR_TRANSPARENT);
        for (var i = 0; i < 5; i += 1) {
            var y = top + tube / 2 + ((bot - bulb - top - tube) * i) / 4;
            dc.fillRectangle(cx + tube / 2 + 3, y - 1, (i % 2 == 0) ? 7 : 4, 2);
        }
    }

    // Arc from 12 o'clock clockwise with an arrow head at its tip. The arrow
    // points the way the arc grows; its base is as wide as the ring and its
    // tip lies on the ring's centre line, so it stays inside the ring.
    // frac is below 1 (a full lap is drawn as a circle, see drawRing).
    function drawRingArc(dc, cx, cy, r, pen, frac, color) {
        var deg = (360.0 * frac).toNumber();
        if (deg < 2) {
            return;
        }
        var end = 90 - deg;
        if (end < 0) {
            end += 360;
        }
        dc.setPenWidth(pen);
        dc.setColor(color, Gfx.COLOR_TRANSPARENT);
        dc.drawArc(cx, cy, r, Gfx.ARC_CLOCKWISE, 90, end);
        dc.setPenWidth(1);
        var a = Math.toRadians(90 - deg);
        var ca = Math.cos(a);
        var sa = Math.sin(a);
        var half = pen * 0.5;
        var a2 = a - (pen * 0.8) / r;
        dc.fillPolygon([
            [(cx + Math.cos(a2) * r).toNumber(), (cy - Math.sin(a2) * r).toNumber()],
            [(cx + ca * (r + half)).toNumber(), (cy - sa * (r + half)).toNumber()],
            [(cx + ca * (r - half)).toNumber(), (cy - sa * (r - half)).toNumber()]
        ]);
    }

    // Progress ring around the edge of the screen.
    //   ratio = elapsed time / goal (0 when there is no goal)
    //   0 .. 1   first lap in the phase colour on a dim track
    //   1 .. 2   the ring stays full and a second lap grows in `over` colour
    //   2 ..     the whole ring is in `over` colour
    function drawRing(dc, ratio, color, dim, over) {
        var w = dc.getWidth();
        var cx = w / 2;
        var cy = dc.getHeight() / 2;
        var pen = ringPen(dc);
        var r = w / 2 - pen / 2 - 2;
        dc.setPenWidth(pen);
        if (ratio >= 2.0) {
            dc.setColor(over, Gfx.COLOR_TRANSPARENT);
            dc.drawCircle(cx, cy, r);
        } else if (ratio >= 1.0) {
            dc.setColor(color, Gfx.COLOR_TRANSPARENT);
            dc.drawCircle(cx, cy, r);
            drawRingArc(dc, cx, cy, r, pen, ratio - 1.0, over);
        } else {
            dc.setColor(dim, Gfx.COLOR_TRANSPARENT);
            dc.drawCircle(cx, cy, r);
            drawRingArc(dc, cx, cy, r, pen, ratio, color);
        }
        dc.setPenWidth(1);
    }

    // Dashed grey ring used on the transition screen.
    function drawDashedRing(dc) {
        var w = dc.getWidth();
        var cx = w / 2;
        var cy = dc.getHeight() / 2;
        var r = w / 2 - 6;
        dc.setPenWidth(3);
        dc.setColor(Gfx.COLOR_DK_GRAY, Gfx.COLOR_TRANSPARENT);
        for (var a = 0; a < 360; a += 15) {
            dc.drawArc(cx, cy, r, Gfx.ARC_COUNTER_CLOCKWISE, a, a + 7);
        }
        dc.setPenWidth(1);
    }
}
