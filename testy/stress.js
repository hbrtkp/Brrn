// Layout stress walk: every screen of the app in its fullest states (longest texts, largest
// numbers, every list entry, every setting), in both text sizes, on every screen size, in both
// languages, with °C and °F, on button and touch watches. Stores the draw commands; the checks
// are in stress_check.py (texts inside the round screen and the ring, nothing overlapping).
const fs = require("fs");
const { createWorld, build } = require("./emu.js");
const SRC = process.env.KSRC || "/home/claude/Brrn/source", RES = "/home/claude/Brrn";
const WIDTHS = JSON.parse(fs.readFileSync(__dirname + "/widths.json", "utf8"));
const FONTS = { 466: { 0: 35, 1: 43, 2: 49, 3: 55, 4: 62, 5: 64, 6: 103, 7: 135, 8: 162 }, 280: { 0: 22, 1: 28, 2: 31, 3: 37, 4: 40, 5: 39, 6: 62, 7: 82, 8: 99 }, 218: { 0: 18, 1: 22, 2: 25, 3: 29, 4: 32, 5: 29, 6: 48, 7: 64, 8: 78 }, 240: { 0: 19, 1: 24, 2: 27, 3: 31, 4: 34, 5: 33, 6: 54, 7: 70, 8: 84 }, 260: { 0: 20, 1: 26, 2: 29, 3: 34, 4: 37, 5: 36, 6: 58, 7: 76, 8: 92 }, 360: { 0: 27, 1: 33, 2: 38, 3: 44, 4: 49, 5: 50, 6: 80, 7: 106, 8: 126 }, 390: { 0: 30, 1: 36, 2: 41, 3: 47, 4: 52, 5: 54, 6: 86, 7: 114, 8: 136 }, 416: { 0: 32, 1: 38, 2: 44, 3: 50, 4: 56, 5: 58, 6: 92, 7: 122, 8: 145 }, 454: { 0: 34, 1: 42, 2: 48, 3: 54, 4: 60, 5: 62, 6: 100, 7: 132, 8: 158 } };
const MAXED = { coldTarget: 3600, saunaTarget: 10800, rounds: 20, coldFirst: true, combined: true, tempInName: true, interval: 1800, coldLimit: 3600, saunaLimit: 10800, hrLimit: 220, breath: 90, gps: true, askSauna: true };

