// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;
using Toybox.Graphics as Gfx;
using Toybox.System as Sys;

// The main screen: ready -> phase -> transition -> phase -> ...
// All positions are fractions of the screen size, so the same code works on
// 218 px up to 454 px round displays.
class SessionView extends Ui.View {

    var m;
    var page = 0;           // 0 = main, 1 = time & phase, 2 = session so far, 3 = body
    const PAGES = 4;

    function nextPage(dir) {
        if (m.state == ST_PHASE || m.state == ST_TRANS) {
            page = (page + dir + PAGES) % PAGES;
            Ui.requestUpdate();
        }
    }

    function initialize(model) {
        View.initialize();
        m = model;
    }

    function onShow() {
        m.begin();
    }

    function onUpdate(dc) {
        dc.setColor(Gfx.COLOR_BLACK, Gfx.COLOR_BLACK);
        dc.clear();
        Util.aa(dc);
        if (m.state == ST_READY) {
            page = 0;
            drawReady(dc);
        } else if (page == 1) {
            drawTimePage(dc);
        } else if (page == 2) {
            drawSoFarPage(dc);
        } else if (page == 3) {
            drawBodyPage(dc);
        } else if (m.state == ST_PHASE) {
            drawPhase(dc);
        } else if (m.state == ST_TRANS) {
            drawTransition(dc);
        }
    }

    function hrPair(lo, hi) {
        return ((lo == null) ? "--" : lo.format("%d")) + " / " + ((hi == null) ? "--" : hi.format("%d"));
    }

    // ---- page 1: time of day, session time, phase heart rate ----------------

    function drawTimePage(dc) {
        var gray = Gfx.COLOR_LT_GRAY;
        var k = m.curKind();
        drawPageTitle(dc, Util.str(Rez.Strings.LblTime));
        drawTimer(dc, 0.31, Util.clockStr(), Gfx.COLOR_WHITE, false);

        var rows = [];
        rows.add([Util.str(Rez.Strings.LblSessionTime), Util.fmtTime(m.sessionSec()), Gfx.COLOR_WHITE]);
        if (m.state == ST_PHASE) {
            rows.add([Util.str((k == K_COLD) ? Rez.Strings.ShortCold : Rez.Strings.ShortSauna), Util.fmtTime(m.elapsedSec()), Util.kindColor(k)]);
        } else {
            rows.add([Util.str(Rez.Strings.RowTransition), Util.fmtTime(m.transSec()), gray]);
        }
        rows.add([Util.str(Rez.Strings.LblHr), (m.hr == null) ? "--" : m.hr.format("%d"), Gfx.COLOR_WHITE]);
        rows.add([Util.str(Rez.Strings.LblPhaseHr), hrPair(m.pHrMin, m.pHrMax), Gfx.COLOR_WHITE]);
        rows.add([Util.str(Rez.Strings.LblHrv), (m.hrvMs == null) ? "--" : (m.hrvMs.format("%d") + " ms"), Gfx.COLOR_WHITE]);
        drawRows(dc, rows, 0.52, 0.082, EDGE);
    }

    // Title of a data page with a dot on each side in the colour of the current
    // phase (ice in the water, heat in the sauna, grey during a transition).
    function drawPageTitle(dc, text) {
        var col = (m.state == ST_TRANS) ? Gfx.COLOR_DK_GRAY : Util.kindColor(m.curKind());
        var font = Util.font(F_XT);
        var y = Util.fitY(dc, yy(dc, Y_TITLE), font, text, EDGE);
        var cx = dc.getWidth() / 2;
        var half = dc.getTextWidthInPixels(text, font) / 2;
        var r = dc.getWidth() / 120;
        if (r < 2) {
            r = 2;
        }
        var gap = r * 6;
        dc.setColor(Gfx.COLOR_LT_GRAY, Gfx.COLOR_TRANSPARENT);
        dc.drawText(cx, y, font, text, Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER);
        dc.setColor(col, Gfx.COLOR_TRANSPARENT);
        dc.fillCircle(cx - half - gap, y, r);
        dc.fillCircle(cx + half + gap, y, r);
    }

    // ---- page 3: what the watch knows about the body right now --------------

