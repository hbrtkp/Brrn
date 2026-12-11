// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;
using Toybox.Graphics as Gfx;
using Toybox.System as Sys;
using Toybox.Lang as Lang;

// Summary after the session. While a recording is still open the user can
// save it (START) or throw it away (BACK twice).
class SummaryView extends Ui.View {

    var m;
    var discardArmedMs = null;

    function initialize(model) {
        View.initialize();
        m = model;
    }

    function onUpdate(dc) {
        var h = dc.getHeight();
        var white = Gfx.COLOR_WHITE;
        dc.setColor(Gfx.COLOR_BLACK, Gfx.COLOR_BLACK);
        dc.clear();
        Util.aa(dc);
        if (discardArmedMs != null && (Sys.getTimer() - discardArmedMs) >= 4000) {
            discardArmedMs = null;
        }

        var left = m.recLeft();
        if (left != null && left > 0) {
            // "60 s after leaving" still running: green ring fills up, title counts down
            Util.drawRing(dc, (60.0 - left) / 60.0, Util.overColor(), Gfx.COLOR_DK_GRAY, Util.overColor());
            Util.drawFit(dc, Y_TITLE, Util.font(F_XT), Util.str(Rez.Strings.SumIn) + " " + Util.fmtTime(left), Util.overColor(), Util.ringInset(dc));
        } else {
            Util.drawFit(dc, Y_TITLE, Util.font(F_XT), Util.str(Rez.Strings.SumTitle), Gfx.COLOR_LT_GRAY, EDGE);
        }

        var rows = [];
        var nS = m.count[K_SAUNA];
        var nC = m.count[K_COLD];
        if (nS > 0) {
            rows.add([Util.str(Rez.Strings.ShortSauna), nS.format("%d") + " x  " + Util.fmtTime(m.total[K_SAUNA]), Util.heatColor()]);
        }
        if (nC > 0) {
            rows.add([Util.str(Rez.Strings.ShortCold), nC.format("%d") + " x  " + Util.fmtTime(m.total[K_COLD]), Util.iceColor()]);
        }

        rows.add([m.hrSummaryLabel(), m.hrSummaryValue(), white]);

        // temperatures share one row when both are known
        var wT = (nC > 0) ? m.waterTemp : null;
        var sT = (nS > 0) ? m.saunaTemp : null;
        if (wT != null && sT != null) {
            rows.add([Util.str(Rez.Strings.SumTemps), Util.tempStr(wT) + " / " + Util.tempStr(sT), white]);
        } else if (wT != null) {
            rows.add([Util.str(Rez.Strings.SumWater), Util.tempStr(wT), white]);
        } else if (sT != null) {
            rows.add([Util.str(Rez.Strings.SumSauna), Util.tempStr(sT), white]);
        }
        if (nC > 0) {
            rows.add([Util.str(Rez.Strings.SumSettle), Util.fmtTime(m.settle), white]);
        }
        // heart rate one minute after leaving (after the sauna if there was one)
        var rd = (nS > 0) ? m.recHr[K_SAUNA] : m.recHr[K_COLD];
        if (rd == null && nS > 0 && nC > 0) {
            rd = m.recHr[K_COLD];
        }
        rows.add([Util.str(Rez.Strings.SumRecovery), (rd == null) ? ((left != null) ? "…" : "--") : rd.format("%d"), white]);
        // Body Battery before -> after the session
        if (m.bbStart != null || m.bbNow != null) {
            var bb = ((m.bbStart == null) ? "--" : m.bbStart.format("%d")) + " → " + ((m.bbNow == null) ? "--" : m.bbNow.format("%d"));
            rows.add([Util.str(Rez.Strings.LblBB), bb, white]);
        }
        // during the countdown a ring is drawn, so the rows keep clear of it
        drawRows(dc, rows, 0.24, 0.08, (left != null && left > 0) ? Util.ringInset(dc) : EDGE);

        // two lines at the bottom: what happened / what START and BACK do
        // the upper line sits exactly one text line above the lower one
        var X = Util.font(F_XT);
        var up = Y_HINT - (dc.getFontHeight(X) + 1.0) / h;
        if (m.rec.isOpen()) {
            Util.drawFit(dc, up, X, Util.str(Rez.Strings.SumSave), Util.iceColor(), EDGE);
            if (discardArmedMs != null) {
                Util.drawFit(dc, Y_HINT, X, Util.str(Rez.Strings.SumDiscardConfirm), Gfx.COLOR_RED, EDGE);
            } else {
                Util.drawFit(dc, Y_HINT, X, Util.str(Rez.Strings.SumDiscard), Gfx.COLOR_LT_GRAY, EDGE);
            }
        } else {
            Util.drawFit(dc, up, X, Lang.format(Util.str(Rez.Strings.SumSaved), [m.rec.savedCount.format("%d")]), Gfx.COLOR_LT_GRAY, EDGE);
            Util.drawFit(dc, Y_HINT, X, Util.str(Rez.Strings.SumDone), Util.iceColor(), EDGE);
        }
    }
}

class SummaryDelegate extends ButtonsDelegate {

    var view;
    var m;

    function initialize(aView, model) {
        ButtonsDelegate.initialize();
        view = aView;
        m = model;
    }

    function onSelect() {
        getApp().flow.finish(true);
        return true;
    }

    function onBack() {
        if (!m.rec.isOpen()) {
            // everything is already saved - nothing to discard
            getApp().flow.finish(true);
            return true;
        }
        var now = Sys.getTimer();
        if (view.discardArmedMs != null && (now - view.discardArmedMs) < 4000) {
            getApp().flow.finish(false);
        } else {
            view.discardArmedMs = now;
            Util.vibeShort();
            Ui.requestUpdate();
        }
        return true;
    }
}