function run(width, lang, big, device, units) {
  const shots = []; const EPOCH = Math.floor(1795284000 / 86400) * 86400 + 22 * 3600 + 58 * 60;
  const mk = (props, extra) => {
    const season = n => new Map([["cold", n], ["sauna", n], ["coldTime", n * 600], ["saunaTime", n * 900], ["longest", 3600], ["longestSauna", 10800]]);
    const st = new Map([["seasons", new Map([[2025, season(365)], [2026, season(365)]])], ["last", new Map([["wt", 3], ["st", 85], ["wtype", 1], ["stype", 0]])]]);
    const W = createWorld(Object.assign({ width, height: width, fonts: FONTS[width], widths: WIDTHS, lang, amoled: width >= 300, device, units: units || "metric", storage: st, epoch: EPOCH, bb: () => 100 }, extra || {}));
    const a = build(SRC, RES, W); props = Object.assign({ coldTarget: 180, saunaTarget: 720, bigText: !!big }, props || {}); for (const k in props) W.props.set(k, props[k]); a.boot("BrrnApp"); a.S = W.strings;
    a.model = () => a.W.app.f.flow.f.model; a.hr = 72; W.hr = () => a.hr;
    if (device) { const kp = a.press; a.press = k => kp(k === "UP" ? "SWIPE_DOWN" : k === "DOWN" ? "SWIPE_UP" : k); }
    const raw = a.press; a.press = k => { raw(k); for (let n = 0; n < 3; n++) { const top = a.top(); const f = top && top.view && top.view.f; if (!f) break; if (!a.keep && f.title === a.S.TitleFeeling && a.model() && a.model().f.pendingSave === true) raw("START"); else if (!a.keep && f.title === a.S.TitleSaunaType) raw("START"); else break; } };
    a.wait = s => a.advance(s * 1000); a.shot = key => shots.push(Object.assign({ key, label: key }, a.render()));
    a.pick = label => { for (let i = 0; i < 20; i++) { const v = a.top().view.f; if (v.items[v.focus][0] === label) { a.press("START"); return; } a.press("DOWN"); } throw new Error("no menu item " + label); };
    a.name = () => { const t = a.top(); return t ? t.view.cls.name : "(exit)"; };
    a.ready = label => { a.press("START"); a.pick(label); for (let i = 0; i < 8 && a.name() !== "SessionView"; i++) a.press("START"); if (a.name() !== "SessionView") throw new Error("no ready screen for " + label); };
    return a;
  };
  let a;
  // ---- start, menus, settings ----
  a = mk(); a.shot("home"); a.press("UP"); for (const k of ["START_X", "UP", "DOWN", "BACK", "BACK", "UP", "DOWN"]) { try { if (k !== "START_X") a.press(k); } catch (e) { } } a.shot("button test, full log");
  a = mk(); a.W.storage.set("outbox", Array.from({ length: 20 }, (_, i) => new Map([["id", "c" + (1797800000 + i)], ["start", 1797800000 + i]]))); { const L = a.W.app.f.link.f; L.sentAt = "12:58"; L.sentOk = false; L.heardAt = "12:59"; }
  a.press("UP"); a.shot("button test, state of the phone link"); for (const k of ["UP", "DOWN", "BACK", "BACK"]) { try { a.press(k); } catch (e) { } } a.shot("button test, state of the phone link and buttons");
  a = mk(); a.press("START"); for (let i = 0; i < 5; i++) { a.shot("main menu " + (i + 1)); a.press("DOWN"); }
  for (const [tag, props] of [["defaults", {}], ["all set", MAXED]]) { a = mk(props); a.press("START"); a.pick(a.S.MenuSettings); const n = a.top().view.f.items.length;
    for (let i = 0; i < n; i++) { a.shot(`settings ${tag} ${i + 1}`); a.press("START"); a.shot(`setting ${tag} ${i + 1} open`); const v = a.top().view.f; if (!v.textOnly) { v.value = v.maxV; a.shot(`setting ${tag} ${i + 1} max`); v.value = v.minV; a.shot(`setting ${tag} ${i + 1} min`); } else for (let j = v.minV; j <= v.maxV; j++) { v.value = j; a.shot(`setting ${tag} ${i + 1} value ${j + 1}`); } a.press("BACK"); a.press("DOWN"); } }
  // ---- questions ----
  a = mk(); a.keep = true; a.press("START"); a.pick(a.S.ModeCold); { const v = a.top().view.f; for (const val of [v.minV, v.maxV, 0]) { v.value = val; a.shot("water temperature " + val); } } a.press("START");
  { const v = a.top().view.f; for (let j = v.minV; j <= v.maxV; j++) { v.value = j; a.shot("water type " + (j + 1)); } }
  a = mk(); a.keep = true; a.press("START"); a.pick(a.S.ModeSauna); { const v = a.top().view.f; for (const val of [v.minV, v.maxV]) { v.value = val; a.shot("sauna temperature " + val); } } a.press("START");
  { const v = a.top().view.f; for (let j = v.minV; j <= v.maxV; j++) { v.value = j; a.shot("sauna type " + (j + 1)); } }
  a = mk(); a.keep = true; a.ready(a.S.ModeCold); a.press("START"); a.wait(20); a.press("START"); { const v = a.top().view.f; for (let j = 1; j <= 5; j++) { v.value = j; a.shot("feeling " + j); } }
  // ---- ready ----
  a = mk(); a.ready(a.S.ModeCold); a.shot("ready cold, GPS search"); a.model().f.gpsFix = true; a.shot("ready cold, GPS ok");
  a = mk({ coldTarget: 3600, gps: false }); a.ready(a.S.ModeCold); a.shot("ready cold, goal 60:00, no GPS"); a = mk({ coldTarget: 0 }); a.ready(a.S.ModeCold); a.hr = 188; a.wait(2); a.shot("ready cold, no goal, HR 188");
  a = mk({ saunaTarget: 10800 }); a.ready(a.S.ModeSauna); a.shot("ready sauna, goal 180:00");
  a = mk(); a.ready(a.S.ModeSauna); a.press("START"); a.wait(20); a.press("START"); a.press("START"); a.press("START"); a.pick(a.S.ModeSauna); for (let i = 0; i < 8 && a.name() !== "SessionView"; i++) a.press("START"); a.shot("ready sauna, previous still saving"); a.press("START"); a.shot("ready sauna, start remembered");
  for (const [tag, props] of [["3 rounds", {}], ["20 rounds, long goals", { rounds: 20, coldTarget: 3600, saunaTarget: 10800 }], ["no limit, plunge first", { rounds: 0, coldFirst: true }], ["no goals", { coldTarget: 0, saunaTarget: 0 }]]) { a = mk(props); a.ready(a.S.ModeContrast); a.shot("ready session, " + tag); a.model().f.gpsFix = true; a.shot("ready session, " + tag + ", GPS ok"); }
  // ---- in the water / in the sauna ----
  // b = app in a running phase; fields of the model are then pushed to their extremes
  const go = (label, props, extra) => { const b = mk(props, extra); b.ready(label); b.hr = 96; b.press("START"); b.wait(5); return b; };
  const age = (b, sec) => { const f = b.model().f; f.phaseStartMs -= sec * 1000; f.sessionStartMs -= sec * 1000; f.lastSec += sec; b.wait(1); };   // the phase has lasted `sec` seconds longer
  const view = b => b.top().view.f;
  const body = b => { const f = b.model().f; f.hr = 188; f.hrvMs = 250; f.resp = 40; f.respEst = true; f.stress = 100; f.bbStart = 100; f.bbNow = 5; f.pHrMin = 100; f.pHrMax = 188; };
  const pages = (b, tag) => { for (const [n, name] of [[1, "time"], [2, "so far"], [3, "body"]]) { view(b).page = n; body(b); b.shot(`${tag}: page ${name}`); } view(b).page = 0; };

  a = go(a.S.ModeCold); a.shot("cold, start"); a.model().f.waterTemp = -2; a.hr = 188; a.wait(2); a.shot("cold, -2 degrees, HR 188");
  a.model().f.waterTemp = 30; a.shot("cold, 30 degrees"); a.wait(120); a.shot("cold, 2 minutes"); a.wait(120); a.shot("cold, past the goal");
  a.press("BACK"); a.shot("cold, BACK pressed once"); a.wait(5); a.press("DOWN"); a.press("UP"); a.shot("cold, page dots"); a.wait(4); pages(a, "cold");
  age(a, 6000); a.shot("cold, timer over 100 minutes"); a.press("BACK"); a.shot("cold, 100 minutes, BACK pressed once");
  a = go(a.S.ModeCold, { coldTarget: 3600 }); age(a, 9600); a.model().f.waterTemp = -2; a.hr = 188; a.wait(1); a.shot("cold, goal 60:00 passed by 100 minutes");
  a = go(a.S.ModeCold, { coldTarget: 0 }); a.shot("cold, no goal"); a.model().f.waterTemp = null; a.shot("cold, no goal, no temperature"); a.press("BACK"); a.shot("cold, no goal, BACK pressed once");
  a = mk({}, { histTemp: 38.4 }); a.press("START"); a.pick(a.S.ModeCold); a.press("BACK"); a.press("START"); a.wait(9); a.hr = 188; a.press("START"); a.wait(30); a.shot("cold, temperature from the watch");
  a = mk({}, { histTemp: 60.2 }); a.press("START"); a.pick(a.S.ModeSauna); a.press("BACK"); for (let i = 0; i < 4 && a.name() !== "SessionView"; i++) a.press("START"); a.wait(9); a.hr = 188; a.press("START"); a.wait(30); a.shot("sauna, temperature from the watch"); a.press("BACK"); a.shot("sauna, temperature from the watch, BACK pressed once");
  a = go(a.S.ModeCold, { breath: 90 }); a.wait(1); a.shot("cold, breathing in"); a.wait(4); a.shot("cold, breathing out");
  a = go(a.S.ModeCold, { coldLimit: 60 }); a.wait(70); a.shot("cold, time limit alarm"); a.press("BACK"); a.shot("cold, alarm muted");
  a = go(a.S.ModeCold, { hrLimit: 100 }); a.hr = 188; a.wait(20); a.shot("cold, heart rate alarm");
  a = go(a.S.ModeSauna); a.model().f.saunaTemp = 130; a.hr = 188; a.wait(2); a.shot("sauna, 130 degrees, HR 188"); pages(a, "sauna"); a.press("BACK"); a.shot("sauna, BACK pressed once");
  a = go(a.S.ModeSauna, { saunaTarget: 10800 }); a.model().f.saunaTemp = 130; age(a, 16800); a.hr = 188; a.wait(1); a.shot("sauna, goal 180:00 passed by 100 minutes");
  a = go(a.S.ModeSauna, { saunaLimit: 60 }); a.wait(70); a.shot("sauna, time limit alarm");
  // ---- session ----
  a = go(a.S.ModeContrast, { rounds: 20, saunaTarget: 10800, coldTarget: 3600 }); a.model().f.idx = 38; a.model().f.saunaTemp = 130; a.hr = 188; a.wait(2); a.shot("session, round 20 of 20, sauna"); pages(a, "session round 20");
  a.press("BACK"); a.shot("session, round 20, BACK pressed once"); a.wait(5); age(a, 16800); a.shot("session, round 20, timer 280 minutes");
  a = go(a.S.ModeContrast, { rounds: 20, coldFirst: true, breath: 90, coldTarget: 3600 }); a.model().f.idx = 38; a.model().f.waterTemp = -2; a.shot("session, round 20, water, breathing");
  a = go(a.S.ModeContrast, { rounds: 0 }); a.shot("session without a limit, round 1"); pages(a, "session without a limit"); a.model().f.idx = 18; a.shot("session without a limit, round 10");
  a = go(a.S.ModeContrast, { rounds: 20, saunaLimit: 60 }); a.wait(70); a.shot("session, time limit alarm");
  a = go(a.S.ModeContrast, { rounds: 1 }); a.shot("session, 1 round"); a = go(a.S.ModeContrast, { rounds: 3 }); a.shot("session, 3 rounds");
  // ---- between the phases ----
  for (const [tag, props] of [["3 rounds", { rounds: 3 }], ["long goals", { rounds: 20, coldTarget: 3600, saunaTarget: 10800 }], ["no goals", { rounds: 0, coldTarget: 0, saunaTarget: 0 }], ["plunge first", { rounds: 3, coldFirst: true }]]) {
    a = go(a.S.ModeContrast, props); a.wait(60); a.hr = 188; a.press("START"); a.wait(1); a.shot(`transition (${tag}), previous still saving`); a.press("START"); a.shot(`transition (${tag}), start remembered`);
    a = go(a.S.ModeContrast, props); a.wait(60); a.hr = 188; a.press("START"); a.wait(12); a.shot(`transition (${tag}), 60 s measurement`); a.press("BACK"); a.shot(`transition (${tag}), BACK pressed once`); a.wait(5); pages(a, `transition (${tag})`);
    a.wait(60); a.shot(`transition (${tag}), not counted`); a.model().f.transStartMs -= 6000000; a.shot(`transition (${tag}), 100 minutes`);
    a = go(a.S.ModeContrast, props); a.wait(60); a.press("START"); a.wait(20); a.press("START"); a.wait(3); a.press("BACK"); a.press("UP"); a.shot(`transition (${tag}), phase discarded`);
  }
  // ---- summary ----
  const fill = b => { const f = b.model().f; f.count[0] = 20; f.count[1] = 20; f.total[0] = 72000; f.total[1] = 216000; f.hrMinCold = 100; f.hrMaxSauna = 188; f.waterTemp = -2; f.saunaTemp = 130; f.settle = 3599; f.recHr[0] = 188; f.recHr[1] = 188; f.bbStart = 100; f.bbNow = 5; };
  for (const [label, tag] of [[a.S.ModeCold, "cold"], [a.S.ModeSauna, "sauna"]]) {
    a = go(label); a.wait(60); a.press("START"); a.press("START"); if (a.name() !== "SummaryView") throw new Error("no summary: " + a.name()); a.wait(10); a.shot(`summary ${tag}, countdown`); a.wait(55); a.shot(`summary ${tag}, save`); a.press("BACK"); a.shot(`summary ${tag}, BACK pressed once`);
    fill(a); a.shot(`summary ${tag}, largest values`);
  }
  // 1.6.2: the watch refused to save - "Nie zapisano: N" in place of "Zapisano: N"
  a = go(a.S.ModeCold); a.wait(60); a.press("START"); a.press("START"); a.wait(61); a.W.saveReturnsFalse = true; a.press("START"); a.W.saveReturnsFalse = false; if (a.name() !== "SummaryView") throw new Error("the summary must stay after a refused save: " + a.name());
  a.shot("summary cold, save refused"); fill(a); a.model().f.rec.f.failedCount = 40; a.shot("summary cold, save refused, largest values");
  for (const [combined, tag] of [[true, "one activity"], [false, "separate activities"]]) {
    a = go(a.S.ModeContrast, { rounds: 1, combined }); a.wait(60); a.press("START"); a.wait(20); a.press("START"); a.wait(60); a.press("START"); if (a.name() !== "SummaryView") a.press("START"); if (a.name() !== "SummaryView") throw new Error("no summary: " + a.name()); a.wait(10); a.shot(`summary session (${tag}), countdown`);
    fill(a); a.model().f.recHr[0] = null; a.model().f.recHr[1] = null; a.shot(`summary session (${tag}), countdown, largest values`); a.wait(55); fill(a); a.shot(`summary session (${tag}), largest values`);
    if (combined) { a.press("BACK"); a.shot("summary session, BACK pressed once"); }
  }
  // ---- statistics ----
  a = mk(); a.press("START"); a.pick(a.S.MenuStats); a.shot("stats, this season"); a.press("DOWN"); a.shot("stats, earlier season");
  a = mk({}, { storage: new Map() }); a.press("START"); a.pick(a.S.MenuStats); a.shot("stats, empty");
  // 1.6.2: totals in hours - the widest values a season can reach
  { const big = new Map([["cold", 9999], ["sauna", 9999], ["coldTime", 3599940], ["saunaTime", 3599940], ["longest", 35940], ["longestSauna", 35940]]);
    a = mk({}, { storage: new Map([["seasons", new Map([[2025, big], [2026, big]])]]) }); a.press("START"); a.pick(a.S.MenuStats); a.shot("stats, widest values"); }
  return shots;
}

