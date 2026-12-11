// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.WatchUi as Ui;
using Toybox.Graphics as Gfx;

// Symbols a picker can show above its title
const ICON_NONE = 0;
const ICON_WATER = 1;   // water drop - water temperature
const ICON_HEAT = 2;    // rising heat - sauna (air) temperature

// One big number changed with UP / DOWN and confirmed with START.
// Used for water temperature, sauna temperature and the feeling rating.
class NumPickerView extends Ui.View {

    var title;
    var color;
    var value;
    var minV;
    var maxV;
    var step;
    var unit;       // text shown next to the number, e.g. "°C" (may be "")
    var labels;     // optional: one word per value, shown under the number
    var icon = ICON_NONE;   // small symbol above the title
    var textOnly = false;   // true: a list of words (labels) instead of a number
    var canSkip = true;     // BACK skips the question (second hint line)
    var wrap = false;       // numbers wrap around at the ends
    var zeroLabel = null;   // word shown instead of the number when the value is 0 ("Off")

    function initialize(aTitle, aColor, aValue, aMin, aMax, aStep, aUnit, aLabels) {
        View.initialize();
        title = aTitle;
        color = aColor;
        minV = aMin;
        maxV = aMax;
        step = aStep;
        unit = aUnit;
        labels = aLabels;
        value = aValue;
        if (value < minV) {
            value = minV;
        }
        if (value > maxV) {
            value = maxV;
        }
    }

    function change(dir) {
        var v = value + dir * step;
        if (textOnly || wrap) {
            // a list wraps around
            if (v > maxV) {
                v = minV;
            } else if (v < minV) {
                v = maxV;
            }
        }
        if (v >= minV && v <= maxV) {
            value = v;
            Ui.requestUpdate();
        }
    }

    // One or two hint lines at the bottom: "START: next" and "BACK: skip".
    function drawHints(dc) {
        var X = Util.font(F_XT);
        if (canSkip) {
            var up = Y_HINT - (dc.getFontHeight(X) + 1.0) / dc.getHeight();
            Util.drawFit(dc, up, X, Util.str(Rez.Strings.HintPicker), Gfx.COLOR_LT_GRAY, EDGE);
            Util.drawFit(dc, Y_HINT, X, Util.str(Rez.Strings.HintSkip), Gfx.COLOR_DK_GRAY, EDGE);
        } else {
            Util.drawFit(dc, Y_HINT, X, Util.str(Rez.Strings.HintPicker), Gfx.COLOR_LT_GRAY, EDGE);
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

        dc.setColor(color, Gfx.COLOR_TRANSPARENT);
        if (icon == ICON_WATER) {
            Util.drawDrop(dc, cx, (h * 0.105).toNumber(), w / 30);
        } else if (icon == ICON_HEAT) {
            Util.drawIcon(dc, K_SAUNA, cx, (h * 0.105).toNumber(), ICO_XS);
        }
        // every question screen has its title on the same line, icon or not
        Util.drawFit(dc, 0.20, Util.font(F_XT), title, color, EDGE);

        // up / down arrows
        var a = w / 26;
        var yUp = (h * 0.285).toNumber();
        var yDn = (h * 0.625).toNumber();
        dc.setColor(Gfx.COLOR_DK_GRAY, Gfx.COLOR_TRANSPARENT);
        if (textOnly) {
            // list: both arrows always shown, the chosen word in the middle
            dc.fillPolygon([[cx - a, yUp + a / 2], [cx + a, yUp + a / 2], [cx, yUp - a / 2]]);
            dc.fillPolygon([[cx - a, yDn - a / 2], [cx + a, yDn - a / 2], [cx, yDn + a / 2]]);
            dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.455).toNumber(), Util.font(F_MED), labels[value - minV], C);
            dc.setColor(Gfx.COLOR_LT_GRAY, Gfx.COLOR_TRANSPARENT);
            dc.drawText(cx, (h * 0.705).toNumber(), Util.font(F_XT), (value - minV + 1).format("%d") + " / " + labels.size().format("%d"), C);
            drawHints(dc);
            return;
        }
        if (wrap || value + step <= maxV) {
            dc.fillPolygon([[cx - a, yUp + a / 2], [cx + a, yUp + a / 2], [cx, yUp - a / 2]]);
        }
        if (wrap || value - step >= minV) {
            dc.fillPolygon([[cx - a, yDn - a / 2], [cx + a, yDn - a / 2], [cx, yDn + a / 2]]);
        }

        var num = value.format("%d");
        var font = Util.font(F_NUM_L);
        dc.setColor(Gfx.COLOR_WHITE, Gfx.COLOR_TRANSPARENT);
        if (value == 0 && zeroLabel != null) {
            dc.drawText(cx, (h * 0.455).toNumber(), Util.font(F_MED), zeroLabel, C);
            drawHints(dc);
            return;
        }
        dc.drawText(cx, (h * 0.455).toNumber(), font, num, C);
        if (unit != null && unit.length() > 0) {
            var nw = dc.getTextWidthInPixels(num, font);
            dc.setColor(Gfx.COLOR_LT_GRAY, Gfx.COLOR_TRANSPARENT);
            dc.drawText(cx + nw / 2 + 4, (h * 0.395).toNumber(), Util.font(F_SMALL), unit, Gfx.TEXT_JUSTIFY_LEFT | Gfx.TEXT_JUSTIFY_VCENTER);
        }

        if (labels != null) {
            var i = value - minV;
            if (i >= 0 && i < labels.size()) {
                dc.setColor(color, Gfx.COLOR_TRANSPARENT);
                dc.drawText(cx, (h * 0.705).toNumber(), Util.font(F_ROW), labels[i], C);
            }
        }

        drawHints(dc);
    }
}

class NumPickerDelegate extends ButtonsDelegate {

    var view;
    var onDone;     // Method called with the chosen value
    var onSkip;     // Method called on BACK (skip this question)

    function initialize(aView, aOnDone, aOnSkip) {
        ButtonsDelegate.initialize();
        view = aView;
        onDone = aOnDone;
        onSkip = aOnSkip;
    }

    // UP button (or swipe down) = bigger number; in a list: previous entry
    function onPreviousPage() {
        view.change(view.textOnly ? -1 : 1);
        return true;
    }

    // DOWN button (or swipe up) = smaller number; in a list: next entry
    function onNextPage() {
        view.change(view.textOnly ? 1 : -1);
        return true;
    }

    function onSelect() {
        onDone.invoke(view.value);
        return true;
    }

    function onBack() {
        if (onSkip != null) {
            onSkip.invoke();
        } else {
            Ui.popView(Ui.SLIDE_RIGHT);
        }
        return true;
    }
}
