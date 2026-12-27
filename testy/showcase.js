// Walks the real app through every screen state and stores the draw commands.
// Each shot has a stable key (used by the manuals) and a Polish and English caption.
const fs = require("fs");
const { createWorld, build } = require("./emu.js");
const SRC = "/home/claude/Brrn/source", RES = "/home/claude/Brrn";
const WIDTHS = JSON.parse(fs.readFileSync(__dirname + "/widths.json", "utf8"));
const FONTS = { 466: { 0: 35, 1: 43, 2: 49, 3: 55, 4: 62, 5: 64, 6: 103, 7: 135, 8: 162 }, 280: { 0: 22, 1: 28, 2: 31, 3: 37, 4: 40, 5: 39, 6: 62, 7: 82, 8: 99 }, 218: { 0: 18, 1: 22, 2: 25, 3: 29, 4: 32, 5: 29, 6: 48, 7: 64, 8: 78 }, 240: { 0: 19, 1: 24, 2: 27, 3: 31, 4: 34, 5: 33, 6: 54, 7: 70, 8: 84 }, 260: { 0: 20, 1: 26, 2: 29, 3: 34, 4: 37, 5: 36, 6: 58, 7: 76, 8: 92 }, 360: { 0: 27, 1: 33, 2: 38, 3: 44, 4: 49, 5: 50, 6: 80, 7: 106, 8: 126 }, 390: { 0: 30, 1: 36, 2: 41, 3: 47, 4: 52, 5: 54, 6: 86, 7: 114, 8: 136 }, 416: { 0: 32, 1: 38, 2: 44, 3: 50, 4: 56, 5: 58, 6: 92, 7: 122, 8: 146 }, 454: { 0: 34, 1: 42, 2: 48, 3: 54, 4: 60, 5: 62, 6: 100, 7: 132, 8: 158 } };

