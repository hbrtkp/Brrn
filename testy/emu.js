// Minimal Monkey C interpreter with a mocked Garmin watch.
// It runs the REAL source files of the app, so buttons, timers, heart rate,
// GPS, FIT recording and drawing can be exercised without the Garmin SDK.
const fs = require("fs"), path = require("path");
const plugin = require("/home/claude/mcparse/node_modules/@markw65/prettier-plugin-monkeyc");
const parser = (plugin.default || plugin).parsers.monkeyc;

class F { constructor(v) { this.v = v; } }                 // Monkey C Float
class Sym { constructor(n) { this.name = n; } }
const SYMS = new Map();
const sym = n => { if (!SYMS.has(n)) SYMS.set(n, new Sym(n)); return SYMS.get(n); };
class MClass { constructor(name, node, file) { this.name = name; this.node = node; this.file = file; this.fields = []; this.consts = new Map(); this.methods = new Map(); } }
class MObj { constructor(cls) { this.cls = cls; this.f = Object.create(null); this.native = null; } }
class MFn { constructor(node, file, owner) { this.node = node; this.file = file; this.owner = owner; this.name = node.id.name; } }
class MModule { constructor(name) { this.name = name; this.members = new Map(); } }
class Bound { constructor(self, name) { this.self = self; this.name = name; } }
// Optional coverage (BRRN_COV=<file>): which statements ran and which way every condition went.
const COV = process.env.BRRN_COV ? { st: {}, br: {} } : null;
if (COV) process.on("exit", () => fs.writeFileSync(process.env.BRRN_COV, JSON.stringify(COV)));
const covSt = (s, env) => { if (s.loc) COV.st[env.file.name + ":" + s.loc.start.line] = 1; };
const covBr = (n, env, v) => { if (n.loc) { const k = env.file.name + ":" + n.loc.start.line + ":" + n.loc.start.column + ":" + n.type; COV.br[k] = (COV.br[k] || 0) | (v ? 1 : 2); } return v; };
class AppError extends Error { constructor(msg, node, file) { super(msg + (node && node.loc ? `  [${file ? file.name : "?"}:${node.loc.start.line}]` : "")); this.fatal = true; } }
class McException extends Error { }                         // catchable by the app's try/catch

const MISSING = Symbol("missing module");
const isNum = v => typeof v === "number" || v instanceof F;
const num = v => v instanceof F ? v.v : v;

function createWorld(opts) {
  const W = Object.assign({
    width: 260, height: 260, lang: "pol", units: "metric", is24: true, amoled: false,
    clock: 100000, epoch: 1795284000, tz: 3600,
    hr: () => 70, gpsFixAfter: 8, hasVibe: true, beats: "auto", beatsApi: true, resp: () => 14, stress: () => 30, bb: () => 62,
    fonts: { 0: 20, 1: 26, 2: 29, 3: 34, 4: 37, 5: 36, 6: 58, 7: 76, 8: 92 },
  }, opts || {});
  Object.assign(W, {
    props: new Map(), storage: (opts && opts.storage) || new Map(), strings: {}, stack: [], timers: [], vibes: [], saved: [], discarded: [], sent: [], phoneCb: null,
    warnings: [], session: null, gps: { on: false, cb: null, onSince: 0, onSeconds: 0, enables: 0 }, beatCb: null, beatAcc: 0, beatN: 0, sensors: [], exited: false, updates: 0, lastSaveClock: null,
    widths: (opts && opts.widths) || null,
  });
  return W;
}