    function drawBodyPage(dc) {
        var white = Gfx.COLOR_WHITE;
        drawPageTitle(dc, Util.str(Rez.Strings.LblBody));
        var perMin = Util.str(Rez.Strings.UPerMin);
        var rows = [
            [Util.str(Rez.Strings.LblHr), (m.hr == null) ? "--" : (m.hr.format("%d") + perMin), white],
            [Util.str(Rez.Strings.LblHrv), (m.hrvMs == null) ? "--" : (m.hrvMs.format("%d") + " ms"), white],
            [Util.str(Rez.Strings.LblResp), (m.resp == null) ? "--" : (m.resp.format("%d") + perMin), white],
            [Util.str(Rez.Strings.LblStress), (m.stress == null) ? "--" : m.stress.format("%d"), white],
            [Util.str(Rez.Strings.LblBB), bbText(), white]
        ];
        drawRows(dc, rows, 0.30, 0.105, EDGE);
    }

    // "62" before anything changed, "62 → 58" once it has.
    function bbText() {
        if (m.bbStart == null && m.bbNow == null) {
            return "--";
        }
        if (m.bbStart == null) {
            return m.bbNow.format("%d");
        }
        if (m.bbNow == null || m.bbNow == m.bbStart) {
            return m.bbStart.format("%d");
        }
        return m.bbStart.format("%d") + " → " + m.bbNow.format("%d");
    }

    // ---- page 2: what has been done so far ------------------------------------

    function drawSoFarPage(dc) {
        var white = Gfx.COLOR_WHITE;
        drawPageTitle(dc, Util.str(Rez.Strings.LblSoFar));
        var rows = [];
        if (m.hasSauna()) {
            rows.add([Util.str(Rez.Strings.ShortSauna), m.count[K_SAUNA].format("%d") + " x  " + Util.fmtTime(m.total[K_SAUNA]), Util.heatColor()]);
        }
        if (m.hasCold()) {
            rows.add([Util.str(Rez.Strings.ShortCold), m.count[K_COLD].format("%d") + " x  " + Util.fmtTime(m.total[K_COLD]), Util.iceColor()]);
        }
        rows.add([m.hrSummaryLabel(), m.hrSummaryValue(), white]);
        if (m.mode == M_CONTRAST && !m.unlimited) {
            rows.add([Util.str(Rez.Strings.LblRoundsLeft), m.roundsLeft().format("%d"), white]);
        }
        rows.add([Util.str(Rez.Strings.LblSessionTime), Util.fmtTime(m.sessionSec()), white]);
        rows.add([Util.str(Rez.Strings.LblClock), Util.clockStr(), white]);
        drawRows(dc, rows, 0.28, 0.1, EDGE);
    }

    function yy(dc, f) {
        return (dc.getHeight() * f).toNumber();
    }

    function xx(dc, f) {
        return (dc.getWidth() * f).toNumber();
    }

    function txt(dc, fx, fy, font, s, color) {
        dc.setColor(color, Gfx.COLOR_TRANSPARENT);
        dc.drawText(xx(dc, fx), yy(dc, fy), font, s, Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER);
    }

    // First line of the phase screen: never closer to the top than the ring allows.
    function topLineY(dc, f) {
        var y = yy(dc, f);
        var minY = Util.ringInset(dc) + dc.getFontHeight(Util.font(F_XT)) / 2 + 2;
        return (y < minY) ? minY : y;
    }

    // Big timer; falls back to a smaller font when the text would be too wide.
    function drawTimer(dc, fy, s, color, big) {
        var font = big ? Util.font(F_NUM_L) : Util.font(F_NUM_M);
        if (dc.getTextWidthInPixels(s, font) > dc.getWidth() * 0.74) {
            font = Util.font(F_NUM_M);
        }
        if (dc.getTextWidthInPixels(s, font) > dc.getWidth() * 0.74) {
            font = Util.font(F_NUM_S);
        }
        txt(dc, 0.5, fy, font, s, color);
    }