if (require.main === module) {
  const out = {}; let n = 0;
  const SIZES = [218, 240, 260, 280, 360, 390, 416, 454, 466];
  const TOUCH = [[218, "vivoactive4s"], [260, "legacyherofirstavenger"], [360, "venu2s"], [390, "vivoactive5"], [416, "d2airx10"], [454, "venu3"]];
  const only = process.argv[2];
  for (const big of [false, true]) for (const lang of ["pol", "eng"]) {
    for (const w of SIZES) out[`${w} ${lang}${big ? " large" : ""}`] = () => run(w, lang, big);
    for (const [w, dev] of TOUCH) out[`${w} ${lang} touch${big ? " large" : ""}`] = () => run(w, lang, big, dev);
    for (const w of [218, 260, 454]) out[`${w} ${lang} F${big ? " large" : ""}`] = () => run(w, lang, big, undefined, "statute");
  }
  const res = {};
  for (const k of Object.keys(out)) { if (only && !only.split(",").some(o => o.startsWith("=") ? k === o.slice(1) : k.includes(o))) continue; if (process.env.STRESS_NOT && k.includes(process.env.STRESS_NOT)) continue; res[k] = out[k](); n += res[k].length; }
  fs.writeFileSync(process.env.STRESS_OUT || "/tmp/stress.json", JSON.stringify(res));
  console.log("stress walk:", Object.keys(res).length, "configurations,", n, "screens");
}
module.exports = { run };