function build(srcDir, resDir, W) {
  const G = new Map();
  const files = [];
  const warn = m => W.warnings.push(m);

  // ---------- resources ----------
  const readStrings = f => { const o = {}; const t = fs.readFileSync(f, "utf8"); const re = /<string id="(\w+)">([\s\S]*?)<\/string>/g; let m; while ((m = re.exec(t))) o[m[1]] = m[2].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&apos;/g, "'").replace(/&quot;/g, '"'); return o; };
  const base = readStrings(path.join(resDir, "resources/strings/strings.xml"));
  const langFile = path.join(resDir, `resources-${W.lang}/strings/strings.xml`);
  W.strings = Object.assign({}, base, fs.existsSync(langFile) ? readStrings(langFile) : {});
  // resources of one watch model (W.device = product id): resources-<id>/strings/*.xml override the rest, as in a real build
  { const readJson = dir => { const o = {}; if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).sort()) if (f.endsWith(".xml")) for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/<jsonData id="(\w+)">([\s\S]*?)<\/jsonData>/g)) o[m[1]] = JSON.parse(m[2]); return o; };
    W.json = Object.assign({}, readJson(path.join(resDir, "resources/data")), W.device ? readJson(path.join(resDir, `resources-${W.device}/data`)) : {}); }
  if (W.device) { const dd = path.join(resDir, `resources-${W.device}/strings`); if (fs.existsSync(dd)) for (const f of fs.readdirSync(dd).sort()) if (f.endsWith(".xml")) Object.assign(W.strings, readStrings(path.join(dd, f))); }
  { const t = fs.readFileSync(path.join(resDir, "resources/settings/properties.xml"), "utf8"); const re = /<property id="(\w+)" type="(\w+)">(.*?)<\/property>/g; let m;
    while ((m = re.exec(t))) W.props.set(m[1], m[2] === "boolean" ? m[3] === "true" : m[2] === "number" ? parseInt(m[3]) : m[3]); }
  W.fitDefs = new Set([...fs.readFileSync(path.join(resDir, "resources/fit/fitcontributions.xml"), "utf8").matchAll(/<fitField id="(\d+)"/g)].map(m => +m[1]));

  // ---------- native helpers ----------
  const nat = (name, arity, fn) => { const f = function (...a) { const [lo, hi] = Array.isArray(arity) ? arity : [arity, arity]; if (a.length < lo || a.length > hi) throw new AppError(`${name}: expected ${lo === hi ? lo : lo + "-" + hi} argument(s), got ${a.length}`); return fn.apply(this, a); }; f.__native = name; return f; };
  const needNum = (v, what) => { if (!isNum(v) || Number.isNaN(num(v))) throw new AppError(`${what}: expected a number, got ${show(v)}`); return num(v); };
  const needInt = (v, what) => { const n = needNum(v, what); return Math.trunc(n); };
  const needStr = (v, what) => { if (typeof v !== "string") throw new AppError(`${what}: expected a String, got ${show(v)}`); return v; };
  const show = v => v === null ? "null" : v === undefined ? "undefined" : v instanceof F ? v.v + "f" : v instanceof Sym ? ":" + v.name : v instanceof MObj ? `<${v.cls.name}>` : typeof v === "string" ? JSON.stringify(v) : String(v);
  const opt = (o, k) => (o instanceof Map && o.has(sym(k))) ? o.get(sym(k)) : null;

  // ---------- Toybox: Graphics ----------
  const Gfx = { COLOR_BLACK: 0x000000, COLOR_WHITE: 0xFFFFFF, COLOR_LT_GRAY: 0xAAAAAA, COLOR_DK_GRAY: 0x555555, COLOR_RED: 0xFF0000, COLOR_GREEN: 0x00FF00, COLOR_TRANSPARENT: -1,
    FONT_XTINY: 0, FONT_TINY: 1, FONT_SMALL: 2, FONT_MEDIUM: 3, FONT_LARGE: 4, FONT_NUMBER_MILD: 5, FONT_NUMBER_MEDIUM: 6, FONT_NUMBER_HOT: 7, FONT_NUMBER_THAI_HOT: 8,
    TEXT_JUSTIFY_RIGHT: 0, TEXT_JUSTIFY_CENTER: 1, TEXT_JUSTIFY_LEFT: 2, TEXT_JUSTIFY_VCENTER: 4, ARC_COUNTER_CLOCKWISE: 0, ARC_CLOCKWISE: 1 };
  class FontRes { constructor(id, file) { this.id = id; const t = fs.readFileSync(file, "utf8"); this.px = +/size=-?(\d+)/.exec(t)[1]; this.bold = /bold=1/.test(t); this.face = /face="([^"]+)"/.exec(t)[1]; this.line = +/lineHeight=(\d+)/.exec(t)[1]; this.base = +/base=(\d+)/.exec(t)[1]; this.chars = new Map();
      for (const m of t.matchAll(/char id=(\d+)\s+x=(\d+)\s+y=(\d+)\s+width=(\d+)\s+height=(\d+)\s+xoffset=(-?\d+)\s+yoffset=(-?\d+)\s+xadvance=(\d+)/g)) this.chars.set(+m[1], { ax: +m[2], ay: +m[3], w: +m[4], h: +m[5], xo: +m[6], yo: +m[7], adv: +m[8] });
      const png = file.replace(/\.fnt$/, ".png"); if (!fs.existsSync(png)) throw new AppError("font image missing: " + png); this.png = png; this.icon = /face="BrrnIcons"/.test(t); }
    glyph(ch) { const g = this.chars.get(ch.codePointAt(0)); if (!g) throw new AppError(`font ${this.id} has no glyph for "${ch}" (U+${ch.codePointAt(0).toString(16)})`); return g; }
    width(str) { let w = 0; for (const ch of str) w += this.glyph(ch).adv; return w; }
    layout(str) { let x = 0; const out = []; for (const ch of str) { const g = this.glyph(ch); out.push([ch, x, g.xo, g.yo, g.w, g.h, g.ax, g.ay]); x += g.adv; } return out; } }
  const fontCache = new Map();
  const fontDir = () => { const d = path.join(resDir, `resources-round-${W.width}x${W.height}/fonts`); return fs.existsSync(d) ? d : path.join(resDir, "resources/fonts"); };
  const fontIds = () => { const x = path.join(fontDir(), "fonts.xml"); const m = new Map(); if (fs.existsSync(x)) for (const r of fs.readFileSync(x, "utf8").matchAll(/<font id="(\w+)" filename="([^"]+)"/g)) m.set(r[1], r[2]); return m; };
  const loadFont = id => { if (!fontCache.has(id)) { const f = fontIds().get(id); if (!f) throw new AppError("Rez.Fonts." + id + " is not defined for this screen size"); const fr = new FontRes(id, path.join(fontDir(), f)); const t = fs.readFileSync(path.join(fontDir(), f), "utf8"); fr.bytes = (+/scaleW=(\d+)/.exec(t)[1]) * (+/scaleH=(\d+)/.exec(t)[1]); W.fontBytes = (W.fontBytes || 0) + fr.bytes; W.fontsLoaded = (W.fontsLoaded || []).concat([id]); fontCache.set(id, fr); } return fontCache.get(id); };
  const fontH = font => font instanceof FontRes ? font.line : (W.fonts[needInt(font, "font")] !== undefined ? W.fonts[font] : (() => { throw new AppError("unknown font " + font); })());
  const textWidth = (s, font) => { if (font instanceof FontRes) return font.width(s); const h = W.fonts[font]; if (h === undefined) throw new AppError("unknown font " + font);
    if (W.widths && W.widths[font]) { let w = 0; for (const ch of s) w += W.widths[font][ch] !== undefined ? W.widths[font][ch] : W.widths[font]["?"]; return Math.round(w * h / W.widths.base[font]); }
    return Math.round(s.length * h * 0.5); };
  class Dc {
    constructor() { this.ops = []; this.color = 0xFFFFFF; this.pen = 1; this.cleared = false; }
    getWidth() { return W.width; } getHeight() { return W.height; }
  }
  const dcm = (name, arity, fn) => { Dc.prototype[name] = nat("Dc." + name, arity, fn); };
  dcm("setColor", 2, function (fg, bg) { this.color = needInt(fg, "setColor"); needInt(bg, "setColor"); });
  dcm("clear", 0, function () { this.cleared = true; this.ops = [{ op: "clear" }]; });
  dcm("setAntiAlias", 1, function () { });
  dcm("setPenWidth", 1, function (w) { const v = needNum(w, "setPenWidth"); if (v < 1) throw new AppError("setPenWidth < 1"); this.pen = v; });
  dcm("drawText", 5, function (x, y, font, text, just) { needStr(text, "drawText text"); const o = { op: "text", x: needNum(x, "drawText x"), y: needNum(y, "drawText y"), font: font instanceof FontRes ? font.id : needInt(font, "font"), h: fontH(font), text, just: needInt(just, "justify"), w: textWidth(text, font), color: this.color };
    if (font instanceof FontRes) { o.fr = { px: font.px, bold: font.bold, face: font.face, line: font.line, glyphs: font.layout(text) }; if (font.icon) o.fr.atlas = font.png; } this.ops.push(o); });
  dcm("getTextWidthInPixels", 2, function (text, font) { return textWidth(needStr(text, "getTextWidthInPixels"), font instanceof FontRes ? font : needInt(font, "font")); });
  dcm("getFontHeight", 1, function (font) { return fontH(font); });
  dcm("drawLine", 4, function (a, b, c, d) { this.ops.push({ op: "line", p: [a, b, c, d].map(v => needNum(v, "drawLine")), pen: this.pen, color: this.color }); });
  dcm("drawCircle", 3, function (x, y, r) { this.ops.push({ op: "circle", x: needNum(x, "drawCircle"), y: needNum(y, "drawCircle"), r: needNum(r, "drawCircle"), pen: this.pen, color: this.color }); });
  dcm("fillCircle", 3, function (x, y, r) { this.ops.push({ op: "disc", x: needNum(x, "fillCircle"), y: needNum(y, "fillCircle"), r: needNum(r, "fillCircle"), color: this.color }); });
  dcm("drawArc", 6, function (x, y, r, dir, s, e) { const S = needNum(s, "arc start"), E = needNum(e, "arc end"); if (S < 0 || S > 360 || E < 0 || E > 360) throw new AppError(`drawArc angles out of range: ${S}, ${E}`); this.ops.push({ op: "arc", x: needNum(x, "arc"), y: needNum(y, "arc"), r: needNum(r, "arc"), dir: needInt(dir, "arc dir"), s: S, e: E, pen: this.pen, color: this.color }); });
  dcm("fillPolygon", 1, function (pts) { if (!Array.isArray(pts) || pts.length < 3) throw new AppError("fillPolygon needs >= 3 points"); this.ops.push({ op: "poly", pts: pts.map(p => { if (!Array.isArray(p) || p.length !== 2) throw new AppError("fillPolygon point must be [x, y]"); return [needNum(p[0], "poly"), needNum(p[1], "poly")]; }), color: this.color }); });
  dcm("fillRectangle", 4, function (x, y, w, h) { this.ops.push({ op: "rect", x: needNum(x, "rect"), y: needNum(y, "rect"), w: needNum(w, "rect"), h: needNum(h, "rect"), r: 0, color: this.color }); });
  dcm("fillRoundedRectangle", 5, function (x, y, w, h, r) { this.ops.push({ op: "rect", x: needNum(x, "rrect"), y: needNum(y, "rrect"), w: needNum(w, "rrect"), h: needNum(h, "rrect"), r: needNum(r, "rrect"), color: this.color }); });

  // ---------- Toybox: WatchUi ----------
  class View { initialize() { } }
  class InputDelegate { initialize() { } }
  class BehaviorDelegate extends InputDelegate { }
  class Menu2InputDelegate { initialize() { } }
  class Menu2 { constructor(o) { if (arguments.length !== 1) throw new AppError("Menu2: expected 1 argument"); this.title = opt(o, "title"); this.items = []; this.focus = 0; }
    addItem(it) { if (!(it instanceof MenuItem)) throw new AppError("Menu2.addItem: not a MenuItem"); this.items.push(it); }
    setFocus(i) { const n = needInt(i, "setFocus"); if (n < 0 || n >= this.items.length) throw new AppError("Menu2.setFocus: index out of range"); this.focus = n; } }
  class MenuItem { constructor(label, sub, id, o) { if (arguments.length !== 4) throw new AppError("MenuItem: expected 4 arguments"); needStr(label, "MenuItem label"); if (sub !== null) needStr(sub, "MenuItem subLabel"); this.label = label; this.sub = sub; this.id = id; }
    getId() { return this.id; } getLabel() { return this.label; } getSubLabel() { return this.sub; } setSubLabel(s) { if (s !== null) needStr(s, "setSubLabel"); this.sub = s; } setLabel(s) { this.label = needStr(s, "setLabel"); } }
  const isView = v => v instanceof Menu2 || (v instanceof MObj && v.native instanceof View);
  const checkPair = (v, d, what) => {
    if (!isView(v)) throw new AppError(`${what}: first argument is not a View (${show(v)})`);
    if (v instanceof Menu2) { if (!(d instanceof MObj && d.native instanceof Menu2InputDelegate)) throw new AppError(`${what}: Menu2 needs a Menu2InputDelegate`); }
    else if (d !== null && !(d instanceof MObj && d.native instanceof InputDelegate)) throw new AppError(`${what}: View needs an InputDelegate`);
  };
  const callIf = (o, name, args) => (o instanceof MObj && findMethod(o.cls, name)) ? invoke(findMethod(o.cls, name), o, args || []) : undefined;
  const Ui = { View, InputDelegate, BehaviorDelegate, Menu2InputDelegate, Menu2, MenuItem, KEY_ESC: 5, KEY_ENTER: 4, KEY_UP: 13, KEY_DOWN: 8, KEY_MENU: 7, KEY_START: 18, KEY_LAP: 19, KEY_CLOCK: 22, KEY_LIGHT: 1, KEY_POWER: 0, SWIPE_UP: 0, SWIPE_RIGHT: 1, SWIPE_DOWN: 2, SWIPE_LEFT: 3, SLIDE_LEFT: 1, SLIDE_RIGHT: 2, SLIDE_IMMEDIATE: 0, SLIDE_UP: 3, SLIDE_DOWN: 4,
    loadResource: nat("loadResource", 1, r => { if (r && r.rezFont !== undefined) return loadFont(r.rezFont); if (r && r.rezJson !== undefined) { const v = W.json[r.rezJson]; return (typeof v === "number" && Number.isInteger(v)) || typeof v === "string" || typeof v === "boolean" || v === null ? v : (typeof v === "number" ? new F(v) : v); } if (!r || r.rez === undefined) throw new AppError("loadResource: not a resource id"); return W.strings[r.rez]; }),
    requestUpdate: nat("requestUpdate", 0, () => { W.updates++; }),
    pushView: nat("pushView", 3, (v, d, t) => { checkPair(v, d, "pushView"); needInt(t, "transition"); const top = W.stack[W.stack.length - 1]; if (top) callIf(top.view, "onHide"); W.stack.push({ view: v, delegate: d }); callIf(v, "onShow"); }),
    popView: nat("popView", 1, t => { needInt(t, "transition"); const top = W.stack.pop(); if (!top) throw new AppError("popView on empty stack"); callIf(top.view, "onHide"); const n = W.stack[W.stack.length - 1]; if (n) callIf(n.view, "onShow"); else W.exited = true; }),
    switchToView: nat("switchToView", 3, (v, d, t) => { checkPair(v, d, "switchToView"); needInt(t, "transition"); const top = W.stack.pop(); if (!top) throw new AppError("switchToView on empty stack"); callIf(top.view, "onHide"); W.stack.push({ view: v, delegate: d }); callIf(v, "onShow"); }),
  };

  // ---------- Toybox: System, Math, Lang, Time ----------
  const Sys = { UNIT_METRIC: 0, UNIT_STATUTE: 1,
    getTimer: nat("getTimer", 0, () => W.clock + (W.timerSkew || 0)),
    getDeviceSettings: nat("getDeviceSettings", 0, () => { const d = { temperatureUnits: W.units === "metric" ? 0 : 1, is24Hour: W.is24, screenWidth: W.width, screenHeight: W.height, phoneConnected: W.phone !== false }; if (W.amoled !== undefined) d.requiresBurnInProtection = W.amoled; return d; }),
    getClockTime: nat("getClockTime", 0, () => { const s = Math.floor(W.epoch) + W.tz; return { hour: Math.floor(s / 3600) % 24, min: Math.floor(s / 60) % 60, sec: s % 60, timeZoneOffset: W.tz }; }),
    println: nat("println", 1, () => { }) };
  const M = { round: nat("Math.round", 1, v => new F(Math.round(needNum(v, "round")))), cos: nat("Math.cos", 1, v => new F(Math.cos(needNum(v, "cos")))), sin: nat("Math.sin", 1, v => new F(Math.sin(needNum(v, "sin")))),
    sqrt: nat("Math.sqrt", 1, v => { const n = needNum(v, "sqrt"); if (n < 0) throw new AppError("Math.sqrt of a negative number"); return new F(Math.sqrt(n)); }), toRadians: nat("Math.toRadians", 1, v => new F(needNum(v, "toRadians") * Math.PI / 180)), PI: new F(Math.PI) };
  const Lang = { Boolean: { __type: "Boolean" }, String: { __type: "String" }, Float: { __type: "Float" }, Double: { __type: "Double" }, Long: { __type: "Long" }, Number: { __type: "Number" }, Dictionary: { __type: "Dictionary" }, Array: { __type: "Array" },
    format: nat("Lang.format", 2, (f, a) => needStr(f, "format").replace(/\$(\d+)\$/g, (_, i) => { const v = a[i - 1]; if (v === undefined) throw new AppError("Lang.format: missing parameter $" + i + "$"); return toStr(v); })) };
  const Time = { FORMAT_SHORT: 0, FORMAT_MEDIUM: 1, now: nat("Time.now", 0, () => { const t = Math.floor(W.epoch); return { value: nat("Moment.value", 0, () => t) }; }),   /* whole seconds, as on the watch */
    Gregorian: { info: nat("Gregorian.info", 2, (m, f) => { const d = new Date((num(m.value()) + W.tz) * 1000); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), min: d.getUTCMinutes(), sec: d.getUTCSeconds() }; }) } };

  // ---------- Toybox: Attention, Timer, Sensor, Position, Activity ----------
  class VibeProfile { constructor(d, l) { if (arguments.length !== 2) throw new AppError("VibeProfile: expected 2 arguments"); this.duty = needInt(d, "duty"); this.len = needInt(l, "length"); if (this.duty < 0 || this.duty > 100) throw new AppError("VibeProfile duty must be 0-100"); } }
  const Att = { VibeProfile };
  Att.backlight = nat("backlight", 1, v => { if (W.failBacklight && v === true) throw new McException("BacklightOnTooLongException (test)"); if (typeof v !== "boolean" && !isNum(v)) throw new AppError("backlight: Boolean or Float expected"); W.light = (W.light || []); W.light.push({ t: W.clock, on: v === true || (isNum(v) && num(v) > 0) }); W.lightOn = W.light[W.light.length - 1].on; });
  if (W.hasVibe) Att.vibrate = nat("vibrate", 1, p => { if (!Array.isArray(p) || !p.length || p.length > 8 || !p.every(x => x instanceof VibeProfile)) throw new AppError("vibrate: needs 1-8 VibeProfile objects"); const strong = p.filter(x => x.duty === 100).length; W.vibes.push({ t: W.clock, kind: strong >= 3 ? "alarm" : p.length === 3 ? "double" : p[0].len >= 800 ? "long" : "short" }); });
  class TimerC { constructor() { if (W.timers.filter(t => t.alive).length >= 3) throw new AppError("more than 3 timers"); this.alive = true; this.running = false; W.timers.push(this); }
    start(cb, ms, rep) { if (arguments.length !== 3) throw new AppError("Timer.start: expected 3 arguments"); if (!(cb instanceof Bound)) throw new AppError("Timer.start: callback is not a Method"); this.cb = cb; this.ms = needInt(ms, "ms"); this.rep = rep; this.next = W.clock + this.ms; this.running = true; }
    stop() { this.running = false; this.alive = false; } }
  const Sensor = { SENSOR_HEARTRATE: 1, setEnabledSensors: nat("setEnabledSensors", 1, a => { if (!Array.isArray(a)) throw new AppError("setEnabledSensors: array expected"); W.sensors = a.slice(); return a; }),
    getInfo: nat("Sensor.getInfo", 0, () => { const o = { heartRate: W.sensors.includes(1) ? W.hr(W) : null }; if (W.sensorTemp !== undefined) o.temperature = W.sensorTemp === null ? null : new F(W.sensorTemp); return o; }) };
  if (W.beatsApi) {
    Sensor.registerSensorDataListener = nat("registerSensorDataListener", 2, (cb, o) => { if (!(cb instanceof Bound)) throw new AppError("registerSensorDataListener: listener is not a Method"); if (!(o instanceof Map)) throw new AppError("registerSensorDataListener: options dictionary expected");
      if (W.beatCb) throw new McException("a sensor data request is already active"); const hb = opt(o, "heartBeatIntervals"); if (!(hb instanceof Map) || opt(hb, "enabled") !== true) throw new AppError("registerSensorDataListener: :heartBeatIntervals => {:enabled => true} expected"); W.beatCb = cb; });
    Sensor.unregisterSensorDataListener = nat("unregisterSensorDataListener", 0, () => { W.beatCb = null; });
  }
  const SensorHistory = { ORDER_NEWEST_FIRST: 0, ORDER_OLDEST_FIRST: 1 };
  const histIter = (name, fn) => nat(name, 1, o => { if (!(o instanceof Map)) throw new AppError(name + ": options dictionary expected"); let used = false, list = null, at = 0; const item = x => ({ data: x === null ? null : new F(x), when: null });
    // fn returns the newest value, or an array of samples, newest first (null = a sample without a value)
    return { next: nat("iterator.next", 0, () => { if (list) return at < list.length ? item(list[at++]) : null; if (used) return null; used = true; const v = fn(W); if (Array.isArray(v)) { list = v; at = 0; return at < list.length ? item(list[at++]) : null; } return v === null || v === undefined ? null : { data: new F(v), when: null }; }) }; });
  if (typeof W.bb === "function") SensorHistory.getBodyBatteryHistory = histIter("getBodyBatteryHistory", W.bb);
  if (typeof W.histStress === "function") SensorHistory.getStressHistory = histIter("getStressHistory", W.histStress);
  const ActivityMonitor = { getInfo: nat("ActivityMonitor.getInfo", 0, () => { const o = { steps: 4321 }; if (typeof W.resp === "function") o.respirationRate = W.resp(W); if (typeof W.stress === "function") o.stressScore = W.stress(W); return o; }) };
  if (W.histTemp !== undefined) SensorHistory.getTemperatureHistory = nat("getTemperatureHistory", 1, o => { if (!(o instanceof Map)) throw new AppError("getTemperatureHistory: options dictionary expected"); let used = false; return { next: nat("iterator.next", 0, () => { if (used || W.histTemp === null) return null; used = true; return { data: new F(W.histTemp), when: null }; }) }; });
  const Position = { LOCATION_ONE_SHOT: 0, LOCATION_CONTINUOUS: 1, LOCATION_DISABLE: 2, QUALITY_NOT_AVAILABLE: 0, QUALITY_LAST_KNOWN: 1, QUALITY_POOR: 2, QUALITY_USABLE: 3, QUALITY_GOOD: 4,
    enableLocationEvents: nat("enableLocationEvents", 2, (type, cb) => { if (!(cb instanceof Bound)) throw new AppError("enableLocationEvents: listener is not a Method");
      if (type === 2) { if (W.gps.on) W.gps.on = false; } else { if (!W.gps.on) { W.gps.on = true; W.gps.onSince = W.clock; W.gps.enables++; } W.gps.cb = cb; } }) };
  const Activity = { SPORT_GENERIC: 0, SUB_SPORT_GENERIC: 0, SPORT_TRAINING: 10, getActivityInfo: nat("getActivityInfo", 0, () => ({ currentHeartRate: W.hr(W) })) };

  // ---------- Toybox: ActivityRecording + FitContributor ----------
  const Fit = { DATA_TYPE_SINT8: 1, DATA_TYPE_UINT8: 2, DATA_TYPE_SINT16: 3, DATA_TYPE_UINT16: 4, DATA_TYPE_FLOAT: 8, DATA_TYPE_STRING: 7, MESG_TYPE_SESSION: 18, MESG_TYPE_LAP: 19, MESG_TYPE_RECORD: 20 };
  const RANGE = { 1: [-128, 127], 2: [0, 255], 3: [-32768, 32767], 4: [0, 65535] };
  class Field { constructor(name, id, type, count) { this.name = name; this.id = id; this.type = type; this.count = count; this.value = undefined; }
    setData(v) { if (arguments.length !== 1) throw new AppError("Field.setData: expected 1 argument");
      if (this.type === 7) { needStr(v, `field ${this.name}`); if (Buffer.byteLength(v, "utf8") >= this.count) throw new AppError(`FIT string field ${this.name}: "${v}" does not fit in ${this.count} bytes`); }
      else if (RANGE[this.type]) { if (typeof v !== "number" || !Number.isInteger(v)) throw new AppError(`FIT field ${this.name}: integer expected, got ${show(v)}`); const [lo, hi] = RANGE[this.type]; if (v < lo || v > hi) throw new AppError(`FIT field ${this.name}: ${v} out of range ${lo}..${hi}`); }
      else needNum(v, `field ${this.name}`);
      if (this.session && !this.session.recording) { this.lostBeforeStart = true; W.lostWrites = (W.lostWrites || 0) + 1; return; }
      this.value = v; } }
  class Session { constructor(o) { this.name = opt(o, "name"); this.sport = opt(o, "sport"); this.subSport = opt(o, "subSport"); this.recording = false; this.everStarted = false; this.fields = []; this.timerMs = 0; this.since = 0; this.laps = 0; this.hr = []; this.rec = {}; this.hrvSamples = 0; this.gpsPoints = 0; this.created = W.clock; this.closed = false; }
    chk() { if (this.closed) throw new AppError("Session used after save()/discard()"); }
    start() { this.chk(); if (W.failStart) return false; if (this.recording) { warn("Session.start() while already recording"); return false; } if (W.lastSaveClock !== null && W.clock - W.lastSaveClock < 3000) warn(`Session.start() only ${W.clock - W.lastSaveClock} ms after the previous save()`); this.recording = true; this.everStarted = true; this.since = W.clock; return true; }
    stop() { this.chk(); if (!this.recording) { warn("Session.stop() while not recording"); return false; } this.timerMs += W.clock - this.since; this.recording = false; return true; }
    addLap() { this.chk(); if (!this.recording) throw new AppError("Session.addLap() while not recording"); const t = this.timerMs + (W.clock - this.since); this.lapList = this.lapList || []; const pf = this.fields.find(f => f.name === "phase"); this.lapList.push({ sec: Math.round((t - (this.lapStart || 0)) / 1000), phase: pf ? pf.value : undefined, stype: (this.fields.find(f => f.name === "sauna_type_lap") || {}).value }); this.lapStart = t; this.laps++; return true; }
    isRecording() { this.chk(); return this.recording; }
    createField(name, id, type, o) { this.chk(); if (W.failField && (W.failField === true || W.failField === name)) throw new McException("createField failed (test): " + name); if (arguments.length !== 4) throw new AppError("createField: expected 4 arguments"); if (this.everStarted) warn("createField() after the session was started"); needStr(name, "field name"); const fid = needInt(id, "field id");
      if (this.fields.some(f => f.id === fid)) throw new AppError("duplicate FIT field id " + fid); if (!W.fitDefs.has(fid)) warn(`FIT field id ${fid} (${name}) has no entry in fitcontributions.xml`);
      if (opt(o, "mesgType") === null) throw new AppError("createField: :mesgType missing"); if (type === 7 && opt(o, "count") === null) throw new AppError("createField: string field needs :count");
      const f = new Field(name, fid, type, opt(o, "count")); f.session = this; f.mesg = opt(o, "mesgType"); f.bytes = type === 7 ? f.count : ({ 1: 1, 2: 1, 3: 2, 4: 2, 8: 4 })[type] || 4; this.fields.push(f); if (this.fields.filter(x => x.mesg === f.mesg).length > 16) throw new AppError("more than 16 FIT fields of one message type");
      const total = this.fields.filter(x => x.mesg === f.mesg).reduce((a, x) => a + x.bytes, 0); if (total > 32) throw new AppError(`FIT developer fields of one message exceed 32 bytes (${total}) - "New Field out of memory for FIT data"`); return f; }
    close(kind) { this.chk(); if (this.recording) throw new AppError(`Session.${kind}() while still recording`); this.closed = true; W.session = null;
      const hs = this.hr.filter(v => v != null); const pfe = this.fields.find(f => f.name === "phase"); const lapList = (this.lapList || []).concat([{ sec: Math.round((this.timerMs - (this.lapStart || 0)) / 1000), phase: pfe ? pfe.value : undefined, stype: (this.fields.find(f => f.name === "sauna_type_lap") || {}).value }]); const rec = { name: this.name, sport: this.sport, timerSec: Math.round(this.timerMs / 1000), laps: lapList.length, lapList, addLapCalls: this.laps, fields: Object.fromEntries(this.fields.filter(f => f.value !== undefined).map(f => [f.name, f.value])), hrMin: hs.length ? Math.min(...hs) : null, hrMax: hs.length ? Math.max(...hs) : null, hrvSamples: this.hrvSamples, recSamples: this.rec, gpsPoints: this.gpsPoints, at: W.clock };
      if (kind === "save") { W.saved.push(rec); W.lastSaveClock = W.clock; } else W.discarded.push(rec); return true; }
    save() { if (W.failSave) throw new McException("save failed (test)"); if (W.saveReturnsFalse) return false; /* refused: the recording stays open */ return this.close("save"); } discard() { return this.close("discard"); } }
  const Rec = { Session, createSession: nat("createSession", 1, o => { if (!(o instanceof Map)) throw new AppError("createSession: options dictionary expected");
    const name = opt(o, "name"); if (typeof name !== "string" || !name.length) throw new AppError("createSession: :name is required"); if (name.length > 15) warn(`activity name "${name}" is longer than 15 characters`);
    if (W.failCreate) throw new McException("createSession failed (test)"); if (W.session) { warn("createSession() while another session is still open - the old one is returned"); return W.session; } W.session = new Session(o); return W.session; }) };

  // ---------- Toybox: Application ----------
  // ---------- Toybox: Communications (messages to and from a phone app) ----------
  // W.phone === false: no phone connected. W.sent: every message handed to transmit(). The phone app is
  // played by the test (api.phone(data) delivers a message to the watch app).
  const PERMS = (() => { try { return new Set([...fs.readFileSync(path.join(resDir, "manifest.xml"), "utf8").matchAll(/uses-permission id="(\w+)"/g)].map(m => m[1])); } catch (e) { return null; } })();
  class ConnectionListener { initialize() { } }
  const Comm = { ConnectionListener,
    transmit: nat("Communications.transmit", 3, (content, options, listener) => { if (PERMS && !PERMS.has("Communications")) throw new AppError("Communications.transmit without the Communications permission in manifest.xml");
      if (!(listener instanceof MObj && listener.native instanceof ConnectionListener)) throw new AppError("Communications.transmit: the listener must be a ConnectionListener");
      if (!(content instanceof Map || Array.isArray(content) || ["string", "number", "boolean"].includes(typeof content) || content === null)) throw new AppError("Communications.transmit: content cannot be sent");
      if (W.failTransmit) throw new McException("transmit failed (test)"); W.sent.push(clone(content));
      // W.transmitResult: "error" = the phone could not be reached after all, "none" = no result yet (it arrives later on a real watch)
      if (W.transmitResult !== "none") callIf(listener, (W.phone === false || W.transmitResult === "error") ? "onError" : "onComplete", []); }),
    registerForPhoneAppMessages: nat("Communications.registerForPhoneAppMessages", 1, cb => { if (PERMS && !PERMS.has("Communications")) throw new AppError("registerForPhoneAppMessages without the Communications permission"); if (!(cb instanceof Bound)) throw new AppError("registerForPhoneAppMessages: callback is not a Method"); if (W.failRegister) throw new McException("registerForPhoneAppMessages failed (test)"); W.phoneCb = cb; }) };
  class AppBase { initialize() { } }
  const App = { AppBase, getApp: nat("getApp", 0, () => W.app),
    Properties: { getValue: nat("Properties.getValue", 1, k => { if (!W.props.has(k)) throw new McException("InvalidKeyException: " + k); return W.props.get(k); }),
      setValue: nat("Properties.setValue", 2, (k, v) => { if (!W.props.has(k)) throw new McException("InvalidKeyException: " + k); const old = W.props.get(k); if (typeof old !== typeof v) throw new AppError(`Properties.setValue(${k}): type ${typeof v} does not match the declared ${typeof old}`); W.props.set(k, v); }) },
    Storage: { getValue: nat("Storage.getValue", 1, k => W.storage.has(k) ? clone(W.storage.get(k)) : null),
      setValue: nat("Storage.setValue", 2, (k, v) => { checkStorable(v, k); W.storage.set(k, clone(v)); }) } };
  const clone = v => v instanceof Map ? new Map([...v].map(([k, x]) => [k, clone(x)])) : Array.isArray(v) ? v.map(clone) : v;
  const checkStorable = (v, where) => { if (v === null) throw new AppError(`Storage: null value inside "${where}"`); if (v instanceof Map) { for (const [k, x] of v) { if (typeof k !== "string" && typeof k !== "number") throw new AppError("Storage: bad dictionary key"); checkStorable(x, where + "." + k); } } else if (Array.isArray(v)) v.forEach(x => checkStorable(x, where)); else if (!(isNum(v) || typeof v === "string" || typeof v === "boolean")) throw new AppError(`Storage: unsupported value ${show(v)} in ${where}`); };

  const TB = { WatchUi: Ui, Graphics: Gfx, System: Sys, Math: M, Lang, Time, Attention: Att, Timer: { Timer: TimerC }, Sensor, Position, Activity, ActivityRecording: Rec, FitContributor: Fit, Application: App, Communications: Comm, SensorHistory, ActivityMonitor,
    ...(W.comp === null ? {} : { Complications: (() => { class Id { constructor(t) { if (arguments.length !== 1) throw new AppError("Complications.Id: expected 1 argument"); this.t = needInt(t, "complication type"); } }
      return { Id, COMPLICATION_TYPE_HEART_RATE: 18, COMPLICATION_TYPE_RECOVERY_TIME: 21, COMPLICATION_TYPE_STRESS: 22, COMPLICATION_TYPE_BODY_BATTERY: 23, COMPLICATION_TYPE_RESPIRATION_RATE: 36,
        getComplication: nat("getComplication", 1, id => { if (!(id instanceof Id)) throw new AppError("getComplication: a Complications.Id is required, not a number"); const src = W.comp || {}; if (!(id.t in src)) throw new McException("ComplicationNotFoundException"); const v = typeof src[id.t] === "function" ? src[id.t](W) : src[id.t]; return { value: v, unit: null, getType: () => id.t }; }) }; })() }),
    ...(W.weather === null ? {} : { Weather: { getCurrentConditions: nat("getCurrentConditions", 0, () => { const c = W.weather === undefined ? { temperature: -3, feelsLikeTemperature: -8.4, windSpeed: 4.2, relativeHumidity: 81 } : W.weather; if (c === false) return null; return { temperature: c.temperature, feelsLikeTemperature: c.feelsLikeTemperature === undefined || c.feelsLikeTemperature === null ? null : new F(c.feelsLikeTemperature), windSpeed: c.windSpeed === undefined || c.windSpeed === null ? null : new F(c.windSpeed), relativeHumidity: c.relativeHumidity === undefined ? null : c.relativeHumidity }; }) } }), UserProfile: { HR_ZONE_SPORT_GENERIC: 0, getHeartRateZones: nat("getHeartRateZones", 1, () => W.zones === undefined ? [88, 105, 123, 140, 158, 175] : W.zones) } };
  const Rez = { JsonData: new Proxy({}, { get: (_, k) => { if (typeof k !== "string") return undefined; if (!(k in W.json)) throw new AppError("Rez.JsonData." + k + " does not exist"); return { rezJson: k }; }, has: (_, k) => k in W.json }),
    Strings: new Proxy({}, { get: (_, k) => { if (typeof k !== "string") return undefined; if (!(k in W.strings)) throw new AppError("Rez.Strings." + k + " does not exist"); return { rez: k }; }, has: (_, k) => k in W.strings }),
    Fonts: new Proxy({}, { get: (_, k) => { if (typeof k !== "string" || k === "constructor") return undefined; if (!fontIds().has(k)) throw new AppError("Rez.Fonts." + k + " does not exist"); return { rezFont: k }; }, has: (_, k) => typeof k === "string" && fontIds().has(k) }) };

  // ---------- loader ----------
  for (const fn of fs.readdirSync(srcDir).filter(f => f.endsWith(".mc")).sort()) {
    const file = { name: fn, aliases: new Map() };
    const ast = parser.parse(fs.readFileSync(path.join(srcDir, fn), "utf8"), null, { filepath: fn });
    files.push({ file, ast });
  }
  const pending = [];
  const declare = (node, file, into, ownerMod) => {
    if (node.type === "Using") { const parts = []; let n = node.id; while (n.type === "MemberExpression") { parts.unshift(n.property.name); n = n.object; } parts.unshift(n.name);
      let v = { Toybox: TB }; for (const p of parts) { if (v == null || !(p in v)) { v = new Proxy({ __missing: parts.join(".") }, { has: () => false, get: (t, k) => { if (k === MISSING) return true; if (typeof k !== "string" || k === "constructor") return undefined; throw new AppError(`module ${t.__missing} does not exist on this watch (member "${k}" used without a "has" check)`); } }); break; } v = v[p]; } file.aliases.set(node.as ? node.as.name : parts[parts.length - 1], v); }
    else if (node.type === "ClassDeclaration") { const c = new MClass(node.id.name, node, file);
      for (const el of node.body.body) { const it = el.item; if (it.type === "FunctionDeclaration") c.methods.set(it.id.name, new MFn(it, file, c)); else if (it.type === "VariableDeclaration") for (const d of it.declarations) { if (it.kind === "const") c.consts.set(d.id.name, d.init); else c.fields.push({ name: d.id.name, init: d.init }); } else throw new AppError("unsupported class member " + it.type, it, file); }
      if (into.has(c.name)) throw new AppError("duplicate declaration " + c.name, node, file); into.set(c.name, c); }
    else if (node.type === "FunctionDeclaration") { if (into.has(node.id.name)) throw new AppError("duplicate declaration " + node.id.name, node, file); into.set(node.id.name, new MFn(node, file, ownerMod)); }
    else if (node.type === "ModuleDeclaration") { const m = new MModule(node.id.name); if (into.has(m.name)) throw new AppError("duplicate module " + m.name, node, file); into.set(m.name, m); for (const b of node.body.body) declare(b, file, m.members, m); }
    else if (node.type === "VariableDeclaration") { for (const d of node.declarations) { if (into.has(d.id.name)) throw new AppError("duplicate declaration " + d.id.name, node, file); into.set(d.id.name, undefined); pending.push({ d, file, into, ownerMod }); } }
    else throw new AppError("unsupported top-level " + node.type, node, file);
  };
  for (const { file, ast } of files) for (const n of ast.body) declare(n, file, G, null);

  // ---------- interpreter ----------
  const RET = Symbol("ret"), BRK = Symbol("brk");
  const findMethod = (cls, name) => { for (let c = cls; c; c = c.superCls) if (c.methods.has(name)) return c.methods.get(name); return null; };
  const superOf = cls => { if (cls.superResolved) return; cls.superResolved = true; cls.superCls = null; cls.nativeSuper = null; if (!cls.node.superClass) return;
    const v = evalExpr(cls.node.superClass, { vars: [new Map()], self: null, file: cls.file, mod: null });
    if (v instanceof MClass) { superOf(v); cls.superCls = v; cls.nativeSuper = v.nativeSuper; } else if (typeof v === "function") cls.nativeSuper = v; else throw new AppError("bad superclass for " + cls.name, cls.node, cls.file); };
  const instantiate = (cls, args, node, file) => { superOf(cls); const o = new MObj(cls); if (cls.nativeSuper) o.native = new cls.nativeSuper();
    const chain = []; for (let c = cls; c; c = c.superCls) chain.unshift(c);
    for (const c of chain) for (const fd of c.fields) o.f[fd.name] = fd.init ? evalExpr(fd.init, { vars: [new Map()], self: o, file: c.file, mod: null }) : null;
    const init = findMethod(cls, "initialize"); if (init) invoke(init, o, args, node, file); else if (args.length) throw new AppError(`${cls.name} has no initialize() but got arguments`, node, file); return o; };
  const invoke = (fn, self, args, node, file) => { const ps = fn.node.params; if (ps.length !== args.length) throw new AppError(`${fn.owner && fn.owner.name ? fn.owner.name + "." : ""}${fn.name}() expects ${ps.length} argument(s), got ${args.length}`, node, file);
    const env = { vars: [new Map(ps.map((p, i) => [(p.name || p.left.name), args[i]]))], self: fn.owner instanceof MClass ? self : null, file: fn.file, mod: fn.owner instanceof MModule ? fn.owner : null, fn };
    if (++depth > 200) throw new AppError("call depth > 200 (infinite recursion?)", node, file);
    try { const r = execBlock(fn.node.body, env); return (r && r.t === RET) ? r.v : null; } finally { depth--; } };
  let depth = 0;
  const callValue = (f, self, args, node, file) => {
    if (f instanceof MFn) return invoke(f, self, args, node, file);
    if (f instanceof Bound) return callBound(f, args, node, file);
    if (typeof f === "function") { const r = f.apply(self, args); return r === undefined ? null : r; }
    throw new AppError("not callable: " + show(f), node, file); };
  const callBound = (b, args, node, file) => { const m = findMethod(b.self.cls, b.name); if (!m) throw new AppError(`method :${b.name} not found on ${b.self.cls.name}`, node, file); return invoke(m, b.self, args, node, file); };
  W.invokeMethod = (b, args) => callBound(b, args);
  W.callGlobal = (name, args) => invoke(G.get(name), null, args || []);      // a function declared outside any class

  const lookup = (name, env, node) => {
    for (let i = env.vars.length - 1; i >= 0; i--) if (env.vars[i].has(name)) return env.vars[i].get(name);
    if (env.self) { if (name in env.self.f) return env.self.f[name]; if (name === "self" || name === "me") return env.self;
      for (let c = env.self.cls; c; c = c.superCls) { if (c.consts.has(name)) return evalExpr(c.consts.get(name), { vars: [new Map()], self: null, file: c.file, mod: null }); if (c.methods.has(name)) return new Bound(env.self, name); } }
    if (env.mod && env.mod.members.has(name)) return env.mod.members.get(name);
    if (env.file.aliases.has(name)) return env.file.aliases.get(name);
    if (G.has(name)) { const v = G.get(name); if (v === undefined) throw new AppError(`global ${name} used before it was initialised`, node, env.file); return v; }
    if (name === "Toybox") return TB; if (name === "Rez") return Rez;
    throw new AppError(`Undefined symbol "${name}"`, node, env.file); };
  const assign = (name, v, env, node) => {
    for (let i = env.vars.length - 1; i >= 0; i--) if (env.vars[i].has(name)) { env.vars[i].set(name, v); return; }
    if (env.self && name in env.self.f) { env.self.f[name] = v; return; }
    if (env.mod && env.mod.members.has(name)) { env.mod.members.set(name, v); return; }
    if (G.has(name)) { G.set(name, v); return; }
    throw new AppError(`Assignment to undefined variable "${name}"`, node, env.file); };
  const toStr = v => v === null ? "null" : v instanceof F ? v.v.toFixed(6) : typeof v === "boolean" ? String(v) : typeof v === "number" || typeof v === "string" ? String(v) : (() => { throw new AppError("cannot convert to String: " + show(v)); })();
  const fmt = (n, f, isF) => { const m = /^%(0?)(\d*)(?:\.(\d+))?([df])$/.exec(f); if (!m) throw new AppError("unsupported format " + f); let s = m[4] === "d" ? String(Math.trunc(n)) : n.toFixed(m[3] ? +m[3] : 6); if (m[2]) s = (m[1] && n >= 0) ? s.padStart(+m[2], "0") : s.padStart(+m[2], " "); return s; };
  const getMember = (o, name, node, env) => {
    if (o === null || o === undefined) throw new AppError(`null has no member "${name}" (null dereference)`, node, env.file);
    if (o instanceof MObj) { if (name in o.f) return o.f[name]; for (let c = o.cls; c; c = c.superCls) { if (c.methods.has(name)) return new Bound(o, name); if (c.consts.has(name)) return evalExpr(c.consts.get(name), { vars: [new Map()], self: null, file: c.file, mod: null }); }
      if (o.native && typeof o.native[name] === "function") return o.native[name].bind(o.native); throw new AppError(`${o.cls.name} has no member "${name}"`, node, env.file); }
    if (o instanceof MModule) { if (!o.members.has(name)) throw new AppError(`module ${o.name} has no member "${name}"`, node, env.file); return o.members.get(name); }
    if (typeof o === "number" || o instanceof F) { const n = num(o), isF = o instanceof F;
      const t = { format: f => fmt(n, f, isF), toNumber: () => Math.trunc(n), toFloat: () => new F(n), abs: () => isF ? new F(Math.abs(n)) : Math.abs(n), toString: () => toStr(o) }; if (t[name]) return t[name]; throw new AppError(`Number has no method "${name}"`, node, env.file); }
    if (typeof o === "boolean") { if (name === "toString") return () => (o ? "true" : "false"); if (name === "equals") return x => x === o; }
    if (typeof o === "string") { const t = { length: () => o.length, substring: (a, b) => o.substring(a, b), toNumber: () => { const v = parseInt(o, 10); return Number.isNaN(v) ? null : v; }, toUtf8Array: () => [...Buffer.from(o, "utf8")], equals: x => x === o, toUpper: () => o.toUpperCase(), toLower: () => o.toLowerCase(), toString: () => o, find: s => { const i = o.indexOf(s); return i < 0 ? null : i; } }; if (t[name]) return t[name]; throw new AppError(`String has no method "${name}"`, node, env.file); }
    if (Array.isArray(o)) { const t = { size: () => o.length, add: v => { o.push(v); return o; }, addAll: v => { if (!Array.isArray(v)) throw new AppError("addAll: array expected"); o.push(...v); return o; }, indexOf: v => o.indexOf(v), slice: (a, b) => o.slice(a, b === null ? undefined : b) }; if (t[name]) return t[name]; throw new AppError(`Array has no method "${name}"`, node, env.file); }
    if (o instanceof Map) { const t = { size: () => o.size, hasKey: k => o.has(k), get: k => o.has(k) ? o.get(k) : null, put: (k, v) => { o.set(k, v); }, keys: () => [...o.keys()], remove: k => { o.delete(k); } }; if (t[name]) return t[name]; throw new AppError(`Dictionary has no method "${name}"`, node, env.file); }
    if (o instanceof Bound) { if (name === "invoke") return (...a) => callBound(o, a, node, env.file); throw new AppError(`Method has no member "${name}"`, node, env.file); }
    if (o && typeof o === "object" && o[MISSING]) return o[name];
    if (typeof o === "object" || typeof o === "function") { if (name in o) { const v = o[name]; return (typeof v === "function" && !/^class\s/.test(Function.prototype.toString.call(v))) ? v.bind(o) : v; }
      throw new AppError(`Unknown API member "${name}" on ${o.constructor && o.constructor.name !== "Object" ? o.constructor.name : "object"}`, node, env.file); }
    throw new AppError(`cannot read member "${name}" of ${show(o)}`, node, env.file); };
  const has = (o, name) => { if (o == null) return false; if (W.noAntiAlias && name === "setAntiAlias") return false;   /* a watch whose screen has no anti-aliasing */ if (o instanceof MObj) return name in o.f || !!findMethod(o.cls, name) || !!(o.native && typeof o.native[name] === "function"); if (o instanceof MModule) return o.members.has(name); if (typeof o === "object" || typeof o === "function") return name in o; return false; };
  const arith = (op, a, b, node, env) => {
    if (op === "==" || op === "!=") { let eq; if (isNum(a) && isNum(b)) eq = num(a) === num(b); else eq = a === b; return op === "==" ? eq : !eq; }
    if (op === "+" && (typeof a === "string" || typeof b === "string")) return toStr(a) + toStr(b);
    if (!isNum(a) || !isNum(b)) throw new AppError(`operator ${op} on ${show(a)} and ${show(b)}`, node, env.file);
    const x = num(a), y = num(b), fl = a instanceof F || b instanceof F, R = v => fl ? new F(v) : v;
    switch (op) { case "+": return R(x + y); case "-": return R(x - y); case "*": return R(x * y);
      case "/": if (y === 0 && !fl) throw new AppError("integer division by zero", node, env.file); return fl ? new F(x / y) : Math.trunc(x / y);
      case "%": if (fl) throw new AppError("% on a Float", node, env.file); if (y === 0) throw new AppError("modulo by zero", node, env.file); return x % y;
      case "<": return x < y; case ">": return x > y; case "<=": return x <= y; case ">=": return x >= y;
      case "|": return x | y; case "&": return x & y; }
    throw new AppError("unsupported operator " + op, node, env.file); };
  const typeIs = (v, t) => { switch (t.__type) { case "Boolean": return typeof v === "boolean"; case "String": return typeof v === "string"; case "Float": return v instanceof F; case "Number": return typeof v === "number"; case "Dictionary": return v instanceof Map; case "Array": return Array.isArray(v); default: return false; } };
  const truthy = (v, node, env) => { if (typeof v === "boolean") return v; if (v === null) return false; if (typeof v === "number") return v !== 0; return true; };

  function evalExpr(n, env) {
    switch (n.type) {
      case "Literal": if (typeof n.value === "number") return /^0x/i.test(n.raw) ? n.value : (/[.eE]/.test(n.raw) || /f$/.test(n.raw)) ? new F(n.value) : n.value; return n.value;
      case "Identifier": return lookup(n.name, env, n);
      case "ThisExpression": if (!env.self) throw new AppError("self used outside an object", n, env.file); return env.self;
      case "UnaryExpression": if (n.operator === ":") return sym(n.argument.name); { const v = evalExpr(n.argument, env);
        if (n.operator === "-") { if (!isNum(v)) throw new AppError("unary - on " + show(v), n, env.file); return v instanceof F ? new F(-v.v) : -v; } if (n.operator === "!") return !truthy(v, n, env); if (n.operator === "+") return v; throw new AppError("unsupported unary " + n.operator, n, env.file); }
      case "BinaryExpression": if (n.operator === "has") return has(evalExpr(n.left, env), n.right.argument.name);
        if (n.operator === "instanceof") { const v = evalExpr(n.left, env), t = evalExpr(n.right, env); if (t instanceof MClass) { for (let c = v instanceof MObj ? v.cls : null; c; c = c.superCls) if (c === t) return true; return false; } if (t && t.__type) return typeIs(v, t); throw new AppError("bad instanceof target", n, env.file); }
        return arith(n.operator, evalExpr(n.left, env), evalExpr(n.right, env), n, env);
      case "LogicalExpression": { const l = COV ? covBr(n, env, truthy(evalExpr(n.left, env), n, env)) : truthy(evalExpr(n.left, env), n, env); if (n.operator === "&&" || n.operator === "and") return l ? truthy(evalExpr(n.right, env), n, env) : false; return l ? true : truthy(evalExpr(n.right, env), n, env); }
      case "ConditionalExpression": return (COV ? covBr(n, env, truthy(evalExpr(n.test, env), n, env)) : truthy(evalExpr(n.test, env), n, env)) ? evalExpr(n.consequent, env) : evalExpr(n.alternate, env);
      case "ArrayExpression": return n.elements.map(e => evalExpr(e, env));
      case "SizedArrayExpression": { const s = evalExpr(n.size, env); if (typeof s !== "number" || s < 0) throw new AppError("bad array size", n, env.file); return new Array(s).fill(null); }
      case "ObjectExpression": { const m = new Map(); for (const p of n.properties) m.set(evalExpr(p.key, env), evalExpr(p.value, env)); return m; }
      case "MemberExpression": { const o = evalExpr(n.object, env);
        if (n.computed) { const k = evalExpr(n.property, env); if (Array.isArray(o)) { if (typeof k !== "number" || k < 0 || k >= o.length) throw new AppError(`array index ${show(k)} out of bounds (size ${o.length})`, n, env.file); return o[k]; } if (o instanceof Map) return o.has(k) ? o.get(k) : null; throw new AppError("indexing " + show(o), n, env.file); }
        return getMember(o, n.property.name, n, env); }
      case "NewExpression": { const c = evalExpr(n.callee, env), args = n.arguments.map(a => evalExpr(a, env)); if (c instanceof MClass) return instantiate(c, args, n, env.file); if (typeof c === "function") return new c(...args); throw new AppError("new on a non-class", n, env.file); }
      case "CallExpression": return evalCall(n, env);
      case "AssignmentExpression": { let v = evalExpr(n.right, env);
        if (n.operator !== "=") { const cur = evalExpr(n.left, env); v = arith(n.operator[0], cur, v, n, env); }
        if (n.left.type === "Identifier") assign(n.left.name, v, env, n);
        else if (n.left.type === "MemberExpression") { const o = evalExpr(n.left.object, env);
          if (n.left.computed) { const k = evalExpr(n.left.property, env); if (Array.isArray(o)) { if (typeof k !== "number" || k < 0 || k >= o.length) throw new AppError(`array index ${show(k)} out of bounds`, n, env.file); o[k] = v; } else if (o instanceof Map) o.set(k, v); else throw new AppError("index assignment on " + show(o), n, env.file); }
          else if (o instanceof MObj) { if (!(n.left.property.name in o.f)) throw new AppError(`${o.cls.name} has no variable "${n.left.property.name}"`, n, env.file); o.f[n.left.property.name] = v; }
          else throw new AppError("assignment to member of " + show(o), n, env.file); }
        else throw new AppError("bad assignment target", n, env.file); return v; }
    }
    throw new AppError("unsupported expression " + n.type, n, env.file);
  }
  function evalCall(n, env) {
    const c = n.callee;
    if (c.type === "Identifier" && c.name === "method") { const s = evalExpr(n.arguments[0], env); if (!env.self || !findMethod(env.self.cls, s.name)) throw new AppError(`method(:${s.name}): no such method in ${env.self ? env.self.cls.name : "?"}`, n, env.file); return new Bound(env.self, s.name); }
    const args = () => n.arguments.map(a => evalExpr(a, env));
    if (c.type === "MemberExpression" && !c.computed) {
      // SuperClass.method() - call the parent implementation on the same object
      if (c.object.type === "Identifier" && env.self) { superOf(env.self.cls); const cls = env.fn && env.fn.owner instanceof MClass ? env.fn.owner : env.self.cls; const ns = cls.nativeSuper;
        if (ns && ns.name === c.object.name && !env.vars.some(m => m.has(c.object.name)) && !(c.object.name in env.self.f)) { const f = ns.prototype[c.property.name]; if (typeof f !== "function") throw new AppError(`${ns.name} has no method ${c.property.name}`, n, env.file); const r = f.apply(env.self.native, args()); return r === undefined ? null : r; }
        if (cls.superCls && cls.superCls.name === c.object.name) { const m = findMethod(cls.superCls, c.property.name); if (!m) throw new AppError("no super method " + c.property.name, n, env.file); return invoke(m, env.self, args(), n, env.file); } }
      const o = evalExpr(c.object, env); const f = getMember(o, c.property.name, c, env);
      if (f instanceof Bound) return callBound(f, args(), n, env.file);
      if (f instanceof MFn) return invoke(f, null, args(), n, env.file);
      if (typeof f === "function") { const r = f(...args()); return r === undefined ? null : r; }
      throw new AppError(`"${c.property.name}" is not a function`, n, env.file);
    }
    const f = evalExpr(c, env);
    if (f instanceof Bound) return callBound(f, args(), n, env.file);
    if (f instanceof MFn) return invoke(f, env.self, args(), n, env.file);
    if (typeof f === "function") { const r = f(...args()); return r === undefined ? null : r; }
    throw new AppError("call of a non-function", n, env.file);
  }
  function execBlock(b, env) { env.vars.push(new Map()); try { for (const s of b.body) { const r = exec(s, env); if (r) return r; } } finally { env.vars.pop(); } }
  function exec(s, env) {
    if (COV) covSt(s, env);
    switch (s.type) {
      case "VariableDeclaration": for (const d of s.declarations) { const top = env.vars[env.vars.length - 1]; if (env.vars.some(m => m.has(d.id.name))) throw new AppError(`local variable "${d.id.name}" is declared twice (Monkey C does not allow redefining a local or parameter)`, s, env.file); top.set(d.id.name, d.init ? evalExpr(d.init, env) : null); } return;
      case "ExpressionStatement": evalExpr(s.expression, env); return;
      case "BlockStatement": return execBlock(s, env);
      case "IfStatement": if (COV ? covBr(s, env, truthy(evalExpr(s.test, env), s, env)) : truthy(evalExpr(s.test, env), s, env)) return exec(s.consequent, env); else if (s.alternate) return exec(s.alternate, env); return;
      case "ForStatement": { env.vars.push(new Map()); try { if (s.init) { if (s.init.type === "VariableDeclaration") exec(s.init, env); else evalExpr(s.init, env); } let guard = 0;
          while (!s.test || truthy(evalExpr(s.test, env), s, env)) { if (++guard > 100000) throw new AppError("loop ran > 100000 times", s, env.file); const r = exec(s.body, env); if (r) { if (r.t === BRK) break; return r; } if (s.update) evalExpr(s.update, env); } } finally { env.vars.pop(); } return; }
      case "WhileStatement": { let guard = 0; while (truthy(evalExpr(s.test, env), s, env)) { if (++guard > 100000) throw new AppError("loop ran > 100000 times", s, env.file); const r = exec(s.body, env); if (r) { if (r.t === BRK) break; return r; } } return; }
      case "ReturnStatement": return { t: RET, v: s.argument ? evalExpr(s.argument, env) : null };
      case "BreakStatement": return { t: BRK };
      case "TryStatement": { const depthVars = env.vars.length; try { return execBlock(s.block, env); } catch (e) { if (e.fatal || !(e instanceof McException)) throw e; env.vars.length = depthVars; env.vars.push(new Map([[s.handler.param.name || s.handler.param.left.name, e.message]])); try { return execBlock(s.handler.body, env); } finally { env.vars.pop(); } } }
    }
    throw new AppError("unsupported statement " + s.type, s, env.file);
  }
  for (const p of pending) p.into.set(p.d.id.name, p.d.init ? evalExpr(p.d.init, { vars: [new Map()], self: null, file: p.file, mod: p.ownerMod }) : null);

  // ---------- watch driver ----------
  const api = {
    W, G, TB,
    boot(appClass) { W.app = instantiate(G.get(appClass), []); callIf(W.app, "onStart", [null]); const iv = invoke(findMethod(W.app.cls, "getInitialView"), W.app, []); if (!Array.isArray(iv) || iv.length < 1) throw new AppError("getInitialView must return [view, delegate]"); checkPair(iv[0], iv.length > 1 ? iv[1] : null, "getInitialView"); W.stack.push({ view: iv[0], delegate: iv.length > 1 ? iv[1] : null }); callIf(iv[0], "onShow"); },
    stop() { callIf(W.app, "onStop", [null]); },
    // A message from the phone app arrives (only while the watch app listens for them).
    phone(data) { if (W.phoneCb) callBound(W.phoneCb, [{ data }]); return W.phoneCb !== null; },
    top() { return W.stack[W.stack.length - 1]; },
    press(key) { const top = api.top(); if (!top) throw new AppError("button pressed after the app exited"); const { view, delegate } = top;
      if (view instanceof Menu2) {
        if (key === "UP") view.focus = (view.focus - 1 + view.items.length) % view.items.length; else if (key === "DOWN") view.focus = (view.focus + 1) % view.items.length;
        else if (key === "START" || key === "TAP") callBound(new Bound(delegate, "onSelect"), [view.items[view.focus]]);
        else if (key === "BACK" || key === "SWIPE") { if (findMethod(delegate.cls, "onBack")) callIf(delegate, "onBack"); else Ui.popView(2); }
        return; }
      // ---- input, as a real watch delivers it -------------------------------------------
      // BehaviorDelegate: the behaviour (onSelect / onBack / ...) is called FIRST, for a
      // button AND for the matching touch gesture; the raw handler (onKey / onTap / onSwipe)
      // only runs when the behaviour returned false (Garmin API docs, BehaviorDelegate).
      // Plain InputDelegate: only the raw handlers exist, so touch can be told from buttons.
      const isBeh = delegate instanceof MObj && delegate.native instanceof BehaviorDelegate;
      const KEYS = { START: 4, BACK: 5, UP: 13, DOWN: 8, MENU: 7, CLOCK: 22 };
      const BEH = { START: "onSelect", BACK: "onBack", UP: "onPreviousPage", DOWN: "onNextPage", MENU: "onMenu" };
      const TOUCH = { TAP: ["onSelect", "onTap"], SWIPE: ["onBack", "onSwipe"], SWIPE_UP: ["onNextPage", "onSwipe"], SWIPE_DOWN: ["onPreviousPage", "onSwipe"], SWIPE_LEFT: ["onNextPage", "onSwipe"], HOLD: ["onMenu", "onHold"] };
      const leave = () => { W.leftBySystem = true; callIf(W.app, "onStop", [null]); W.stack.length = 0; };   // system took the app away
      if (TOUCH[key]) {
        const [beh, raw] = TOUCH[key]; W.touchSeen = (W.touchSeen || 0) + 1;
        if (isBeh && callIf(delegate, beh) === true) return;
        const dir = { SWIPE: 1, SWIPE_UP: 0, SWIPE_DOWN: 2, SWIPE_LEFT: 3 }[key];
        // Swipe to the right on watches that turn it into a BACK key event before the app sees it
        // (Forerunner 955 and others, "by design"). Two variants, both seen as possible on real firmware:
        //   "key"  - only the key event, no "went down" / "released"
        //   "full" - down, released and key event in the same instant
        //   "fr955" - measured on a Forerunner 955: down, released W.swipeGapMs (2 ms) later, key event,
        //             and then the swipe itself as a touch event
        const sm = W.swipeMode || (W.swipeAsEsc ? "key" : null);
        if (key === "SWIPE" && sm) { const sev = { getKey: () => 5, getType: () => 2 }; const d0 = () => { const t = api.top(); return t ? t.delegate : null; };
          if (sm === "full") { if (d0()) callIf(d0(), "onKeyPressed", [sev]); if (d0()) callIf(d0(), "onKeyReleased", [sev]); }
          if (sm === "fr955") { W.timerSkew = -(W.swipeGapMs === undefined ? 2 : W.swipeGapMs); try { if (d0()) callIf(d0(), "onKeyPressed", [sev]); } finally { W.timerSkew = 0; } if (d0()) callIf(d0(), "onKeyReleased", [sev]); }
          const dd = d0(); if (dd && callIf(dd, "onKey", [sev]) !== true && W.stack.length) Ui.popView(2);
          if (sm === "fr955") { const d2 = d0(); if (d2 && callIf(d2, raw, [{ getDirection: () => dir, getCoordinates: () => [10, 10], getType: () => 0 }]) !== true && W.stack.length) Ui.popView(2); }
          return; }
        if (callIf(delegate, raw, [{ getDirection: () => dir, getCoordinates: () => [10, 10], getType: () => 0 }]) === true) return;
        if (key === "SWIPE") Ui.popView(2);      // an unhandled swipe right is "back"
        return; }
      const hold = (key === "BACK_HOLD"); const short = (key === "BACK_SHORT"); const k = (hold || short) ? "BACK" : key;
      if (KEYS[k] === undefined) throw new AppError("unknown key " + key);
      const ev = { getKey: () => KEYS[k], getType: () => 0 };
      if (k === "CLOCK") {    // long press of BACK: a system hot key on five-button watches unless the app takes the key
        if (callIf(delegate, "onKey", [ev]) === true) return; leave(); return; }
      // A physical button: "went down", stays down for a moment, "released", then the key event.
      // The events go to whatever screen is on top at that moment. W.keyOrder models other firmware:
      // "down-key-up" (key event while still down), "down-key" (no release reported); W.noKeyDown: key event only.
      const cur = () => { const t = api.top(); return t ? t.delegate : null; };
      const send = (name) => { const d = cur(); return d ? callIf(d, name, [ev]) : undefined; };
      const keyEv = () => { const d = cur(); if (!d) return; if (d instanceof MObj && d.native instanceof BehaviorDelegate && callIf(d, BEH[k]) === true) return; if (callIf(d, "onKey", [ev]) === true) return; if (k === "BACK" && W.stack.length) Ui.popView(2); };
      const order = W.noKeyDown ? "key" : (W.keyOrder || "down-up-key");
      if (order === "key") { keyEv(); return; }
      W.timerSkew = (hold || short) ? 0 : -(W.pressMs === undefined ? 90 : W.pressMs);      // the button went down a moment ago
      try { send("onKeyPressed"); } finally { W.timerSkew = 0; }
      if (hold || short) api.advance(hold ? 1600 : 120);
      // W.holdMode: how the firmware reports a LONG press of BACK. undefined = like a short one (release, then the BACK key event);
      // "no-key" = only "went down" and "released"; "menu" = a menu key event while the button is down, then the release, no BACK key event
      if (hold && W.holdMode === "no-key") { send("onKeyReleased"); return; }
      if (hold && W.holdMode === "menu") { const d = cur(); if (d) callIf(d, "onKey", [{ getKey: () => KEYS.MENU, getType: () => 0 }]); send("onKeyReleased"); return; }
      if (order === "down-up-key") { send("onKeyReleased"); keyEv(); }
      else if (order === "down-key-up") { keyEv(); send("onKeyReleased"); }
      else if (order === "down-up") { send("onKeyReleased"); }       // a press whose key event never reaches the app
      else keyEv(); },
    advance(ms, step) { step = step || 1000; let left = ms; while (left > 0) { const d = Math.min(step, left); W.clock += d; W.epoch += d / 1000; left -= d;
        if (W.session && W.session.recording && W.clock % 1000 < d) { W.session.hr.push(W.hr(W)); const hf = W.session.fields.find(f => f.name === "hrv_rmssd"); if (hf && hf.value !== undefined) W.session.hrvSamples++; for (const nm of ["respiration", "stress"]) { const bf = W.session.fields.find(f => f.name === nm); if (bf && bf.value !== undefined) W.session.rec[nm] = (W.session.rec[nm] || 0) + 1; } if (W.gps.on && W.clock - W.gps.onSince >= W.gpsFixAfter * 1000) W.session.gpsPoints++; }
        if (W.beatCb && W.clock % 1000 < d) { let arr = null;
          if (typeof W.beats === "function") arr = W.beats(W);
          else if (W.beats === "auto") { const h = W.hr(W); arr = []; if (h) { W.beatAcc += h / 60; while (W.beatAcc >= 1) { W.beatAcc -= 1; W.beatN++; arr.push(Math.round(60000 / h + 28 * Math.sin(W.beatN * 1.7) + 14 * Math.sin(W.beatN * 0.31))); } } }
          if (arr) callBound(W.beatCb, [{ heartRateData: { heartBeatIntervals: arr } }]); }
        if (W.gps.on) { W.gps.onSeconds += d / 1000; if (W.clock - W.gps.onSince >= W.gpsFixAfter * 1000 && W.gps.cb) callBound(W.gps.cb, [{ accuracy: 4 }]); }
        for (const t of W.timers.slice()) while (t.running && t.next <= W.clock) { if (t.rep) t.next += t.ms; else t.running = false; callBound(t.cb, []); } } },
    render() { const top = api.top(); if (!top) return null; const v = top.view;
      if (v instanceof Menu2) return { menu: true, title: v.title, items: v.items.map(i => ({ label: i.label, sub: i.sub })), focus: v.focus, w: W.width, h: W.height };
      const dc = new Dc(); callBound(new Bound(v, "onUpdate"), [dc]); if (!dc.cleared) throw new AppError(v.cls.name + ".onUpdate did not clear the screen"); return { ops: dc.ops, w: W.width, h: W.height, view: v.cls.name }; },
    topName() { const t = api.top(); return !t ? "(exit)" : t.view instanceof Menu2 ? "Menu2:" + t.view.title : t.view.cls.name; },
    get(o, name) { return o.f[name]; },
    // Value of a variable of one of the app's modules ("Util", "big").
    modVar(mod, name) { const m = G.get(mod); if (!(m instanceof MModule) || !m.members.has(name)) throw new AppError(`no variable ${mod}.${name}`); return m.members.get(name); },
    // Calls a method of an app object, or a function of one of the app's modules ("Util", "Cfg", "Stats").
    call(target, name, args) { if (typeof target === "string") { const m = G.get(target); if (!(m instanceof MModule) || !m.members.has(name)) throw new AppError(`no function ${target}.${name}`); return invoke(m.members.get(name), null, args || []); }
      const fn = findMethod(target.cls, name); if (!fn) throw new AppError(`no method ${name} on ${target.cls.name}`); return invoke(fn, target, args || []); },
    classes() { return [...G.entries()].filter(([, v]) => v instanceof MClass).map(([k, v]) => ({ name: k, methods: [...v.methods.keys()] })); },
  };
  return api;
}
module.exports = { createWorld, build, F, Sym, MObj, AppError };