    // Heart rate and temperature as one group in the middle of the screen:
    //   [heart] 152    [drop] 100°C
    // The heart rate always reserves room for three digits, so nothing jumps
    // when it passes 99. Pass tempText = null for the heart rate only.
    function drawHrRow(dc, fy, tempText, kind) {
        var y = yy(dc, fy);
        var w = dc.getWidth();
        var F = Util.font(F_SMALL);
        var L = Gfx.TEXT_JUSTIFY_LEFT | Gfx.TEXT_JUSTIFY_VCENTER;
        var r = w / 32;                     // heart size
        var ir = w / 38;                    // temperature symbol size
        var g = w / 52;                     // gap between a symbol and its number
        var hrText = (m.hr == null) ? "--" : m.hr.format("%d");
        var hrW = dc.getTextWidthInPixels("188", F);
        var heartW = 2 * r + 2;

        if (tempText == null) {
            var x0 = (w - (heartW + g + hrW)) / 2;
            Util.drawHeart(dc, x0 + heartW / 2, y, r);
            dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
            dc.drawText(x0 + heartW + g, y, F, hrText, L);
            return;
        }

        var tW = dc.getTextWidthInPixels(tempText, F);
        var iconW = 2 * ir;
        var gap = w / 16;                   // between the two halves
        var total = heartW + g + hrW + gap + iconW + g + tW;
        var x = (w - total) / 2;
        Util.drawHeart(dc, x + heartW / 2, y, r);
        dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
        dc.drawText(x + heartW + g, y, F, hrText, L);
        x += heartW + g + hrW + gap;
        dc.setColor(Util.kindColor(kind), Gfx.COLOR_TRANSPARENT);
        if (kind == K_COLD) {
            Util.drawDrop(dc, x + ir, y, ir);
        } else {
            Util.drawIcon(dc, K_SAUNA, x + ir, y, ICO_XS);
        }
        dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
        dc.drawText(x + iconW + g, y, F, tempText, L);
    }

    // Heart rate of the whole session as one line: its height and colour
    // follow the heart rate, the white dot marks "now". The line grows from
    // the left; once the field is full the points are merged, so it always
    // shows everything since the first START.
    function drawHrChart(dc, fy) {
        var n = m.hrCols.size();
        if (n < 1 || m.hrLo == null) {
            return;
        }
        var w = dc.getWidth();
        var pitch = (w * 0.56 / HR_COLS).toNumber();
        if (pitch < 2) {
            pitch = 2;
        }
        var band = dc.getHeight() / 13;         // height of the chart
        var lo = m.hrLo - 3;
        var span = m.hrHi - lo;
        if (span < 12) {
            span = 12;
        }
        var x0 = (w - HR_COLS * pitch) / 2;
        var yBase = yy(dc, fy) + band / 2;
        var pen = w / 110;
        if (pen < 2) {
            pen = 2;
        }
        dc.setPenWidth(pen);
        var px = 0;
        var py = 0;
        var have = false;                       // is there a previous point to connect to?
        for (var i = 0; i < n; i += 1) {
            var v = m.hrCols[i];
            if (v <= 0) {
                have = false;                   // no reading: the line breaks here
            } else {
                var x = x0 + i * pitch;
                var y = yBase - ((v - lo) * band) / span;
                if (have) {
                    dc.setColor(m.hrColor(v), Gfx.COLOR_TRANSPARENT);
                    dc.drawLine(px, py, x, y);
                }
                px = x;
                py = y;
                have = true;
            }
        }
        dc.setPenWidth(1);
        if (have) {
            dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
            dc.fillCircle(px, py, pen + 1);
        }
    }

    // Thin bar showing all phases of a session.
    function drawStrip(dc, y, currentFrac) {
        var n = m.plan.size();
        var tw = xx(dc, 0.56);
        var gap = 2;
        var seg = (tw - gap * (n - 1)) / n;
        if (seg < 3) {
            seg = 3;
        }
        var x = (dc.getWidth() - (seg * n + gap * (n - 1))) / 2;
        var hgt = dc.getHeight() / 65;
        if (hgt < 3) {
            hgt = 3;
        }
        for (var i = 0; i < n; i += 1) {
            var k = m.plan[i];
            dc.setColor(Util.kindDim(k), Gfx.COLOR_TRANSPARENT);
            dc.fillRectangle(x, y, seg, hgt);
            var fill = 0;
            if (i < m.idx) {
                fill = seg;
            } else if (i == m.idx) {
                fill = (seg * currentFrac).toNumber();
            }
            if (fill > 0) {
                dc.setColor(Util.kindColor(k), Gfx.COLOR_TRANSPARENT);
                dc.fillRectangle(x, y, fill, hgt);
            }
            x += seg + gap;
        }
    }