function run(width, lang, amoled, device, big) {
  const shots = [];
  const mk = (props, extra) => {
    const st = new Map([["stats", new Map([["season", 2026], ["cold", 14], ["sauna", 9], ["coldTime", 2480], ["longest", 275], ["coldest", 1], ["streak", 5], ["lastWeek", Math.floor((1795284000 + 3600) / 86400 + 3) / 7 | 0]])], ["last", new Map([["wt", 3], ["st", 85], ["wtype", 1]])]]);
    let bbv = 64; const W = createWorld(Object.assign({ bb: () => bbv - Math.floor((W0.clock - 100000) / 600000), width, height: width, fonts: FONTS[width], widths: WIDTHS, lang, amoled, device, storage: st, epoch: Math.floor(1795284000 / 86400) * 86400 + 17 * 3600 + 18 * 60 - 3600 }, extra || {}));
    const W0 = W; const a = build(SRC, RES, W); props = Object.assign({ coldTarget: 180, saunaTarget: 720 }, big ? { bigText: true } : {}, props || {}); for (const k in props) W.props.set(k, props[k]); a.boot("BrrnApp"); a.model = () => a.W.app.f.flow.f.model;
    // the feeling after each phase (separate activities) is answered by default in the walk-through
    if (device) { const keyPress = a.press; a.press = k => { if (k === "MENU") throw new Error("touch watch walk-through pressed MENU"); keyPress(k === "UP" ? "SWIPE_DOWN" : k === "DOWN" ? "SWIPE_UP" : k); }; }
    { const rawPress = a.press; a.press = k => { rawPress(k); for (let n = 0; n < 3; n++) { const top = a.top(); const f = top && top.view && top.view.f; if (!f) break; if (f.title === a.S.TitleFeeling && a.model() && a.model().f.pendingSave === true) rawPress("START"); else if (!a.keepSaunaType && f.title === a.S.TitleSaunaType) rawPress("START"); else break; } }; } a.hr = 72; let hrSmooth = 72; W.hr = () => { hrSmooth += (a.hr - hrSmooth) * 0.06; return Math.round(hrSmooth + 2.2 * Math.sin(W.clock / 7000)); }; a.S = W.strings;
    a.wait = s => a.advance(s * 1000); a.shot = (key, pl, en) => shots.push(Object.assign({ key, label: lang === "eng" ? en : pl }, a.render()));
    a.pick = label => { for (let i = 0; i < 20; i++) { const v = a.top().view.f; if (v.items[v.focus][0] === label) { a.press("START"); return; } a.press("DOWN"); } throw new Error("no menu item " + label); };
    return a;
  };
  // --- cold plunge ---
  let a = mk(); a.shot("home", "Start", "Home"); a.press("START"); a.shot("menu", "Menu główne", "Main menu");
  a.pick(a.S.ModeCold); a.shot("q_water", "Temp. wody", "Water temperature"); a.press("START"); a.shot("q_type", "Akwen", "Water type"); a.press("START"); a.shot("ready_cold", "Gotowy: mors (szuka GPS)", "Ready: plunge (GPS search)");
  a.wait(10); a.hr = 96; a.press("START"); a.hr = 58; a.wait(107); a.shot("cold", "W wodzie", "In the water");
  a.press("BACK"); a.shot("cold_back", "Po 1. BACK", "After the 1st BACK"); a.wait(4);
  a.press("DOWN"); a.press("UP"); a.shot("dots", "Kropki stron (3 s po UP/DOWN)", "Page dots (3 s after UP/DOWN)"); a.wait(4);
  a.hr = 60; a.wait(152); a.shot("over", "Po celu: +czas", "Past the goal: +time");
  a.press("START"); a.shot("feel", "Samopoczucie", "Feeling"); a.press("START"); a.hr = 66; a.wait(61); a.shot("sum_save", "Podsumowanie: zapis", "Summary: save"); a.press("BACK"); a.shot("sum_back", "Podsumowanie: po 1. BACK", "Summary: after the 1st BACK"); a.press("START");
  // --- sauna ---
  a.pick(a.S.ModeSauna); a.shot("q_sauna", "Temp. sauny", "Sauna temperature"); a.keepSaunaType = true; a.press("START"); a.shot("q_stype", "Typ sauny", "Sauna type"); a.keepSaunaType = false; a.press("START"); a.shot("ready_busy", "Gotowy: trwa zapis poprzedniej", "Ready: previous one being saved"); a.wait(3); a.shot("ready_sauna", "Gotowy: sauna", "Ready: sauna");
  a.hr = 112; a.press("START"); a.wait(512); a.shot("sauna", "W saunie", "In the sauna");
  // --- temperature skipped: the watch's own reading ---
  let b = mk({}, { histTemp: 17.6 }); b.press("START"); b.pick(b.S.ModeCold); b.press("BACK"); b.press("START"); b.wait(9); b.hr = 61; b.press("START"); b.wait(75); b.shot("cold_watch", "Temp. pominięta: odczyt zegarka (~)", "Temp. skipped: watch reading (~)");
  b = mk({ coldTarget: 0 }); b.press("START"); b.pick(b.S.ModeCold); b.press("BACK"); b.press("BACK"); b.wait(9); b.hr = 63; b.press("START"); b.wait(141); b.shot("cold_nogoal", "Bez celu i bez temperatury", "No goal, no temperature");
  // --- contrast with every optional alert ---
  a = mk({ breath: 30, saunaLimit: 900, rounds: 3 }); a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); a.press("START"); a.shot("ready_contrast", "Gotowy: sesja", "Ready: session");
  a.hr = 118; a.press("START"); a.wait(724); a.hr = 138; a.press("START"); a.wait(1); a.shot("trans_busy", "Przejście: trwa zapis", "Transition: saving"); a.hr = 96; a.wait(47); a.shot("trans", "Przejście", "Transition");
  a.press("BACK"); a.shot("trans_back", "Przejście: po 1. BACK", "Transition: after the 1st BACK"); a.wait(4);
  a.hr = 124; a.press("START"); a.wait(22); a.shot("breath", "Prowadzenie oddechu (opcja)", "Breathing guide (option)"); a.hr = 64; a.wait(54); a.shot("round", "Sesja: runda", "Session: round");
  a.press("DOWN"); a.wait(4); a.shot("page_time", "Strona 2: czas", "Page 2: time"); a.press("DOWN"); a.wait(4); a.shot("page_sofar", "Strona 3: sesja", "Page 3: session"); a.press("DOWN"); a.wait(4); a.shot("page_body", "Strona 4: ciało", "Page 4: body"); a.press("DOWN"); a.wait(96);
  a.press("START"); a.wait(40); a.hr = 152; a.press("START"); a.wait(904); a.shot("limit", "Alarm limitu (opcja)", "Limit alarm (option)");
  a.press("START"); a.wait(30); a.press("START"); a.hr = 54; a.wait(170); a.press("START"); a.wait(30); a.hr = 130; a.press("START"); a.wait(600); a.press("START"); a.wait(30); a.press("START"); a.hr = 60; a.wait(160); a.hr = 61; a.press("START");
  a.hr = 92; a.wait(61); a.shot("sum_done", "Podsumowanie: już zapisane", "Summary: already saved"); a.press("START");
  a.pick(a.S.MenuStats); a.shot("stats", "Statystyki sezonu", "Season stats"); a.press("BACK"); a.pick(a.S.MenuSettings); a.shot("settings", "Ustawienia", "Settings");
  return shots;
}
const out = {};
for (const w of [218, 240, 260, 280, 360, 390, 416, 454, 466]) out[w] = run(w, "pol", w >= 300);
out.eng = run(260, "eng", false);
// touch watches (no UP / DOWN buttons): smallest screen in Polish, AMOLED in English
out.va4s = run(218, "pol", false, "vivoactive4s");
out.va5en = run(390, "eng", true, "vivoactive5");
out.venu2s = run(360, "pol", true, "venu2s");
out.venu3en = run(454, "eng", true, "venu3");
out.legacy = run(260, "eng", false, "legacyherofirstavenger");
out.d2airx10 = run(416, "pol", true, "d2airx10");
// the same sixteen walks with the setting "large text" (keys end in B)
const CONFIGS = [[218, "pol", false], [240, "pol", false], [260, "pol", false], [280, "pol", false], [360, "pol", true], [390, "pol", true], [416, "pol", true], [454, "pol", true], [466, "pol", true]];
for (const [w, lang, amoled] of CONFIGS) out[w + "B"] = run(w, lang, amoled, undefined, true);
out.engB = run(260, "eng", false, undefined, true);
out.va4sB = run(218, "pol", false, "vivoactive4s", true);
out.va5enB = run(390, "eng", true, "vivoactive5", true);
out.venu2sB = run(360, "pol", true, "venu2s", true);
out.venu3enB = run(454, "eng", true, "venu3", true);
out.legacyB = run(260, "eng", false, "legacyherofirstavenger", true);
out.d2airx10B = run(416, "pol", true, "d2airx10", true);
fs.writeFileSync(__dirname + "/shots.json", JSON.stringify(out));
console.log("captured", out[260].length, "screens x", Object.keys(out).length, "configurations");
