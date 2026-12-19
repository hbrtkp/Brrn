// Brrn - cold plunge, sauna and sessions for Garmin watches
// Copyright (c) 2026 Hubert Kapuściński. All rights reserved.
// Author: Hubert Kapuściński
//
using Toybox.Application as App;
using Toybox.Lang as Lang;

// Settings live in Application.Properties, so the same values can be edited
// on the watch (Settings menu) and - for the store version - in the phone app.
module Cfg {

    // Returns the setting as a Number. Booleans come back as 1 / 0.
    function get(key, def) {
        var v = null;
        try {
            v = App.Properties.getValue(key);
        } catch (e) {
            // unknown key or unreadable settings: the default is used
        }
        if (v == null) {
            return def;
        }
        if (v instanceof Lang.Boolean) {
            return v ? 1 : 0;
        }
        if (v instanceof Lang.String) {
            v = v.toNumber();
            if (v == null) {
                return def;
            }
            return v;
        }
        if (v instanceof Lang.Float || v instanceof Lang.Double || v instanceof Lang.Long) {
            return v.toNumber();
        }
        return v;
    }

    function put(key, value, isBool) {
        try {
            if (isBool) {
                App.Properties.setValue(key, value != 0);
            } else {
                App.Properties.setValue(key, value);
            }
        } catch (e) {
            // ignore: the setting simply keeps its old value
        }
    }
}