    // ---- ready ------------------------------------------------------------

    function drawReady(dc) {
        var gray = Gfx.COLOR_LT_GRAY;
        var title;
        // the short activity names fit the narrow top of a round screen
        if (m.mode == M_COLD) {
            title = Util.str(Rez.Strings.ActCold);
        } else if (m.mode == M_SAUNA) {
            title = Util.str(Rez.Strings.ActSauna);
        } else {
            // the mode name: a session can start with the plunge, so "Sauna" would mislead
            title = Util.str(Rez.Strings.ModeContrast);
        }
        Util.drawFit(dc, 0.21, Util.font(F_SMALL), title, Gfx.COLOR_WHITE, EDGE);

        var goal = Util.str(Rez.Strings.LblGoal) + " ";
        if (m.mode == M_CONTRAST) {
            // the two goals in the order of a round ("Session starts with" setting)
            var ySauna = m.coldFirst ? 0.46 : 0.36;
            var yCold = m.coldFirst ? 0.36 : 0.46;
            txt(dc, 0.5, ySauna, Util.font(F_TINY), Util.str(Rez.Strings.ShortSauna) + "  " + Util.fmtTime(m.saunaTarget), Util.heatColor());
            txt(dc, 0.5, yCold, Util.font(F_TINY), Util.str(Rez.Strings.ShortCold) + "  " + Util.fmtTime(m.coldTarget), Util.iceColor());
            txt(dc, 0.5, 0.555, Util.font(F_XT), m.unlimited ? Util.str(Rez.Strings.NoLimit) : ( Util.str(Rez.Strings.LblRounds) + ": " + m.rounds.format("%d")), gray);
        } else {
            var k = m.plan[0];
            Util.drawKindIcon(dc, k, xx(dc, 0.5), yy(dc, 0.38), ICO_L);
            var tgt = m.target(k);
            if (tgt > 0) {
                txt(dc, 0.5, 0.535, Util.font(F_TINY), goal + Util.fmtTime(tgt), Util.kindColor(k));
            }
        }

        drawHrRow(dc, 0.675, null, K_COLD);

        if (m.gpsActive) {
            if (m.gpsFix) {
                txt(dc, 0.5, 0.775, Util.font(F_XT), Util.str(Rez.Strings.GpsOk), Gfx.COLOR_GREEN);
            } else {
                txt(dc, 0.5, 0.775, Util.font(F_XT), Util.str(Rez.Strings.GpsWait), gray);
            }
        }
        if (m.rec.busy()) {
            // the previous activity is still being written; a START pressed now is remembered
            Util.drawFit(dc, Y_HINT, Util.font(F_XT), Util.str((m.queuedStartMs != null) ? Rez.Strings.HintQueued : Rez.Strings.HintSaving), (m.queuedStartMs != null) ? Util.iceColor() : gray, EDGE);
        } else {
            Util.drawFit(dc, Y_HINT, Util.font(F_XT), Util.str(Rez.Strings.HintStart), Util.iceColor(), EDGE);
        }
    }

    // ---- in the water / in the sauna ----------------------------------------

    function drawPhase(dc) {
        var gray = Gfx.COLOR_LT_GRAY;
        var k = m.curKind();
        var col = Util.kindColor(k);
        var sec = m.elapsedSec();
        var tgt = m.target(k);
        var alarm = m.limitTime || m.limitHr;

        var ratio = 0.0;                    // time / goal, may exceed 1
        if (tgt > 0) {
            ratio = sec.toFloat() / tgt;
        }
        var frac = (ratio > 1.0) ? 1.0 : ratio;     // progress of this phase, for the phase bar
        if (alarm) {
            // a limit alarm overrides everything: full red ring
            Util.drawRing(dc, 1.0, Gfx.COLOR_RED, Util.kindDim(k), Gfx.COLOR_RED);
        } else {
            Util.drawRing(dc, ratio, col, Util.kindDim(k), Util.overColor());
        }

        // top: the round number (session only)
        if (m.mode == M_CONTRAST) {
            dc.setColor(gray, Gfx.COLOR_TRANSPARENT);
            var yr = topLineY(dc, 0.175);
            dc.drawText(xx(dc, 0.5), yr, Util.font(F_XT), Util.str(Rez.Strings.LblRound) + " " + m.roundNo().format("%d") + (m.unlimited ? "" : (" / " + m.rounds.format("%d"))), Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER);
            // bar of all phases, right under the round number
            if (!m.unlimited) {
                drawStrip(dc, yr + dc.getFontHeight(Util.font(F_XT)) / 2 + 2, frac);
            }
        }
        var iconY = (m.mode == M_CONTRAST) ? 0.305 : 0.275;

        // above the timer: the phase symbol (colour + symbol say "water" or
        // "sauna"); words appear only for a limit warning or the breathing cue
        if (alarm) {
            txt(dc, 0.5, iconY, Util.font(F_TINY), Util.str(Rez.Strings.LblLimit), Gfx.COLOR_RED);
        } else if (m.breathing()) {
            txt(dc, 0.5, iconY, Util.font(F_TINY), Util.str((sec % 10 < 4) ? Rez.Strings.LblInhale : Rez.Strings.LblExhale), Gfx.COLOR_WHITE);
        } else {
            Util.drawKindIcon(dc, k, xx(dc, 0.5), yy(dc, iconY), (m.mode == M_CONTRAST) ? ICO_S : ICO_M);
        }

        drawTimer(dc, 0.45, Util.fmtTime(sec), Gfx.COLOR_WHITE, true);

        // middle line: BACK warning, or the goal (with overtime once it is passed)
        if (m.backArmedMs != null) {
            // second BACK ends the session, UP throws the phase away (BACK held 1.5 s does the same)
            txt(dc, 0.5, 0.605, Util.font(F_XT), Util.str(gTouchUi ? Rez.Strings.HintDiscardPhaseTouch : Rez.Strings.HintDiscardPhase), Gfx.COLOR_RED);
        } else if (tgt > 0) {
            var goalTxt = Util.str(Rez.Strings.LblGoal) + " " + Util.fmtTime(tgt);
            if (sec > tgt) {
                goalTxt = goalTxt + "   +" + Util.fmtTime(sec - tgt);
            }
            txt(dc, 0.5, 0.605, Util.font(F_XT), goalTxt, (sec > tgt) ? col : gray);
        }
        drawHrChart(dc, 0.70);

        drawHrRow(dc, 0.785, m.tempText(k), k);
    }

    // ---- walking between sauna and water ------------------------------------

    function drawTransition(dc) {
        var gray = Gfx.COLOR_LT_GRAY;
        var k = m.curKind();        // the phase that comes next
        Util.drawDashedRing(dc);

        dc.setColor(gray, Gfx.COLOR_TRANSPARENT);
        dc.drawText(xx(dc, 0.5), topLineY(dc, 0.185), Util.font(F_XT), Util.str(Rez.Strings.LblTransition), Gfx.TEXT_JUSTIFY_CENTER | Gfx.TEXT_JUSTIFY_VCENTER);
        drawTimer(dc, 0.33, Util.fmtTime(m.transSec()), gray, false);
        // middle line: BACK warning (wide enough here) or the "not counted" note
        var left = m.recLeft();
        if (m.backArmedMs != null) {
            txt(dc, 0.5, 0.47, Util.font(F_XT), Util.str(Rez.Strings.HintBackEnd), Gfx.COLOR_RED);
        } else if (m.discardedMs != null && (Sys.getTimer() - m.discardedMs) < 4000) {
            txt(dc, 0.5, 0.47, Util.font(F_XT), Util.str(Rez.Strings.MsgPhaseDiscarded), Util.heatColor());
        } else if (left != null) {
            // the 60 s measurement after leaving: a bar that fills up and the seconds left
            var bw = xx(dc, 0.5);
            var bx = (dc.getWidth() - bw) / 2;
            var by = yy(dc, 0.455);
            var bh = dc.getHeight() / 65;
            if (bh < 3) {
                bh = 3;
            }
            dc.setColor(Gfx.COLOR_DK_GRAY, Gfx.COLOR_TRANSPARENT);
            dc.fillRoundedRectangle(bx, by, bw, bh, bh / 2);
            dc.setColor(Util.iceColor(), Gfx.COLOR_TRANSPARENT);
            dc.fillRoundedRectangle(bx, by, (bw * (60 - left)) / 60, bh, bh / 2);
            txt(dc, 0.5, 0.52, Util.font(F_XT), Util.str(Rez.Strings.LblAfterExit) + " " + Util.fmtTime(left), Util.iceColor());
        } else {
            txt(dc, 0.5, 0.47, Util.font(F_XT), Util.str(Rez.Strings.LblNotCounted), Gfx.COLOR_DK_GRAY);
        }

        txt(dc, 0.5, 0.57, Util.font(F_XT), Util.str(Rez.Strings.LblNext), gray);
        var nextName = Util.str((k == K_COLD) ? Rez.Strings.ShortCold : Rez.Strings.ShortSauna);
        var tgt = m.target(k);
        if (tgt > 0) {
            nextName = nextName + "  " + Util.fmtTime(tgt);
        }
        txt(dc, 0.5, 0.66, Util.font(F_SMALL), nextName, Util.kindColor(k));

        drawHrRow(dc, 0.765, null, K_COLD);

        if (m.rec.busy()) {
            Util.drawFit(dc, Y_HINT, Util.font(F_XT), Util.str((m.queuedStartMs != null) ? Rez.Strings.HintQueued : Rez.Strings.HintSaving), (m.queuedStartMs != null) ? Util.kindColor(k) : gray, 10);
        } else {
            Util.drawFit(dc, Y_HINT, Util.font(F_XT), Util.str(Rez.Strings.HintEnter), Util.kindColor(k), 10);
        }
    }
}

// Buttons only (see ButtonsDelegate): START = next step, UP / DOWN = data pages,
// BACK twice = finish. Touch never reaches these functions.
class SessionDelegate extends ButtonsDelegate {

    var m;
    var view;
    function initialize(model, aView) {
        ButtonsDelegate.initialize();
        m = model;
        view = aView;
    }

    // BACK held for 1.5 s during a phase = discard that phase.
    function onBackHold() {
        if (m.state == ST_PHASE) {
            discardNow();
            return true;
        }
        return onBack();
    }

    function discardNow() {
        m.discardPhase();
        afterDiscard();
    }

    function afterDiscard() {
        if (m.state == ST_DONE) {
            if (m.isEmpty()) {
                getApp().flow.cancel();     // single mode: nothing left, back to the menu
            } else {
                getApp().flow.afterSession();
            }
        } else {
            Ui.requestUpdate();
        }
    }

    // While the red "BACK again" warning is shown, UP also discards the phase
    // (for watches that do not report how long a button was held).
    function onPreviousPage() {
        if (m.state == ST_PHASE && m.backArmedMs != null) {
            discardNow();
            return true;
        }
        view.nextPage(-1);
        return true;
    }

    function onSelect() {
        if ((m.state == ST_READY || m.state == ST_TRANS) && m.mode == M_CONTRAST && m.curKind() == K_SAUNA && m.queuedStartMs == null) {
            getApp().flow.askSaunaThenStart();     // sauna type (and temperature), then the sauna starts
            return true;
        }
        m.next();
        if (m.needsFeeling()) {
            getApp().flow.askPhaseFeeling();
        } else if (m.state == ST_DONE) {
            getApp().flow.afterSession();
        } else {
            Ui.requestUpdate();
        }
        return true;
    }

    function onBack() {
        if (m.state == ST_READY) {
            // nothing recorded yet: just leave
            getApp().flow.cancel();
            return true;
        }
        var now = Sys.getTimer();
        if (m.backArmedMs != null && (now - m.backArmedMs) < 3000) {
            m.finishEarly();
            getApp().flow.afterSession();
        } else {
            m.backArmedMs = now;
            Util.vibeShort();
            Ui.requestUpdate();
        }
        return true;
    }

    // DOWN button = next data page (UP: see onPreviousPage above)
    function onNextPage() {
        view.nextPage(1);
        return true;
    }

    // Touch watches: a swipe only changes the data screen. It never throws
    // a phase away, even while the red warning is shown (wet fingers);
    // discarding stays on the BACK button held for 1.5 s.
    function onSwipePage(step) {
        view.nextPage(step);
        return true;
    }

    function onMenu() {
        return true;
    }
}
