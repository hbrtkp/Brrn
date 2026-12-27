const fs = require("fs");
const { createWorld, build, MObj, F } = require("./emu.js");
const SRC = process.env.KSRC || "/home/claude/Brrn/source", RES = "/home/claude/Brrn";
const WIDTHS = fs.existsSync(__dirname + "/widths.json") ? JSON.parse(fs.readFileSync(__dirname + "/widths.json", "utf8")) : null;
const FONTS = { 466: { 0: 35, 1: 43, 2: 49, 3: 55, 4: 62, 5: 64, 6: 103, 7: 135, 8: 162 }, 280: { 0: 22, 1: 28, 2: 31, 3: 37, 4: 40, 5: 39, 6: 62, 7: 82, 8: 99 }, 218: { 0: 18, 1: 22, 2: 25, 3: 29, 4: 32, 5: 29, 6: 48, 7: 64, 8: 78 }, 240: { 0: 19, 1: 24, 2: 27, 3: 31, 4: 34, 5: 33, 6: 54, 7: 70, 8: 84 }, 260: { 0: 20, 1: 26, 2: 29, 3: 34, 4: 37, 5: 36, 6: 58, 7: 76, 8: 92 }, 360: { 0: 27, 1: 33, 2: 38, 3: 44, 4: 49, 5: 50, 6: 80, 7: 106, 8: 126 }, 390: { 0: 30, 1: 36, 2: 41, 3: 47, 4: 52, 5: 54, 6: 86, 7: 114, 8: 136 }, 416: { 0: 32, 1: 38, 2: 44, 3: 50, 4: 56, 5: 58, 6: 92, 7: 122, 8: 146 }, 454: { 0: 34, 1: 42, 2: 48, 3: 54, 4: 60, 5: 62, 6: 100, 7: 132, 8: 158 } };

const results = []; let current = "";
const called = new Set();
// KFAST=1 (used by the mutation test): stop at the first failing check - one failure is enough to call a planted bug "caught".
function ok(cond, msg) { results.push({ test: current, ok: !!cond, msg }); if (!cond) { console.log(`   FAIL  ${current}: ${msg}`); if (process.env.KFAST) { console.log("TOTAL: 0 passed, 1 failed (stopped at the first failure)"); process.exit(1); } } }
function eq(a, b, msg) { ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (got ${JSON.stringify(a)}, expected ${JSON.stringify(b)})`); }
function near(a, b, tol, msg) { ok(typeof a === "number" && Math.abs(a - b) <= tol, `${msg} (got ${a}, expected ${b}±${tol})`); }

// Scenario timings were written for a 3:00 plunge goal and a 12:00 sauna goal; the app's
// real defaults (10:00 / 15:00) are checked separately. raw = true keeps the app defaults.
function start(opts, props, raw) {
  if (!raw) props = Object.assign({ coldTarget: 180, saunaTarget: 720 }, props || {});
  const size = (opts && opts.width) || 260;
  const W = createWorld(Object.assign({ widths: WIDTHS, fonts: FONTS[size], height: size }, opts || {}));
  const a = build(SRC, RES, W);
  for (const k in (props || {})) { if (!W.props.has(k)) throw new Error("unknown property " + k); W.props.set(k, props[k]); }
  if (opts && opts.beforeBoot) opts.beforeBoot(a, W);      // faults that must be in place before the app starts
  a.boot("BrrnApp");
  // The feeling question after each phase (separate activities) is answered with its default (4)
  // unless a test asks for it explicitly: a.askFeeling = true keeps the question on screen.
  const rawPress = a.press;
  // Questions that most scenarios do not care about are answered with their default:
  //  - the feeling after each phase (separate activities)   -> a.askFeeling = true keeps it on screen
  //  - the sauna type (sauna mode: before the session; session: before every sauna) -> a.askSaunaType = true keeps it
  a.press = k => { rawPress(k); for (let n = 0; n < 3; n++) { const top = a.top(); const f = top && top.view && top.view.f; if (!f) break;
      if (!a.askFeeling && f.title === a.S.TitleFeeling && a.model() && a.model().f.pendingSave === true) rawPress("START");
      else if (!a.askSaunaType && f.title === a.S.TitleSaunaType) rawPress("START");
      else break; } };
  a.hr = { v: 70 }; if (!(opts && opts.hr)) W.hr = () => a.hr.v;
  a.texts = () => { const r = a.render(); return r.menu ? r.items.map(i => i.label) : r.ops.filter(o => o.op === "text").map(o => o.text); };
  a.has = t => a.texts().some(x => x.includes(t));
  a.wait = (s, step) => a.advance(s * 1000, step);
  a.menu = () => a.top().view.f;                                   // the app's own list menu
  a.pick = label => { const n = a.menu().items.length; for (let i = 0; i < n; i++) { if (a.menu().items[a.menu().focus][0] === label) { a.press("START"); return; } a.press("DOWN"); } throw new Error("menu item not found: " + label); };
  const rawTop = a.topName; a.topName = () => { const t = a.top(); return (t && t.view.cls && t.view.cls.name === "ListMenuView") ? "Menu:" + t.view.f.title : rawTop(); };
  a.model = () => a.W.app.f.flow.f.model;
  a.state = () => a.model() ? a.model().f.state : null;
  a.S = W.strings;
  return a;
}
// common paths ---------------------------------------------------------------
function toReady(a, mode, waterDelta, typeIndex) {
  a.press("START");                                   // home -> menu
  a.pick(mode === "cold" ? a.S.ModeCold : mode === "sauna" ? a.S.ModeSauna : a.S.ModeContrast);
  if (mode !== "sauna") { for (let i = 0; i < Math.abs(waterDelta || 0); i++) a.press(waterDelta > 0 ? "UP" : "DOWN"); a.press("START");
    if (a.topName() !== "NumPickerView" || !a.has(a.S.TitleWaterType)) throw new Error("water type screen expected, got " + a.topName()); for (let i = 0; i < (typeIndex || 0); i++) a.press("DOWN"); a.press("START"); }
  if (mode !== "cold") a.press("START");              // sauna temperature: keep the default
}
function toReadyFromMenu(a, mode) { a.pick({ cold: a.S.ModeCold, sauna: a.S.ModeSauna, contrast: a.S.ModeContrast }[mode]); if (mode !== "sauna") { a.press("START"); a.press("START"); } if (mode !== "cold") a.press("START"); }
function toReadyFromMenu2(a) { a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); if (a.top().view.f && a.top().view.f.title === a.S.TitleSaunaT) a.press("START"); }   // home -> session "ready"
function finishSummary(a, feeling) { if (feeling === null) a.press("BACK"); else { for (let i = 4; i < feeling; i++) a.press("UP"); for (let i = 4; i > feeling; i--) a.press("DOWN"); a.press("START"); } }
function cleanState(a, where) {
  ok(a.W.session === null, `${where}: no recording left open`);
  ok(a.W.timers.every(t => !t.running), `${where}: no timer left running`);
  ok(!a.W.gps.on, `${where}: GPS switched off`);
  eq(a.W.sensors, [], `${where}: heart-rate sensor released`);
  ok(a.W.beatCb === null, `${where}: beat-to-beat listener unregistered`);
  ok(a.W.lightOn !== true, `${where}: backlight not left on`);
}
const T = {};

T["1. Morsowanie: pełna sesja, zapis, pola FIT, statystyki"] = () => {
  const a = start();
  eq(a.topName(), "HomeView", "starts on the home screen");
  toReady(a, "cold", -2, 3);                    // 4 -> 2 °C; list starts at "Jezioro", 3 x DOWN = "Przerębel"
  eq(a.topName(), "SessionView", "session screen opened"); eq(a.state(), 0, "state READY");
  ok(a.W.gps.on, "GPS on while waiting to enter the water"); ok(a.has("GPS..."), "shows GPS search");
  a.wait(10); ok(a.has("GPS OK"), "shows GPS fix");
  a.hr.v = 95; a.press("START"); eq(a.state(), 1, "state PHASE after START");
  ok(a.W.session && a.W.session.recording, "recording started"); eq(a.W.session.name, "Morsowanie", "activity name");
  a.wait(15); a.hr.v = 118; a.wait(15); a.hr.v = 100; a.wait(20); a.hr.v = 62; a.wait(150);     // 200 s in the water
  ok(!a.W.gps.on, "GPS switched off after the first seconds"); ok(a.W.session.gpsPoints >= 1 && a.W.session.gpsPoints <= 5, `only a few GPS records (${a.W.session.gpsPoints}), enough for the map point`);
  ok(a.has("+0:20"), "shows time over the 3:00 goal"); ok(a.has("3:20"), "timer shows 3:20");
  a.press("START"); eq(a.state(), 3, "state DONE"); eq(a.topName(), "NumPickerView", "feeling picker shown");
  ok(a.W.session && !a.W.session.recording, "recording paused, waiting for save/discard");
  finishSummary(a, 5); eq(a.topName(), "SummaryView", "summary shown");
  a.hr.v = 75; a.wait(61); ok(a.texts().includes("75"), "heart rate 60 s after leaving shown as a value (75)");
  ok(a.texts().some(t => /^0:3[0-3]$/.test(t)), "summary shows the settle time"); { const rows = a.render().ops.filter(o => o.op === "text" && o.font === "FRow"); eq([new Set(rows.filter(o => (o.just & 3) === 2).map(o => o.x)).size, new Set(rows.filter(o => (o.just & 3) === 0).map(o => o.x)).size], [1, 1], "summary rows share one left and one right edge"); ok(rows.filter(o => (o.just & 3) === 2).every(o => /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(o.text)), "summary labels capitalised"); } ok(a.has(a.S.SumHrMin) && !a.has(a.S.SumHr), "cold-only summary shows 'HR min', not 'min/max'"); ok(a.texts().includes("62"), "summary shows the lowest HR");
  a.press("START"); eq(a.topName(), "Menu:" + a.S.AppName, "back at the main menu");
  eq(a.W.saved.length, 1, "one activity saved"); const s = a.W.saved[0];
  eq(s.name, "Morsowanie", "saved name"); near(s.timerSec, 200, 1, "timer time"); eq(s.fields.water_temp, 2, "FIT water temperature");
  eq(s.fields.water_type, "Przerębel", "FIT water type"); eq(s.fields.hr_min, 62, "FIT min HR"); eq(s.fields.feeling, 5, "FIT feeling");
  near(s.fields.settle_time, 31, 2, "FIT settle time (10 bpm below the early peak)"); ok(s.gpsPoints > 0, "activity has a GPS position");
  const st = a.W.storage.get("seasons").get(2026); eq([st.get("cold"), st.get("sauna"), st.get("longest"), st.get("longestSauna")], [1, 0, s.timerSec, 0], "season stats");
  const kinds = a.W.vibes.map(v => v.kind); eq(kinds, ["short", "double", "short"], "vibrations: start, goal, end");
  cleanState(a, "after save"); eq(a.W.warnings, [], "no API misuse warnings");
  a.press("BACK"); a.press("BACK"); ok(a.W.exited, "BACK from menu and home exits the app"); a.stop();
};

T["2. Sauna: pomiń samopoczucie, odrzuć aktywność"] = () => {
  const a = start(); toReady(a, "sauna");
  ok(!a.W.gps.on, "no GPS for sauna"); a.hr.v = 110; a.press("START"); a.wait(100); a.hr.v = 131; a.wait(20); a.press("START");
  finishSummary(a, null); eq(a.topName(), "SummaryView", "summary after skipping the feeling question");
  ok(a.has(a.S.SumSave), "offers save"); a.press("BACK"); ok(a.has(a.S.SumDiscardConfirm), "first BACK asks for confirmation"); eq(a.topName(), "SummaryView", "still on summary");
  a.wait(5); ok(!a.has(a.S.SumDiscardConfirm), "confirmation expires"); a.press("BACK"); a.press("BACK");
  eq(a.topName(), "Menu:" + a.S.AppName, "back at the menu"); eq(a.W.saved.length, 0, "nothing saved"); eq(a.W.discarded.length, 1, "one activity discarded");
  ok(!a.W.storage.has("stats"), "stats untouched after discard"); cleanState(a, "after discard"); eq(a.W.warnings, [], "no warnings");
};

T["3. Sesja, osobne aktywności: 3 rundy = 6 zapisów"] = () => {
  const a = start(); toReady(a, "contrast");
  ok(!a.W.gps.on, "no GPS before the first sauna"); eq(a.model().f.plan.length, 6, "plan has 6 phases");
  const durs = [300, 60, 280, 70, 260, 80];
  for (let i = 0; i < 6; i++) {
    a.press("START"); eq(a.state(), 1, `phase ${i + 1} started`); a.hr.v = i % 2 ? 60 + i : 120 + i; a.wait(durs[i]);
    ok(a.has(`${a.S.LblRound} ${Math.floor(i / 2) + 1} / 3`), `round label in phase ${i + 1}`);
    a.press("START");
    if (i < 5) { eq(a.state(), 2, `transition after phase ${i + 1}`); a.wait(1); ok(a.has(a.S.HintSaving), "shows 'saving' right after a save");
      if (i % 2 === 0) ok(a.W.gps.on, "GPS on while walking to the water"); a.wait(30); ok(a.has("0:31"), "transition timer runs"); }
  }
  eq(a.state(), 3, "done after the last phase");
  ok(a.has(a.S.SumDone), "summary offers 'done' (everything already saved)"); ok(a.texts().some(t => t.includes("6")), "summary shows 6 saved activities");
  a.press("BACK"); eq(a.topName(), "Menu:" + a.S.AppName, "BACK on the summary just closes it");
  eq(a.W.saved.map(s => s.name), ["Sauna", "Morsowanie", "Sauna", "Morsowanie", "Sauna", "Morsowanie"], "saved activities in order");
  eq(a.W.saved.map(s => s.timerSec), durs, "each activity has only its own phase time");
  ok(a.W.saved.filter(s => s.name.startsWith("Morsowanie")).every(s => s.gpsPoints > 0), "every cold plunge has a GPS position");
  ok(a.W.saved.filter(s => s.name.startsWith("Sauna")).every(s => s.fields.sauna_temp === 85 && s.fields.water_temp === undefined), "sauna activities carry the sauna temperature only");
  const st = a.W.storage.get("seasons").get(2026); eq([st.get("cold"), st.get("sauna"), st.get("coldTime"), st.get("saunaTime"), st.get("longest"), st.get("longestSauna")], [1, 1, 210, 840, 80, 300], "a session counts as one entry each; times and records from every phase");
  cleanState(a, "after contrast"); eq(a.W.warnings, [], "no warnings (e.g. recording restarted too soon after a save)");
};

T["4. Sesja jako 1 aktywność: okrążenia i sumy"] = () => {
  const a = start({}, { combined: true, rounds: 2 }); toReady(a, "contrast");
  const durs = [200, 50, 180, 40];
  for (let i = 0; i < 4; i++) { a.press("START"); a.hr.v = i % 2 ? 58 : 125; a.wait(durs[i]); a.press("START"); if (i < 3) { eq(a.state(), 2, "transition"); ok(!a.has(a.S.HintSaving), "no 'saving' pause in combined mode"); a.wait(25); } }
  eq(a.W.saved.length, 0, "nothing saved before the summary"); finishSummary(a, 3); ok(a.has(a.S.SumSave), "summary offers save"); a.press("START");
  eq(a.W.saved.length, 1, "one combined activity"); const s = a.W.saved[0];
  eq([s.name, s.laps, s.timerSec], ["Sauna", 4, 470], "name, laps (one per phase), timer without transitions");
  eq([s.fields.rounds, s.fields.cold_time, s.fields.sauna_time, s.fields.water_temp, s.fields.sauna_temp, s.fields.feeling, s.fields.hr_min], [2, 90, 380, 4, 85, 3, 58], "FIT fields of the combined activity");
  ok(a.W.saved[0].fields.settle_time === undefined || a.W.saved[0].fields.settle_time > 0, "settle time field valid");
  cleanState(a, "after combined"); eq(a.W.warnings, [], "no warnings");
};

T["4b. Limit 32 bajtów na pola FIT, obcinanie długiej nazwy akwenu"] = () => {
  for (const combined of [false, true]) { const a = start({}, { combined, rounds: 1 }); a.S.WT0 = "Jezioro Żółtościenne Śródleśne"; toReady(a, "contrast"); a.press("START"); a.wait(10); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); finishSummary(a, 4); a.press("START");
    const s = a.W.saved.find(x => x.fields.water_type !== undefined); ok(!!s, `${combined ? "combined" : "separate"}: water type stored`); ok(Buffer.byteLength(s.fields.water_type, "utf8") <= 15, `${combined ? "combined" : "separate"}: long name cut to 15 bytes ("${s.fields.water_type}")`); eq(a.W.warnings, [], "no warnings"); }
  const a = start({}, { coldTarget: 0 }); toReady(a, "cold"); a.press("START"); a.wait(30); ok(!a.render().ops.some(o => o.op === "arc"), "no goal: no progress arc"); ok(a.render().ops.filter(o => o.op === "poly").length === 2, "no goal: no arrow on the ring (only heart + drop)"); ok(a.render().ops.some(o => o.op === "text" && o.font === "FIcoM" && o.text === "m"), "phase symbol comes from the icon font");
  const b = start(); toReady(b, "contrast"); const left = () => b.model().f.plan && require("./emu.js") && b.W.invokeMethod({ self: b.model(), name: "roundsLeft" }, []);
  b.press("START"); eq(left(), 2, "round 1 sauna: 2 rounds not started"); b.wait(5); b.press("START"); eq(left(), 2, "walking to the water in round 1: still 2"); b.wait(4); b.press("START"); b.wait(5); b.press("START"); eq(left(), 2, "before round 2: 2 (it has not started)"); b.wait(4); b.press("START"); eq(left(), 1, "round 2 sauna: 1 left");
};

T["4c. Pominięte temperatury: odczyt z zegarka, pola FIT, zapamiętane wartości"] = () => {
  // water temperature skipped, the watch reports 17.6 °C through its sensor history
  let a = start({ histTemp: 17.6 }); a.press("START"); a.pick(a.S.ModeCold); a.press("BACK"); a.press("START"); a.press("START"); a.wait(10);
  eq(a.model().f.waterTemp, null, "skipped temperature stays unknown");  ok(a.has("~18°C"), "phase screen shows the watch's reading marked with ~"); a.wait(20); a.press("START"); finishSummary(a, 4);
  ok(!a.has(a.S.SumWater), "summary has no water-temperature row"); a.press("START");
  ok(a.W.saved[0].fields.water_temp === undefined, "no water temperature written to the activity"); eq(a.W.saved[0].fields.water_type, a.S.WT1, "water type still stored");
  eq(a.W.storage.get("last").get("wt"), 4, "remembered default is kept");
  // direct sensor value wins over the history; no reading at all -> heart rate only
  a = start({ sensorTemp: 21.2, histTemp: 5 }); toReady(a, "sauna"); a.press("START"); a.wait(5); ok(a.has("85°C"), "entered sauna temperature shown as entered");
  a = start({ sensorTemp: 21.2, histTemp: 5 }); a.press("START"); a.pick(a.S.ModeSauna); a.press("BACK"); a.press("START"); a.wait(6); ok(a.has("~21°C"), "sensor reading used when the sauna temperature was skipped");
  a = start(); a.press("START"); a.pick(a.S.ModeContrast); a.press("BACK"); a.press("BACK"); a.press("BACK"); eq(a.state(), 0, "all three questions skipped"); a.press("START"); a.wait(5);
  ok(!a.texts().some(t => t.includes("°")), "no temperature at all when nothing was entered and the watch has no reading"); ok(a.texts().includes("70"), "heart rate still shown");
  a.press("START"); a.wait(4); a.press("START"); a.wait(5); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); a.press("START"); ok(a.W.saved.every(s => s.fields.water_temp === undefined && s.fields.sauna_temp === undefined && s.fields.water_type === undefined), "nothing unknown is written"); eq(a.W.warnings, [], "no warnings");
  // remembered values are suggested next time
  const storage = new Map(); a = start({ storage }); a.press("START"); a.pick(a.S.ModeContrast); a.press("UP"); a.press("UP"); a.press("START"); a.press("DOWN"); a.press("START"); a.press("UP"); a.press("START");
  eq([a.model().f.waterTemp, a.model().f.waterTypeName, a.model().f.saunaTemp], [6, a.S.WT2, 86], "values entered (sauna: one step = 1 °C)");
  a = start({ storage }); a.press("START"); a.pick(a.S.ModeContrast); ok(a.texts().includes("6"), "water temperature suggested from last time"); a.press("START"); ok(a.has(a.S.WT2), "water type suggested from last time"); a.press("START"); ok(a.texts().includes("86"), "sauna temperature suggested from last time");
  // three-digit heart rate and three-digit temperature fit next to each other
  a = start({ units: "statute" }); toReady(a, "sauna"); a.hr.v = 188; a.press("START"); a.wait(5); const ops = a.render().ops.filter(o => o.op === "text"); const hr = ops.find(o => o.text === "188"), tp = ops.find(o => o.text.includes("°F"));
  ok(hr && tp && hr.x + hr.w < tp.x - 20, "188 bpm and 180°F do not touch"); ok(hr.x > a.W.width * 0.15 && tp.x + tp.w < a.W.width * 0.85, "the group sits in the middle, away from the ring");
};

T["4d. Zmienność tętna: odstępy między uderzeniami, RMSSD, zapis, brak danych"] = () => {
  // known intervals: differences are +40, -60, +40, -60 ... -> RMSSD = sqrt((1600 + 3600) / 2) = 50.99 -> 50
  let n = 0; let a = start({ beats: () => [(n++ % 2) ? 1040 : 1000, (n++ % 2) ? 980 : 1040].slice(0, 1) });
  let seq = [1000, 1040, 980]; let i = 0; a.W.beats = () => [seq[i++ % 3]];          // 1000,1040,980,1000,... diffs 40,60,20
  toReady(a, "cold"); a.wait(3); a.press("START"); a.wait(30);
  eq(a.model().f.hrvMs, Math.trunc(Math.sqrt((1600 + 3600 + 400) / 3)), "RMSSD computed from the beat intervals");
  ok(!a.texts().some(x => x.endsWith(" ms")), "main page shows the heart-rate line, not the variability");
  a.press("DOWN"); ok(a.has(a.S.LblHrv) && a.texts().includes("43 ms"), "variability on the time page"); a.press("START"); finishSummary(a, 4); a.press("START");
  eq(a.W.saved[0].fields.hrv_avg, 43, "average variability saved with the activity"); ok(a.W.saved[0].hrvSamples >= 20, "per-second variability recorded for the graph"); cleanState(a, "after HRV session");
  // artefacts are ignored: impossible intervals and big jumps do not blow up the value
  seq = [1000, 1040, 5000, 980, 200, 1000, 1700]; i = 0; a = start({ beats: () => [seq[i++ % 7]] }); toReady(a, "cold"); a.press("START"); a.wait(40); ok(a.model().f.hrvMs !== null && a.model().f.hrvMs < 80, "artefacts filtered (value " + a.model().f.hrvMs + " ms)");
  ok(a.model().f.rr.length <= 40, "interval buffer is bounded");
  // the watch delivers nothing (typical for the wrist sensor on some firmware): no bars, nothing saved, no crash
  a = start({ beats: () => null }); toReady(a, "cold"); a.press("START"); a.wait(40); ok(a.model().f.hrvMs === null, "no variability without beat data");
  a.press("DOWN"); ok(a.has("--"), "time page shows -- for variability"); a.press("START"); finishSummary(a, 4); a.press("START"); ok(a.W.saved[0].fields.hrv_avg === undefined && a.W.saved[0].hrvSamples === 0, "no variability written when there was no data");
  // a watch without this API at all
  a = start({ beatsApi: false }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.render(); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.render(); eq(a.W.warnings, [], "runs on a watch without beat-to-beat data");
  // contrast: the phase bar sits under the round number, bars under the goal
  a = start(); toReady(a, "contrast"); a.press("START"); a.wait(30); const ops = a.render().ops; const round = ops.find(o => o.op === "text" && o.text.startsWith(a.S.LblRound)); const strip = ops.filter(o => o.op === "rect" && o.y < a.W.height * 0.3);
  ok(strip.length >= 6 && strip.every(o => o.y > round.y), "phase bar is directly under the round number");
};

T["4e. Oddech, stres, Body Battery: strona ORGANIZM, podsumowanie, zapis"] = () => {
  let bb = 62, st = 28, rs = 13;
  let a = start({ bb: () => bb, stress: () => st, resp: () => rs }); toReady(a, "cold"); a.press("START"); a.wait(30);
  a.press("UP"); ok(a.has(a.S.LblBody), "UP from the main page opens the 4th page (body)"); ok(a.texts().includes("13" + a.S.UPerMin) && a.texts().includes("28") && a.texts().includes("62"), "breathing, stress and Body Battery shown");
  st = 61; rs = 22; bb = 60; a.wait(10); ok(a.texts().includes("22" + a.S.UPerMin) && a.texts().includes("61"), "values refresh"); ok(a.texts().includes("62 → 60"), "Body Battery shows before → now once it changed");
  a.press("DOWN"); ok(!a.has(a.S.LblBody) && a.texts().some(t => /^\d:\d\d$/.test(t)), "DOWN returns to the main page (4 pages wrap around)");
  a.press("DOWN"); a.press("DOWN"); a.press("DOWN"); ok(a.has(a.S.LblBody), "three more DOWN reach the body page");
  a.press("START"); bb = 57; finishSummary(a, 4); a.wait(5); ok(a.has(a.S.LblBB) && a.texts().includes("62 → 57"), "summary shows Body Battery before → after"); a.press("START");
  const s = a.W.saved[0]; eq([s.fields.bb_start, s.fields.bb_end], [62, 57], "Body Battery before and after saved"); ok(Object.keys(s.fields).length <= 16, "at most 16 developer fields");
  ok(s.recSamples.respiration >= 30 && s.recSamples.stress >= 30, "breathing and stress recorded every second for the graphs"); eq(a.W.warnings, [], "no warnings");
  // the watch reports nothing: page shows --, nothing is written, summary has no Body Battery row
  a = start({ bb: null, stress: () => null, resp: () => null }); toReady(a, "sauna"); a.press("START"); a.wait(20); a.press("UP"); eq(a.texts().filter(t => t === "--").length, 3, "missing values shown as --"); a.press("START"); finishSummary(a, 4);
  ok(!a.has(a.S.LblBB), "no Body Battery row without data"); a.press("START"); const f = a.W.saved[0].fields; ok(f.bb_start === undefined && f.bb_end === undefined && !a.W.saved[0].recSamples.respiration && !a.W.saved[0].recSamples.stress, "nothing written without data");
  // stress only through the history API; out-of-range values are ignored
  a = start({ stress: null, histStress: () => 44, resp: () => 250 }); toReady(a, "cold"); a.press("START"); a.wait(12); a.press("UP"); ok(a.texts().includes("44"), "stress read from the history when the live value is missing"); a.press("START"); finishSummary(a, 4); a.press("START");
  ok(!a.W.saved[0].recSamples.respiration && a.W.saved[0].recSamples.stress >= 5, "impossible breathing value not written, stress is");
  // contrast, separate activities: every activity gets its own Body Battery pair; combined stays within 32 bytes
  bb = 70; a = start({ bb: () => bb }, { rounds: 1 }); toReady(a, "contrast"); a.press("START"); a.wait(20); bb = 66; a.press("START"); a.wait(5); a.press("START"); a.wait(20); bb = 63; a.press("START");
  ok(a.texts().includes("70 → 63") && a.has(a.S.SumTemps) && a.texts().includes("4°C / 85°C"), "contrast summary: Body Battery row and one shared temperature row"); a.press("START"); eq(a.W.saved.map(x => [x.fields.bb_start, x.fields.bb_end]), [[70, 66], [70, 63]], "Body Battery per activity");
  a = start({}, { combined: true, rounds: 2 }); a.S.WT1 = "Jezioro Żółtościenne"; toReady(a, "contrast"); for (let i = 0; i < 4; i++) { a.press("START"); a.wait(15); a.press("START"); a.wait(4); } finishSummary(a, 4); a.press("START"); eq(a.W.saved.length, 1, "combined activity with all fields fits the 32-byte limit"); ok(Buffer.byteLength(a.W.saved[0].fields.water_type, "utf8") <= 15, "water type cut to 15 bytes");
};

T["4f. Pierścień po celu, wykres tętna, metryki zegarka, pogoda, podświetlenie"] = () => {
  const GREEN = 0x55FF55, ICE = 0x55AAFF;
  // ring: first lap, second lap in green, then all green
  let a = start({}, { coldTarget: 100 }); toReady(a, "cold"); a.press("START"); a.wait(50); let o = a.render().ops;
  let arcs = o.filter(x => x.op === "arc" && x.r > 100); eq([arcs.length, arcs[0].color, Math.round((90 - arcs[0].e + 360) % 360)], [1, ICE, 180], "half-way: one arc in the phase colour, 180 degrees"); ok(o.some(x => x.op === "poly" && x.color === ICE && x.pts.length === 3 && x.pts.every(p => Math.hypot(p[0] - 130, p[1] - 130) > 110)), "arrow at the tip of the arc");
  a.wait(75); o = a.render().ops; arcs = o.filter(x => x.op === "arc" && x.r > 100); ok(o.some(x => x.op === "circle" && x.r > 100 && x.color === ICE), "past the goal: the ring stays full in the phase colour"); eq([arcs.length, arcs[0].color, Math.round((90 - arcs[0].e + 360) % 360)], [1, GREEN, 90], "25% over: a green second lap of 90 degrees");
  ok(a.has("+0:25"), "overtime shown next to the goal"); a.wait(80); o = a.render().ops; ok(o.some(x => x.op === "circle" && x.r > 100 && x.color === GREEN) && !o.some(x => x.op === "arc" && x.r > 100), "twice the goal: the whole ring is green");
  // heart-rate line: coloured by percent of max HR (175 in the test profile), white dot = now
  let hrv = 80; a = start({ hr: () => hrv }); toReady(a, "sauna"); a.press("START"); a.wait(20); hrv = 100; a.wait(20); hrv = 118; a.wait(20); hrv = 135; a.wait(20); hrv = 150; a.wait(20); o = a.render().ops;
  const lines = o.filter(x => x.op === "line" && x.pen >= 2 && x.p[1] > 150); eq([...new Set(lines.map(x => x.color))].sort(), [0x00AAFF, 0x00FF00, 0xFFFF00, 0xFFAA00, 0xFF0000].sort(), "the line passes through all five colours as the heart rate rises");
  ok(lines.length >= 20 && lines.every((x, i) => x.p[0] < x.p[2] && (i === 0 || (x.p[0] === lines[i - 1].p[2] && x.p[1] === lines[i - 1].p[3]))), "one continuous line from left to right"); ok(lines[lines.length - 1].p[3] < lines[0].p[1], "higher heart rate is drawn higher"); ok(o.some(x => x.op === "disc" && x.color === 0xFFFFFF && Math.abs(x.x - lines[lines.length - 1].p[2]) < 1), "white dot marks now");
  const colsBefore = a.model().f.hrCols.length; a.wait(600); ok(a.model().f.hrCols.length < 48 && a.model().f.colSec > 2, `chart compresses when full (${colsBefore} -> ${a.model().f.hrCols.length} points, ${a.model().f.colSec} s each)`); a.render();
  a = start({ zones: null, hr: () => null }); toReady(a, "cold"); a.press("START"); a.wait(30); ok(!a.render().ops.some(x => x.op === "line" && x.pen >= 2 && x.p[1] > 150), "no line without heart rate"); eq(a.model().f.maxHr, 180, "no profile: maximum heart rate falls back to 180");
  // sources: activity monitor first, sensor history as a fallback; the app must not touch the Complications module
  a = start({ comp: { 22: 41, 23: 66, 36: 15.4 }, stress: () => 37, resp: () => 16, bb: () => 58 }); toReady(a, "cold"); a.press("START"); a.wait(10); a.press("UP"); ok(a.texts().includes("16" + a.S.UPerMin) && a.texts().includes("37") && a.texts().includes("58"), "breathing and stress from the activity monitor, Body Battery from the history");
  ok(!fs.readdirSync(SRC).some(f => f.endsWith(".mc") && /Complications\./.test(fs.readFileSync(SRC + "/" + f, "utf8"))) && !fs.readFileSync(RES + "/manifest.xml", "utf8").includes("Complication"), "no use of the Complications module or its permission (invalid for watch-app)");
  a = start({ comp: null, weather: null, zones: null }); toReady(a, "contrast"); a.press("START"); a.wait(10); a.press("UP"); ok(a.texts().includes("14" + a.S.UPerMin) && a.texts().includes("62"), "older watch without the newer modules works"); eq(a.W.warnings, [], "no warnings on an older watch");
  // weather goes into the lap fields of a plunge, never of a sauna
  a = start({ weather: { temperature: -6, feelsLikeTemperature: -11.6, windSpeed: 5, relativeHumidity: 77 } }, { rounds: 1 }); toReady(a, "contrast"); a.press("START"); a.wait(10); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); finishSummary(a, 4); a.press("START");
  const sa = a.W.saved.find(x => x.name.startsWith(a.S.ActSauna)).fields, co = a.W.saved.find(x => x.name.startsWith(a.S.ActCold)).fields; eq([co.air_temp, co.feels_like, co.wind, co.humidity], [-6, -12, 18, 77], "air, feels-like, wind (km/h) and humidity saved with the plunge"); ok(sa.air_temp === undefined && sa.wind === undefined, "no weather in the sauna activity");
  a = start({ weather: false }); toReady(a, "cold"); a.press("START"); a.wait(10); a.press("START"); finishSummary(a, 4); a.press("START"); ok(a.W.saved[0].fields.air_temp === undefined, "no weather available: nothing written");
  a = start({}, { combined: true, rounds: 1 }); toReady(a, "contrast"); a.press("START"); a.wait(10); eq(a.W.session.fields.find(f => f.name === "phase").value, a.S.ShortSauna, "lap of the sauna phase is named"); a.press("START"); a.wait(4); a.press("START"); a.wait(5); eq(a.W.session.fields.find(f => f.name === "phase").value, a.S.ShortCold, "lap of the water phase is named"); a.press("START"); finishSummary(a, 4); a.press("START"); eq(a.W.saved[0].fields.air_temp, -3, "combined activity carries the weather too");
  // backlight with the goal and with a limit, switched off again
  a = start({}, { coldTarget: 30, coldLimit: 60 }); toReady(a, "cold"); a.press("START"); a.wait(29); ok(!a.W.light, "no light before the goal"); a.wait(2); ok(a.W.lightOn === true, "backlight on at the goal"); a.wait(9); ok(a.W.lightOn === false, "backlight off again after about 8 s");
  a.wait(22); ok(a.W.lightOn === true, "backlight on with the limit alarm"); a.press("START"); finishSummary(a, 4); a.press("START"); cleanState(a, "after alarms");
  // every source file names its author
  for (const f of fs.readdirSync(SRC).filter(x => x.endsWith(".mc"))) ok(fs.readFileSync(SRC + "/" + f, "utf8").includes("Copyright (c) 2026 Hubert Kapuściński"), f + " has the copyright header");
};

T["4h. Temperatura przed każdą sauną (ustawienie), tętno bieżące na stronie Godzina"] = () => {
  // setting off: behaviour unchanged (one sauna question before the session)
  let a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); eq(a.state(), 1, "START enters the sauna at once");
  a.hr.v = 110; a.wait(10); a.hr.v = 130; a.wait(10); a.hr.v = 118; a.wait(1); a.press("DOWN"); ok(a.has(a.S.LblPhaseHr) && a.texts().includes("110 / 130") && a.texts().includes("118"), "time page shows phase min/max and the current heart rate");
  a.press("UP"); a.press("START"); eq(a.state(), 2, "START ends the sauna from the time page too");
  // setting on: no sauna question before the session; a picker before every sauna
  a = start({}, { rounds: 2, askSauna: true }); a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); eq(a.topName(), "SessionView", "no sauna temperature question before the session");
  a.press("START"); eq(a.topName(), "NumPickerView", "START before the first sauna opens the temperature picker"); ok(a.has(a.S.TitleSaunaT), "sauna temperature title"); a.press("UP"); a.press("START");
  eq(a.topName(), "SessionView", "back on the session screen"); eq(a.state(), 1, "sauna started"); eq(a.model().f.saunaTemp, 86, "86 °C for this sauna"); eq(a.W.session.name, "Sauna", "plain activity name");
  a.wait(10); a.press("START"); a.wait(4); a.press("START"); eq(a.state(), 1, "water starts without a question"); a.wait(10); a.press("START"); a.wait(4);
  a.press("START"); eq(a.topName(), "NumPickerView", "picker again before the second sauna"); ok(a.texts().includes("86"), "suggests the last entered sauna temperature"); a.press("BACK"); eq(a.state(), 1, "BACK skips the temperature and starts the sauna"); eq(a.model().f.saunaTemp, null, "this sauna has no temperature");
  a.wait(10); a.press("START"); a.wait(4); a.press("START"); a.wait(5); a.press("START"); finishSummary(a, 4); a.press("START"); eq(a.W.saved.filter(x => x.name.startsWith("Sauna")).map(x => x.fields.sauna_temp), [86, undefined], "first sauna has its temperature, the skipped one has none");
  cleanState(a, "after per-sauna temperatures");
  // the setting does not affect the plain sauna mode
  a = start({}, { askSauna: true }); a.press("START"); a.pick(a.S.ModeSauna); eq(a.topName(), "NumPickerView", "plain sauna still asks before the session"); a.press("START"); a.press("START"); eq(a.state(), 1, "and starts at once");
};

T["4i. Licznik po wyjściu: pasek w przejściu (C) i pierścień na podsumowaniu (D)"] = () => {
  let a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("START"); a.wait(1);
  ok(a.has(a.S.LblAfterExit + " 0:59"), "transition shows the seconds left of the measurement"); ok(a.render().ops.some(o => o.op === "rect" && o.color === 0x55AAFF), "progress bar on the transition screen"); a.wait(59);
  ok(!a.has(a.S.LblAfterExit) && a.has(a.S.LblNotCounted), "after 60 s the bar is gone"); a.press("START"); a.wait(10); a.press("START"); a.wait(5); ok(a.has(a.S.LblAfterExit), "runs again after the water phase");
  a.press("START"); eq(a.state(), 1, "START enters the next phase and cancels the measurement"); eq(a.model().f.recStartMs, null, "no measurement during a phase");
  // single mode: summary counts down, then the value fills in
  a = start(); toReady(a, "cold"); a.hr.v = 90; a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4);
  a.wait(5); ok(a.has(a.S.SumIn + " 0:55"), "summary title counts down"); { const inset = 2 + Math.max(6, Math.floor(a.W.width / 28)) + 2; const rowsTx = a.render().ops.filter(o => o.op === "text" && o.font === "FRow"); const c = a.W.width / 2;
    ok(rowsTx.every(o => { const l = (o.just & 3) === 2 ? o.x : o.x - o.w; const r = l + o.w; const dy = Math.abs(o.y - c) + o.h / 2; return Math.hypot(l - c, dy) <= c - inset + 1 && Math.hypot(r - c, dy) <= c - inset + 1; }), "summary rows stay inside the countdown ring"); } ok(a.render().ops.some(o => (o.op === "arc" || o.op === "circle") && o.r > 100 && o.color === 0x55FF55), "green countdown ring"); ok(a.texts().includes("…"), "HR after 60 s pending");
  a.hr.v = 72; a.wait(61); ok(a.has(a.S.SumTitle) && !a.texts().some(x => x.startsWith(a.S.SumIn)), "title back to normal after 60 s"); ok(a.texts().includes("72"), "HR after 60 s filled in"); ok(!a.render().ops.some(o => o.op === "circle" && o.r > 100), "ring gone");
  a.press("START"); eq(a.topName(), "Menu:" + a.S.AppName, "START saves");
  a = start(); toReady(a, "sauna"); a.press("START"); a.wait(20); a.press("START"); finishSummary(a, 4); a.press("START"); eq(a.topName(), "Menu:" + a.S.AppName, "START during the countdown skips it and saves"); cleanState(a, "after skipping the countdown");
};

T["4j. START na każdej stronie danych kończy fazę i liczy ją do statystyk (mors, sauna, sesja)"] = () => {
  for (const mode of ["cold", "sauna", "contrast"]) for (const page of [0, 1, 2, 3]) {
    const a = start({}, { rounds: 1 }); toReady(a, mode); a.press("START"); a.wait(90 + page);
    for (let k = 0; k < page; k++) a.press("DOWN"); a.press("START");
    const st = a.state(); ok(st === 3 || st === 2, `${mode}, page ${page}: START ends the phase`);
    if (mode === "contrast") { a.wait(4); a.press("START"); a.wait(30); for (let k = 0; k < page; k++) a.press("DOWN"); a.press("START"); eq(a.state(), 3, `${mode}, page ${page}: second phase ended from page ${page}`); }
    finishSummary(a, 4); a.press("START"); const s = a.W.storage.get("seasons").get(2026);
    if (mode === "cold") eq([s.get("cold"), s.get("longest")], [1, 90 + page], `${mode}, page ${page}: stats booked`);
    else if (mode === "sauna") eq([s.get("sauna"), s.get("longestSauna")], [1, 90 + page], `${mode}, page ${page}: stats booked`);
    else eq([s.get("cold"), s.get("sauna"), s.get("longestSauna"), s.get("longest")], [1, 1, 90 + page, 30], `${mode}, page ${page}: both phases booked`);
    cleanState(a, `${mode} page ${page}`);
  }
};

T["4k. Kropki przy tytułach stron w kolorze fazy"] = () => {
  const dots = a => a.render().ops.filter(o => o.op === "disc" && o.r <= 4 && Math.abs(o.y - a.W.height * 0.15) < 8);
  let a = start(); toReady(a, "cold"); a.press("START"); a.wait(5); a.press("DOWN"); let d = dots(a); eq([d.length, d[0].color, d[1].color], [2, 0x55AAFF, 0x55AAFF], "plunge: two ice-blue dots beside the title");
  ok(d[0].x < a.W.width / 2 && d[1].x > a.W.width / 2, "one dot on each side"); a.press("DOWN"); eq(dots(a).length, 2, "session page has dots too"); a.press("DOWN"); eq(dots(a).length, 2, "body page has dots too"); a.press("DOWN"); eq(dots(a).length, 0, "no dots on the main page");
  a = start(); toReady(a, "sauna"); a.press("START"); a.wait(5); a.press("DOWN"); eq(dots(a)[0].color, 0xFFAA00, "sauna: amber dots");
  a = start(); toReady(a, "contrast"); a.press("START"); a.wait(5); a.press("UP"); eq(dots(a)[0].color, 0xFFAA00, "session, sauna phase: amber"); a.press("DOWN"); a.press("START"); a.wait(2); a.press("UP"); eq(dots(a)[0].color, 0x555555, "session, transition: grey");
  a.press("DOWN"); a.press("DOWN"); ok(a.has(a.S.LblTime) && a.has(a.S.RowTransition) && !a.has(a.S.LblTransition), "TIME page on a transition: row label 'Przejście', not the upper-case title"); a.press("UP"); a.press("UP");
  a.wait(3); a.press("START"); a.wait(2); a.press("UP"); eq(dots(a)[0].color, 0x55AAFF, "session, water phase: ice-blue");
};

T["4l. Odrzucenie bieżącej fazy: przytrzymanie BACK, albo UP przy ostrzeżeniu"] = () => {
  // session, separate activities: the sauna is thrown away, the same phase comes next
  let a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(40); a.press("BACK_HOLD");
  eq(a.state(), 2, "after the hold: transition"); eq(a.model().f.idx, 0, "the same phase (sauna) comes next"); eq(a.W.discarded.length, 1, "recording discarded"); eq(a.W.saved.length, 0, "nothing saved");
  ok(a.has(a.S.MsgPhaseDiscarded), "note 'phase discarded' on the transition screen"); a.wait(5); ok(!a.has(a.S.MsgPhaseDiscarded), "note disappears"); eq(a.W.vibes[a.W.vibes.length - 1].kind, "long", "long vibration");
  a.press("START"); a.wait(20); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); finishSummary(a, 4); a.press("START");
  eq(a.W.saved.map(x => [x.name, x.timerSec]), [["Sauna", 20], ["Morsowanie", 10], ["Sauna", 10], ["Morsowanie", 10]], "the discarded sauna is not among the saved activities"); const st = a.W.storage.get("seasons").get(2026); eq([st.get("sauna"), st.get("saunaTime"), st.get("longestSauna")], [1, 30, 20], "stats without the discarded phase"); cleanState(a, "after discard in a session");
  // short BACK press is still the normal warning, a second one ends the session
  a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(10); a.press("BACK_SHORT"); eq(a.state(), 1, "short BACK only arms the warning"); ok(a.has(a.S.HintDiscardPhase), "warning line offers BACK: end / UP: discard"); a.press("BACK_SHORT"); eq(a.state(), 3, "second short BACK ends the session"); finishSummary(a, 4); a.press("START");
  // UP while the warning is shown discards too
  a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(10); a.press("BACK"); a.press("UP"); eq(a.state(), 2, "UP during the warning discards the phase"); eq(a.W.discarded.length, 1, "discarded"); a.wait(3); a.press("DOWN"); ok(a.has(a.S.LblTime), "paging still works after the discard"); a.press("START"); a.wait(5); a.press("START"); a.wait(4); a.press("START"); a.wait(5); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); a.press("START"); cleanState(a, "after UP discard");
  // single mode: nothing left -> straight back to the menu, no stats
  a = start(); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("BACK_HOLD"); eq(a.topName(), "Menu:" + a.S.AppName, "plunge discarded: back at the menu"); ok(a.W.saved.length === 0 && !a.W.storage.has("seasons"), "nothing saved, no stats"); cleanState(a, "after single discard");
  a = start(); toReady(a, "sauna"); a.press("START"); a.wait(30); a.press("BACK"); a.press("UP"); eq(a.topName(), "Menu:" + a.S.AppName, "sauna discarded with UP: back at the menu");
  // one-activity session: the phase is not counted, the recording stays open
  a = start({}, { combined: true, rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("BACK_HOLD"); eq(a.state(), 2, "transition"); ok(a.W.session && !a.W.session.recording, "recording paused, not discarded"); eq(a.model().f.count[1], 0, "sauna not counted");
  a.press("START"); a.wait(20); a.press("START"); a.wait(4); a.press("START"); a.wait(5); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); a.press("START"); eq([a.W.saved[0].laps, a.W.saved[0].fields.sauna_time], [2, 20], "two laps, 20 s of sauna counted"); cleanState(a, "after combined discard");
};

T["4m. Profile urządzeń z manifestu: pełny przebieg na każdym ekranie i zestawie funkcji"] = () => {
  // one profile per screen size / feature set present in manifest.xml
  const manifest = fs.readFileSync(RES + "/manifest.xml", "utf8"); const ids = [...manifest.matchAll(/<iq:product id="([^"]+)"/g)].map(m => m[1]);
  ok(ids.length >= 44 && new Set(ids).size === ids.length, `manifest lists distinct devices (${ids.length})`);
  const fontDirs = fs.readdirSync(RES).filter(d => /^resources-round-\d+x\d+$/.test(d));
  for (const d of fontDirs) { ok(fs.existsSync(`${RES}/${d}/fonts/fonts.xml`) && (fs.existsSync(`${RES}/${d}/drawables/launcher_icon.png`) || fs.existsSync(`${RES}/resources/drawables/launcher_icon.png`)), `${d}: fonts and a launcher icon (own or default) present`); }
  const profiles = [
    { name: "fenix 6S (240, MIP, oldest API: no Body Battery history, no beat intervals, no respiration)", width: 240, amoled: false, bb: null, beatsApi: false, resp: null, stress: () => null, weather: null },
    { name: "fenix 6 / 7 (260, MIP)", width: 260, amoled: false },
    { name: "fenix 7X / Enduro / Descent Mk2 (280, MIP)", width: 280, amoled: false },
    { name: "fenix 8 Solar 51mm (280, MIP, no weather)", width: 280, amoled: false, weather: false },
    { name: "fenix 8 43mm / epix 2 / D2 Mach 1 / Descent Mk3 43mm (416, AMOLED)", width: 416, amoled: true },
    { name: "fenix 8 47mm / epix 2 Pro 51mm / Descent Mk3 51mm (454, AMOLED)", width: 454, amoled: true },
    { name: "epix 2 Pro 42mm / Forerunner 170 / 70 (390, AMOLED)", width: 390, amoled: true },
    { name: "fenix 9 Pro 51mm (466, AMOLED)", width: 466, amoled: true },
  ];
  for (const pr of profiles) {
    const o = Object.assign({}, pr); delete o.name;
    let a = start(o, { rounds: 2, askSauna: true, interval: 60, coldLimit: 120, hrLimit: 150 });
    a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START");
    for (let i = 0; i < 4; i++) { a.press("START"); if (a.topName() === "NumPickerView") a.press("START"); a.wait(70); for (const k of ["DOWN", "DOWN", "DOWN", "DOWN"]) { a.press(k); a.render(); } a.press("START"); a.wait(5); a.render(); }
    eq(a.state(), 3, `${pr.name}: session completes`); a.render(); a.wait(61); a.render(); a.press("START");
    eq(a.W.saved.length, 4, `${pr.name}: four activities saved`); cleanState(a, pr.name); eq(a.W.warnings, [], `${pr.name}: no API warnings`);
    a.pick(a.S.MenuStats); a.render(); a.press("BACK"); a.pick(a.S.MenuSettings); for (let i = 0; i < 11; i++) { a.render(); a.press("DOWN"); } a.press("BACK");
    a = start(o); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("BACK_HOLD"); eq(a.topName(), "Menu:" + a.S.AppName, `${pr.name}: discard works`);
  }
};

T["4n. Zawodzące nagrywanie i szybki START po odrzuceniu: aplikacja działa dalej"] = () => {
  // a) the watch refuses to create the recording: the phase still runs and is timed
  let a = start({}, { rounds: 1 }); toReady(a, "cold"); a.W.failCreate = true; a.press("START"); a.wait(20);
  ok(a.state() === 1 && a.model().f.phaseStartMs !== null && a.W.clock - a.model().f.phaseStartMs >= 19000, "plunge runs without a recording"); a.W.failCreate = false; a.press("START"); finishSummary(a, 4); a.press("START");
  eq(a.W.saved.length, 0, "nothing saved when the recording could not be created"); ok(a.topName() === "Menu:" + a.S.AppName, "back in the menu, no crash");
  // b) start() refuses (watch still busy): recording is not running, nothing breaks, the app goes on
  a = start({}, { rounds: 1 }); toReady(a, "sauna"); a.W.failStart = true; a.press("START"); a.wait(15); a.press("START"); finishSummary(a, 4); a.press("START");
  ok(a.topName() === "Menu:" + a.S.AppName, "start() refused: summary and menu still reached"); a.W.failStart = false; cleanState(a, "start refused");
  // c) save() throws: the app does not stop, the session is dropped
  a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.W.failSave = true; a.press("START"); a.wait(4); a.W.failSave = false;
  ok(a.state() === 2, "save failure does not end the session (transition, the app keeps running)"); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); a.press("START"); cleanState(a, "save throws");
  // d) an unexpected stop of the app (onStop) with a failing recording still shuts down cleanly
  a = start({}, { rounds: 1 }); toReady(a, "cold"); a.press("START"); a.wait(30); a.W.failSave = true; a.stop(); a.W.failSave = false; ok(a.W.timers.every(x => !x.running), "timers stopped after a failing stop"); cleanState(a, "onStop with failing save");
};

T["4o. START w czasie zapisu poprzedniej aktywności: zapamiętany, faza liczona od naciśnięcia"] = () => {
  // a) after a discarded phase: START pressed at once is not lost
  let a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(40); a.press("BACK_HOLD");
  eq(a.state(), 2, "phase discarded: transition"); a.wait(2); a.press("START");
  eq([a.state(), a.W.session], [2, null], "START during the writing window: no recording yet"); ok(a.model().f.queuedStartMs !== null && a.has(a.S.HintQueued), "the press is remembered and the screen says so");
  a.press("START"); a.press("START"); a.wait(2); eq(a.state(), 1, "the phase starts by itself when the watch is ready"); ok(a.W.session && a.W.session.recording, "recording running");
  a.wait(10); ok(a.has("0:12") && !a.has("0:11") && !a.has("0:10"), "the phase time counts from the press (2 s waiting + 10 s), not from the delayed start"); a.press("START"); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); a.press("START"); cleanState(a, "queued start after discard");
  // b) the typical path of a session: answer the feeling question and press START at once at the water
  a = start({}, { rounds: 1 }); a.askFeeling = true; toReady(a, "contrast"); a.press("START"); a.wait(60); a.press("START");
  a.press("START");                                       // feeling answered: the sauna is being saved
  a.press("START");                                       // straight away: "I am in the water"
  eq(a.state(), 2, "still the transition for a moment"); a.wait(4); eq(a.state(), 1, "the water phase started without a second press");
  a.wait(36); a.press("START"); a.press("START"); a.press("START");
  eq(a.W.saved.map(s => [s.name, s.timerSec]), [["Sauna", 60], ["Morsowanie", 37]], "the delayed recording is at most 3 s shorter than the phase (40 s)");
  eq(a.W.storage.get("seasons").values().next().value.get("coldTime"), 40, "statistics use the full phase time from the press"); eq(a.W.warnings, [], "no recording was started too soon after a save"); cleanState(a, "queued start after feeling");
  // c) a queued START is dropped when the session is ended instead
  a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("START"); a.press("START"); ok(a.model().f.queuedStartMs !== null, "queued"); a.press("BACK"); a.press("BACK");
  eq(a.state(), 3, "BACK twice ends the session"); a.wait(5); eq(a.state(), 3, "and no phase starts afterwards"); a.press("START"); cleanState(a, "queued start cancelled");
  // d) questions before a sauna open at once, also while the previous activity is being written; the start is queued after them
  a = start({}, { rounds: 2, askSauna: true }); a.askSaunaType = true; a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START");     // water temperature, water type -> ready
  eq(a.state(), 0, "ready"); a.press("START"); eq(a.top().view.f.title, a.S.TitleSaunaT, "first sauna: temperature question"); a.press("START"); eq(a.top().view.f.title, a.S.TitleSaunaType, "then the sauna type"); a.press("START"); eq(a.state(), 1, "sauna running");
  a.wait(20); a.press("START"); a.wait(4); a.press("START"); eq(a.state(), 1, "water running"); a.wait(20); a.press("START"); eq(a.state(), 2, "transition to the second sauna, the water is being saved");
  a.press("START"); eq(a.top().view.f.title, a.S.TitleSaunaT, "the questions open at once, in the writing window too"); a.press("START"); a.press("START");
  eq([a.state(), a.topName()], [2, "SessionView"], "answered within the window: the sauna cannot start yet"); ok(a.model().f.queuedStartMs !== null && a.has(a.S.HintQueued), "but the start is remembered");
  a.press("START"); eq(a.topName(), "SessionView", "another START does not open the questions again"); a.wait(3); eq(a.state(), 1, "the sauna starts by itself"); eq(a.W.warnings, [], "no recording started too soon");
  a.press("BACK"); a.press("BACK"); a.press("START"); cleanState(a, "questions in the writing window");
};

T["4p. Samopoczucie po każdej fazie trafia do jej aktywności (osobne aktywności)"] = () => {
  const a = start({}, { rounds: 1 }); a.askFeeling = true; toReady(a, "contrast");
  a.press("START"); a.wait(20); a.press("START");                        // end the sauna
  eq(a.topName(), "NumPickerView", "the feeling is asked after the sauna, before its activity is saved");
  eq(a.W.saved.length, 0, "the sauna is not saved before the answer");
  a.press("UP"); a.press("START");                                        // answer 5
  eq(a.W.saved.map(s => [s.name, s.fields.feeling]), [["Sauna", 5]], "sauna saved with feeling 5");
  a.wait(4); a.press("START"); a.wait(20); a.press("START");              // water, then end it
  a.press("BACK");                                                       // skip the question for the water
  eq(a.W.saved.map(s => [s.name, s.fields.feeling]), [["Sauna", 5], ["Morsowanie", undefined]], "skipped feeling: water saved without it");
  a.wait(4); a.press("START"); a.press("START");                         // summary: save
  cleanState(a, "feeling per phase");
};

T["4r. Pamięć czcionek: ładowane na żądanie, budżet na każdy rozmiar ekranu"] = () => {
  // page bytes held in memory (8-bit) during a full session, per screen size
  const budget = { 218: 105, 240: 125, 260: 140, 280: 165, 360: 260, 390: 300, 416: 340, 454: 395, 466: 415 };   // KB, measured + ~15 %
  for (const width of [218, 240, 260, 280, 360, 390, 416, 454, 466]) {
    const a = start({ width, amoled: width >= 360 }, { rounds: 1 }); a.render();
    ok((a.W.fontsLoaded || []).length < 12, `${width}px: the home screen does not load every font (${(a.W.fontsLoaded || []).length} of 12)`);
    toReady(a, "contrast"); for (let i = 0; i < 2; i++) { a.press("START"); a.wait(5); a.render(); a.press("DOWN"); a.render(); a.press("DOWN"); a.render(); a.press("DOWN"); a.render(); a.press("DOWN"); a.press("START"); a.wait(4); a.render(); }
    a.render(); a.wait(61); a.render(); a.press("START");
    const kb = Math.round(a.W.fontBytes / 1024); if (process.env.KMEM) console.log(`MEM ${width}px ${kb} KB, fonts ${a.W.fontsLoaded.length}/12`); ok(kb <= budget[width], `${width}px: fonts in memory after a full session ${kb} KB (budget ${budget[width]} KB)`);
  }
};

T["4s. Dotyk i długi BACK nic nie robią na żadnym ekranie (pot, woda, ręcznik)"] = () => {
  const TOUCH = ["TAP", "SWIPE", "SWIPE_UP", "SWIPE_DOWN", "HOLD", "TAP", "SWIPE", "SWIPE"];
  const snap = a => JSON.stringify([a.topName(), a.W.stack.length, a.model() ? [a.model().f.state, a.model().f.idx, a.model().f.pendingSave, a.model().f.backArmedMs !== null] : null, a.W.saved.length, a.W.discarded || 0, a.W.session ? a.W.session.recording : null, a.top().view.f.value, a.top().view.f.focus, a.top().view.f.page]);
  const untouched = (a, where) => { const before = snap(a); for (const g of TOUCH) a.press(g); ok(!a.W.leftBySystem && a.W.stack.length > 0, `${where}: the app is still open`); eq(snap(a), before, `${where}: touch changes nothing`); };
  const longBack = (a, where) => { const before = snap(a); a.press("CLOCK"); ok(!a.W.leftBySystem, `${where}: long BACK does not leave the app`); eq(snap(a), before, `${where}: long BACK changes nothing`); };
  for (const sm of [null, "key", "full", "fr955"]) for (const combined of [0, 1]) {
    const a = start({ swipeMode: sm }, { rounds: 2, combined: combined === 1, askSauna: true }); a.askFeeling = true; const tag = (combined ? "one activity" : "separate") + ", swipe=" + (sm || "touch event");
    untouched(a, `${tag} home`); a.press("START"); untouched(a, `${tag} main menu`); longBack(a, `${tag} main menu`);
    for (let i = 0; i < 2; i++) a.press("DOWN"); a.press("START"); untouched(a, `${tag} water temperature`); longBack(a, `${tag} water temperature`);
    a.press("START"); untouched(a, `${tag} water type`); a.press("START"); untouched(a, `${tag} ready`); longBack(a, `${tag} ready`);
    a.press("START"); untouched(a, `${tag} sauna temperature question`); a.press("START"); a.wait(30);
    untouched(a, `${tag} sauna phase`); longBack(a, `${tag} sauna phase`); a.press("DOWN"); untouched(a, `${tag} data page`); a.press("UP");
    a.press("BACK"); untouched(a, `${tag} sauna phase with the BACK warning`); a.wait(4);
    a.press("START");
    if (!combined) { eq(a.topName(), "NumPickerView", `${tag}: feeling question`); untouched(a, `${tag} feeling question`); longBack(a, `${tag} feeling question`); a.press("START"); }
    untouched(a, `${tag} transition`); longBack(a, `${tag} transition`); a.wait(4);
    a.press("START"); a.wait(20); untouched(a, `${tag} water phase`); a.press("START"); if (!combined) a.press("START");
    a.press("BACK"); a.press("BACK");
    if (combined) { untouched(a, `${tag} final feeling question`); a.press("START"); }
    eq(a.topName(), "SummaryView", `${tag}: summary`); untouched(a, `${tag} summary`); longBack(a, `${tag} summary`);
    a.press("START"); eq(a.topName(), "Menu:" + a.S.AppName, `${tag}: back in the menu by buttons`);
    a.pick(a.S.MenuStats); untouched(a, `${tag} statistics`); a.press("BACK"); a.pick(a.S.MenuSettings); untouched(a, `${tag} settings`); a.press("START"); untouched(a, `${tag} setting editor`);
    ok(a.W.touchSeen > 100, `${tag}: ${a.W.touchSeen} touch events were delivered and ignored`);
  }
  // the buttons still do their job: BACK on the home screen leaves the app
  const b = start(); b.press("BACK"); eq(b.W.stack.length, 0, "BACK on the home screen leaves the app");
};

T["4t. Zapis: czas bez pytania o samopoczucie, okrążenia bez pustego końca, żadna wartość ustawiana poza nagrywaniem"] = () => {
  // a) separate activities: the user leaves the feeling question open for 90 s (walks to the water)
  let a = start({}, { rounds: 1 }); a.askFeeling = true; toReady(a, "contrast"); a.press("START"); a.wait(120); a.press("START");
  eq(a.topName(), "NumPickerView", "feeling question shown"); ok(a.W.session && !a.W.session.recording, "the recording is paused while the question is open");
  a.wait(90); a.press("START");
  eq(a.W.saved.map(s => [s.name, s.timerSec, s.fields.feeling]), [["Sauna", 120, 4]], "sauna activity: 120 s, not 210 s, feeling saved");
  a.wait(4); a.press("START"); a.wait(40); a.press("START"); a.wait(25); a.press("UP"); a.press("START");
  eq(a.W.saved.slice(1).map(s => [s.name, s.timerSec, s.fields.feeling, s.fields.water_temp]), [["Morsowanie", 40, 5, 4]], "water activity: 40 s, feeling 5, water temperature");
  a.press("START"); eq(a.W.lostWrites || 0, 0, "separate: no value was set while the recording was not running"); cleanState(a, "separate timing");
  // b) one activity: every phase is exactly one lap with its own name, no empty lap at the end
  a = start({}, { rounds: 2, combined: true }); toReady(a, "contrast");
  for (const d of [100, 30, 80, 20]) { a.press("START"); a.wait(d); a.press("START"); a.wait(15); }
  finishSummary(a, 5); a.wait(61); a.press("START");
  const s = a.W.saved[0];
  eq(s.lapList.map(l => l.sec), [100, 30, 80, 20], "one lap per phase, with the phase time");
  eq(s.lapList.map(l => l.phase), [a.S.ShortSauna, a.S.ShortCold, a.S.ShortSauna, a.S.ShortCold].map(x => x.slice(0, 7)), "each lap carries the name of its phase");
  eq([s.timerSec, s.fields.feeling, s.fields.rounds, s.fields.cold_time, s.fields.sauna_time], [230, 5, 2, 50, 180], "timer, feeling and totals of the combined activity");
  eq(a.W.lostWrites || 0, 0, "one activity: no value was set while the recording was not running"); cleanState(a, "combined laps");
  // c) one activity with a discarded phase: its seconds join the next lap, no extra lap
  a = start({}, { rounds: 1, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("BACK_HOLD"); a.wait(4); a.press("START"); a.wait(50); a.press("START"); a.wait(5); a.press("START"); a.wait(20); a.press("START");
  finishSummary(a, 4); a.press("START"); eq(a.W.saved[0].lapList.length, 2, "discarded phase: still one lap per counted phase"); cleanState(a, "combined discard");
  // d) single modes: feeling and Body Battery reach the file although the recording was stopped at the end of the phase
  for (const mode of ["cold", "sauna"]) { let bb = 70; a = start({ bb: () => bb }); toReady(a, mode); a.press("START"); a.wait(60); bb = 66; a.wait(10); a.press("START"); finishSummary(a, 3); a.wait(30); a.press("START");
    eq([a.W.saved[0].timerSec, a.W.saved[0].fields.feeling, a.W.saved[0].fields.bb_start, a.W.saved[0].fields.bb_end], [70, 3, 70, 66], `${mode}: timer 70 s, feeling and Body Battery saved`); eq(a.W.lostWrites || 0, 0, `${mode}: nothing written while stopped`); cleanState(a, mode + " single"); }
};

T["4u. Dane zapisane przez starsze wersje: brakujące pola statystyk i ostatnich wartości"] = () => {
  // a season record without the sauna record (written before it existed), "last" without the water type
  const season = (() => { const d = new Date(1795000000 * 1000); return d.getUTCMonth() + 1 >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; })();
  const storage = new Map(); const seasons = new Map(); const rec0 = new Map([["season", season], ["cold", 3], ["sauna", 2], ["coldTime", 400], ["saunaTime", 1800], ["longest", 150]]); seasons.set(season, rec0); storage.set("seasons", seasons); storage.set("last", new Map([["wt", 5]]));
  const a = start({ storage, epoch: 1795000000 }, { rounds: 1 });
  a.press("START"); a.pick(a.S.MenuStats); ok(a.topName() === "StatsView" && a.render() !== null, "statistics open with an old record"); a.press("BACK");
  a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); a.press("START"); a.press("START"); a.wait(30); a.press("START"); a.wait(4); a.press("START"); a.wait(20); a.press("START"); a.press("START");
  ok(a.topName() === "Menu:" + a.S.AppName, "a session is saved on top of an old record without a crash");
  const after = a.W.storage.get("seasons").get(season); eq([after.get("cold"), after.get("sauna"), after.get("longestSauna")], [4, 3, 30], "old record completed and updated");
};

T["4v. Przesunięcie palcem dostarczane jako klawisz BACK (Forerunner 955): ignorowane od pierwszego ekranu"] = () => {
  for (const sm of ["key", "full", "fr955"]) {
    // exactly the reported case: no BACK button pressed before, swipes on the questions, on "ready" and in the transition
    let a = start({ swipeMode: sm }, { rounds: 1 }); a.press("START"); a.pick(a.S.ModeContrast);
    const title = () => a.top().view.f.title;
    for (let i = 0; i < 5; i++) a.press("SWIPE"); eq([a.topName(), title()], ["NumPickerView", a.S.TitleWater], `${sm}: swipes on the water temperature question do nothing`);
    a.press("START"); for (let i = 0; i < 5; i++) a.press("SWIPE"); eq(title(), a.S.TitleWaterType, `${sm}: swipes on the water type question do nothing`);
    a.press("START"); a.press("START"); eq([a.topName(), a.state()], ["SessionView", 0], `${sm}: ready screen`);
    for (let i = 0; i < 5; i++) a.press("SWIPE"); eq([a.topName(), a.state(), a.W.stack.length], ["SessionView", 0, 3], `${sm}: swipes while waiting for GPS do not leave the session`);
    a.press("START"); a.wait(30); for (let i = 0; i < 5; i++) a.press("SWIPE"); eq([a.state(), a.model().f.backArmedMs], [1, null], `${sm}: swipes in the sauna: no warning, phase runs`);
    a.press("START"); eq(a.state(), 2, `${sm}: transition`); for (let i = 0; i < 8; i++) { a.press("SWIPE"); a.wait(1); }
    eq([a.state(), a.model().f.backArmedMs, a.topName(), a.W.saved.length], [2, null, "SessionView", 1], `${sm}: eight swipes in the transition: the session goes on, the app stays open`);
    // the BACK button itself still works everywhere
    a.press("BACK"); ok(a.model().f.backArmedMs !== null, `${sm}: the BACK button arms the warning`); a.press("SWIPE"); eq(a.state(), 2, `${sm}: a swipe does not confirm it`);
    a.press("BACK"); eq(a.state(), 3, `${sm}: the second BACK press ends the session`); for (let i = 0; i < 5; i++) a.press("SWIPE"); eq(a.topName(), "SummaryView", `${sm}: swipes on the summary do nothing`);
    a.press("BACK"); eq(a.topName(), "Menu:" + a.S.AppName, `${sm}: BACK on the summary closes it`); for (let i = 0; i < 5; i++) a.press("SWIPE"); eq(a.W.stack.length, 2, `${sm}: swipes in the menu do nothing`);
    a.press("BACK"); a.press("SWIPE"); eq(a.topName(), "HomeView", `${sm}: first screen`); a.press("BACK"); eq(a.W.stack.length, 0, `${sm}: the BACK button leaves the app`); cleanState(a, "swipe as BACK " + sm);
    // a swipe some seconds after a real BACK press must not reuse that press
    a = start({ swipeMode: sm }, { rounds: 1 }); toReady(a, "sauna"); a.press("START"); a.wait(10); a.press("BACK"); a.wait(4); eq(a.model().f.backArmedMs, null, `${sm}: warning expired`);
    a.press("SWIPE"); eq(a.model().f.backArmedMs, null, `${sm}: a later swipe is not taken for the earlier button press`); a.press("START"); finishSummary(a, 4); a.press("START"); cleanState(a, "stale " + sm);
  }
};

T["4w. Przycisk BACK na zegarkach, które zgłaszają klawisze inaczej; ekran testu przycisków"] = () => {
  const session = (opts, tag, firstLost) => { const a = start(opts, { rounds: 1 }); toReady(a, "cold"); a.press("START"); a.wait(20);
    if (firstLost) { a.press("BACK"); eq(a.model().f.backArmedMs, null, `${tag}: the first BACK is lost while the watch is being recognised`); }
    a.press("BACK"); ok(a.model().f.backArmedMs !== null, `${tag}: BACK arms the warning`); a.press("BACK"); eq(a.state(), 3, `${tag}: BACK twice ends the session`);
    finishSummary(a, null); eq(a.topName(), "SummaryView", `${tag}: BACK skips the feeling question`); a.press("START"); a.press("BACK"); a.press("BACK"); eq(a.W.stack.length, 0, `${tag}: BACK leaves the menu and the app`); cleanState(a, tag); };
  session({}, "usual order (down, released, key)");
  session({ keyOrder: "down-key-up" }, "key event before the release");
  session({ keyOrder: "down-key" }, "no release reported", true);
  session({ noKeyDown: true }, "no key-down reported (BACK cannot be checked)");
  session({ noKeyDown: true, swipeMode: "key" }, "no key-down reported, swipes arrive as BACK");
  // a BACK press whose key event never arrived must not be used up by a swipe seconds later
  let s = start({ swipeMode: "key" }); s.press("START"); s.pick(s.S.MenuStats); s.W.keyOrder = "down-up"; s.press("BACK"); eq(s.topName(), "StatsView", "press without a key event: nothing happens");
  s.W.keyOrder = undefined; s.wait(2); s.press("SWIPE"); eq(s.topName(), "StatsView", "a swipe two seconds later is not taken for that press"); s.press("BACK"); eq(s.topName(), "Menu:" + s.S.AppName, "the next real press works");
  // a press shorter than a finger can make is not a button
  let a = start({ pressMs: 3 }); a.press("START"); a.pick(a.S.MenuStats); a.press("BACK"); eq(a.topName(), "StatsView", "a 3 ms BACK press is ignored"); a.W.pressMs = 39; a.press("BACK"); eq(a.topName(), "StatsView", "39 ms is still too short"); a.W.pressMs = 40; a.press("BACK"); eq(a.topName(), "Menu:" + a.S.AppName, "a 40 ms press works");
  // Forerunner 955 as measured: the BACK button is down for about 185 ms, a swipe right is "down" and "released" 2 ms apart.
  // The swipe stays ignored also when the watch was busy between its two events (up to 39 ms measured instead of 2).
  for (const gap of [0, 2, 15, 30, 39]) { const f = start({ swipeMode: "fr955", swipeGapMs: gap, pressMs: 185 }, { rounds: 1 }); f.press("START"); f.pick(f.S.ModeContrast); const n0 = f.W.stack.length, t0 = f.top().view.f.title;
    for (let i = 0; i < 4; i++) f.press("SWIPE"); eq([f.W.stack.length, f.top().view.f.title, f.W.exited === true], [n0, t0, false], `FR955 swipe measured as ${gap} ms: the first question stays open`);
    f.press("BACK"); ok(f.topName() === "NumPickerView" && f.top().view.f.title !== t0, `FR955, ${gap} ms swipes: the real 185 ms BACK press still skips the question (${t0} -> ${f.top().view.f.title})`); }
  // hold: discard the phase; on other screens a held BACK is an ordinary BACK
  a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.press("BACK_HOLD"); eq([a.state(), a.W.discarded.length], [2, 1], "BACK held 1.6 s in a phase: phase discarded");
  a.press("BACK_HOLD"); ok(a.model().f.backArmedMs !== null, "BACK held in the transition: an ordinary BACK"); a.press("BACK_SHORT"); eq([a.model(), a.topName(), a.W.saved.length], [null, "Menu:" + a.S.AppName, 0], "a short press confirms; nothing was counted, so the app returns to the menu without a summary"); cleanState(a, "hold");
  // button test screen: UP on the first screen
  for (const sm of [null, "key", "full", "fr955"]) { a = start({ swipeMode: sm }); a.press("UP"); eq(a.topName(), "DiagView", "UP on the first screen opens the button test");
    a.press("BACK"); a.press("SWIPE"); a.press("TAP"); eq(a.topName(), "DiagView", "BACK and touch do not leave the test screen"); const lines = a.texts().join(" | ");
    ok(lines.includes("BACK = button") && lines.includes("up BACK 90ms"), `button test (${sm || "touch event"}): shows the real BACK press with its duration`);
    ok(lines.includes(sm === "key" ? "BACK ignored (swipe)" : sm === "full" ? "BACK ignored (0ms)" : sm === "fr955" ? "up BACK 2ms | BACK ignored (2ms) | swipe 1" : "swipe 1"), `button test (${sm || "touch event"}): shows how the swipe arrived: ${lines.slice(-90)}`);
    for (let i = 0; i < 12; i++) a.press("DOWN"); a.render(); ok(a.texts().length <= 9, "the list stays short"); a.press("START"); eq(a.topName(), "HomeView", "START leaves the test"); a.press("START"); eq(a.topName(), "Menu:" + a.S.AppName, "and the app works as usual"); }
};

T["4x. Typ sauny: lista, pytanie przy każdej saunie, zapis; temperatura sauny co 1 stopień"] = () => {
  const PL = ["Sucha", "Parowa", "Infrared", "Mokra", "Solna", "Kamienna", "Ruska bania", "Biosauna", "Ziołowa", "Caldarium", "Combi"];
  const EN = ["Finnish", "Steam", "Infrared", "Wet", "Salt", "Stone", "Banya", "Biosauna", "Herbal", "Caldarium", "Combi"];
  const title = a => a.top().view.f.title; const label = a => { const f = a.top().view.f; return f.labels[f.value - f.minV]; };
  // a) sauna mode: temperature in 1-degree steps, then the type; order of the list, default, wrap-around
  let a = start(); a.askSaunaType = true; a.press("START"); a.pick(a.S.ModeSauna);
  eq([title(a), a.top().view.f.value, a.top().view.f.step], [a.S.TitleSaunaT, 85, 1], "sauna temperature: default 85, step 1"); a.press("UP"); a.press("UP"); a.press("UP"); a.press("DOWN"); eq(a.top().view.f.value, 87, "UP x3, DOWN x1 = 87 °C");
  for (let i = 0; i < 60; i++) a.press("UP"); eq(a.top().view.f.value, 120, "stops at 120 °C"); for (let i = 0; i < 100; i++) a.press("DOWN"); eq(a.top().view.f.value, 40, "stops at 40 °C"); for (let i = 0; i < 53; i++) a.press("UP");
  a.press("START"); eq([title(a), label(a)], [a.S.TitleSaunaType, "Sucha"], "then the sauna type, default: the first one"); ok(a.has("1 / 11"), "position in the list shown");
  const seen = []; for (let i = 0; i < 11; i++) { seen.push(label(a)); a.render(); a.press("DOWN"); } eq(seen, PL, "the eleven types in the requested order"); eq(label(a), "Sucha", "DOWN after the last one wraps to the first");
  a.press("UP"); eq(label(a), "Combi", "UP from the first goes to the last"); for (let i = 0; i < 4; i++) a.press("UP"); eq(label(a), "Ruska bania", "UP x4 more: Ruska bania");
  a.press("START"); eq([a.topName(), a.state()], ["SessionView", 0], "ready"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("START");
  eq([a.W.saved[0].name, a.W.saved[0].fields.sauna_temp, a.W.saved[0].fields.sauna_type, a.W.saved[0].fields.sauna_type_lap], ["Sauna", 93, "Ruska bania", undefined], "sauna activity: temperature and type saved");
  eq(a.W.storage.get("last").get("stype"), 6, "the choice is remembered"); a.pick(a.S.ModeSauna); eq(a.top().view.f.value, 93, "next time: last temperature suggested"); a.press("START"); eq(label(a), "Ruska bania", "and the last type");
  a.press("BACK"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); finishSummary(a, 4); a.press("START"); eq(a.W.saved[1].fields.sauna_type, undefined, "BACK skips the question: no type in the activity"); eq(a.W.storage.get("last").get("stype"), 6, "a skipped question does not change the remembered type"); cleanState(a, "sauna type, sauna mode");
  // b) session, separate activities: asked before every sauna, each sauna activity gets its own type
  a = start({}, { rounds: 3 }); a.askSaunaType = true; a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); a.press("START"); eq([a.topName(), a.state()], ["SessionView", 0], "session: no type question before the session");
  const asked = []; const pick = [["DOWN"], ["DOWN"], null];          // Parowa, then Infrared (suggested Parowa + 1), then skipped
  for (let r = 0; r < 3; r++) { a.press("START"); eq(title(a), a.S.TitleSaunaType, `round ${r + 1}: type asked before the sauna`); asked.push(label(a));
    if (pick[r]) { for (const k of pick[r]) a.press(k); a.press("START"); } else a.press("BACK");
    if (a.state() !== 1) a.wait(3); eq(a.state(), 1, `round ${r + 1}: sauna started after the answer`); a.wait(20); a.press("START"); a.wait(4); a.press("START"); eq(a.state(), 1, `round ${r + 1}: water starts without a question`); a.wait(10); a.press("START"); a.wait(4); }
  a.press("START"); eq(asked, ["Sucha", "Parowa", "Infrared"], "each question suggests the previous answer");
  eq(a.W.saved.map(s => [s.name, s.fields.sauna_type]), [["Sauna", "Parowa"], ["Morsowanie", undefined], ["Sauna", "Infrared"], ["Morsowanie", undefined], ["Sauna", undefined], ["Morsowanie", undefined]], "every sauna activity carries its own type; a skipped one has none");
  eq(a.W.lostWrites || 0, 0, "nothing written while a recording was stopped"); cleanState(a, "sauna type, separate");
  // c) session as one activity: the type goes to the laps (the session message has no room for it)
  a = start({}, { rounds: 2, combined: true }); a.askSaunaType = true; toReadyFromMenu2(a);
  a.press("START"); a.press("DOWN"); a.press("DOWN"); a.press("DOWN"); a.press("START"); a.wait(20); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); a.wait(4);
  a.press("START"); eq(label(a), "Mokra", "second sauna: suggests Mokra"); a.press("BACK"); a.wait(20); a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); finishSummary(a, 4); a.press("START");
  eq(a.W.saved[0].lapList.map(l => [l.phase, l.stype]), [["Sauna", "Mokra"], ["Mors", "-"], ["Sauna", "-"], ["Mors", "-"]], "laps: type on the sauna lap, '-' on plunges and on a skipped question");
  eq(a.W.saved[0].fields.sauna_type, undefined, "no session-level type in the combined activity"); eq(a.W.lostWrites || 0, 0, "combined: nothing written while stopped"); cleanState(a, "sauna type, combined");
  // d) "temperature per sauna": temperature first, then the type; BACK on the temperature still asks for the type
  a = start({}, { rounds: 1, askSauna: true }); a.askSaunaType = true; toReadyFromMenu2(a); a.press("START"); eq(title(a), a.S.TitleSaunaT, "temperature first"); a.press("BACK"); eq(title(a), a.S.TitleSaunaType, "type asked although the temperature was skipped");
  a.press("DOWN"); a.press("START"); eq(a.state(), 1, "sauna started"); a.wait(10); a.press("START"); eq([a.W.saved[0].fields.sauna_temp, a.W.saved[0].fields.sauna_type], [undefined, "Parowa"], "no temperature, type saved"); a.press("BACK"); a.press("BACK"); a.press("START"); cleanState(a, "sauna type with per-sauna temperature");
  // e) English names; Fahrenheit also in 1-degree steps; every name fits the smallest screen
  a = start({ lang: "eng", units: "statute", width: 218 }); a.askSaunaType = true; a.press("START"); a.pick(a.S.ModeSauna); eq([a.top().view.f.value, a.top().view.f.step], [185, 1], "Fahrenheit: 185 °F, step 1"); a.press("UP"); a.press("START");
  const en = []; for (let i = 0; i < 11; i++) { en.push(label(a)); const op = a.render().ops.find(o => o.op === "text" && o.text === label(a)); ok(op && op.w < 218 * 0.8, `218 px: "${label(a)}" fits (${op && op.w} px)`); a.press("DOWN"); } eq(en, EN, "English names in the same order");
  const p = start({ width: 218 }); p.askSaunaType = true; p.press("START"); p.pick(p.S.ModeSauna); p.press("START"); for (let i = 0; i < 11; i++) { const op = p.render().ops.find(o => o.op === "text" && o.text === label(p)); ok(op && op.w < 218 * 0.8, `218 px: "${label(p)}" fits (${op && op.w} px)`); p.press("DOWN"); }
};

T["4y. Ustawienie „Sesja zaczyna od”: sauna (domyślnie) albo morsowanie"] = () => {
  const kinds = a => a.model().f.plan.map(k => k === 0 ? "C" : "S").join(""); const M = (a, name) => a.W.invokeMethod({ self: a.model(), name }, []);
  // default: sauna first, exactly as before
  let a = start({}, { rounds: 2 }, true); toReady(a, "contrast"); eq([a.model().f.coldFirst, kinds(a)], [false, "SCSC"], "default: every round is sauna, then water");
  ok(!a.W.gps.on, "sauna first: GPS stays off on the ready screen"); { const ops = a.render().ops.filter(o => o.op === "text"); const yc = ops.find(o => o.text.startsWith(a.S.ShortCold + "  ")), ys = ops.find(o => o.text.startsWith(a.S.ShortSauna + "  ")); ok(yc && ys && ys.y < yc.y, "ready screen lists the sauna goal first"); } a.press("BACK");
  // plunge first, separate activities
  a = start({}, { rounds: 2, coldFirst: true }); a.askSaunaType = true; a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); a.press("START");
  eq([a.topName(), a.state(), kinds(a)], ["SessionView", 0, "CSCS"], "plunge first: every round is water, then sauna"); ok(a.W.gps.on, "plunge first: GPS is searched on the ready screen");
  { const ops = a.render().ops.filter(o => o.op === "text"); const yc = ops.find(o => o.text.startsWith(a.S.ShortCold + "  ")), ys = ops.find(o => o.text.startsWith(a.S.ShortSauna + "  ")); ok(yc && ys && yc.y < ys.y, "ready screen lists the plunge goal above the sauna goal"); }
  a.render(); a.press("START"); eq([a.state(), a.topName(), M(a, "curKind")], [1, "SessionView", 0], "START goes straight into the water: no sauna question before a plunge"); ok(a.W.session && a.W.session.name === "Morsowanie", "the first activity is the plunge");
  a.wait(30); a.press("START"); a.wait(4); ok(a.has(a.S.LblNext), "transition shows what comes next"); eq([M(a, "curKind"), M(a, "roundNo"), M(a, "roundsLeft")], [1, 1, 1], "next: the sauna of round 1, one more round to go");
  a.press("START"); eq(a.top().view.f.title, a.S.TitleSaunaType, "the sauna type is asked before the sauna"); a.press("DOWN"); a.press("START"); eq(a.state(), 1, "sauna running"); a.wait(60); a.press("START"); a.wait(4);
  eq([M(a, "curKind"), M(a, "roundNo"), M(a, "roundsLeft")], [0, 2, 1], "round 2 starts with the water again"); ok(a.W.gps.on, "GPS on again before the second plunge");
  a.press("START"); a.wait(20); a.press("START"); a.wait(4); a.press("START"); a.press("START"); a.wait(40); a.press("START");
  eq([a.state(), a.topName()], [3, "SummaryView"], "after the fourth phase (a sauna) the session is over"); a.press("START");
  eq(a.W.saved.map(s => [s.name, s.timerSec]), [["Morsowanie", 30], ["Sauna", 60], ["Morsowanie", 20], ["Sauna", 40]], "four activities in the order they happened");
  eq(a.W.saved.map(s => s.fields.sauna_type), [undefined, "Parowa", undefined, "Parowa"], "sauna type on the saunas only");
  const st = a.W.storage.get("seasons").values().next().value; eq([st.get("cold"), st.get("sauna"), st.get("coldTime"), st.get("saunaTime")], [1, 1, 50, 100], "statistics: one entry of each kind, times added up");
  eq(a.W.lostWrites || 0, 0, "nothing written while a recording was stopped"); cleanState(a, "plunge first, separate");
  // plunge first, one activity: laps in the same order, the activity keeps its name
  a = start({}, { rounds: 2, coldFirst: true, combined: true }); toReady(a, "contrast"); for (const d of [30, 60, 20, 40]) { a.press("START"); if (a.state() !== 1) a.wait(3); a.wait(d); a.press("START"); a.wait(4); }
  finishSummary(a, 4); a.wait(61); a.press("START"); eq(a.W.saved.length, 1, "one activity"); eq(a.W.saved[0].lapList.map(l => l.phase), ["Mors", "Sauna", "Mors", "Sauna"], "laps: water, sauna, water, sauna");
  eq([a.W.saved[0].name, a.W.saved[0].fields.rounds, a.W.saved[0].fields.water_temp], ["Sauna", 2, 4], "name, rounds and water temperature of the combined activity"); cleanState(a, "plunge first, combined");
  // no round limit: the plan keeps the chosen order while it grows
  a = start({}, { rounds: 0, coldFirst: true }); toReady(a, "contrast"); for (let i = 0; i < 43; i++) { a.press("START"); if (a.state() !== 1) a.wait(3); a.wait(2); a.press("START"); a.wait(3); }
  eq([a.model().f.idx, M(a, "curKind"), kinds(a).slice(38, 46)], [43, 1, "CSCSCSCS"], "unlimited session: still water, sauna, water, sauna beyond the first 40 phases"); a.press("BACK"); a.press("BACK"); a.press("START"); cleanState(a, "plunge first, unlimited");
  // the new setting fits the smallest screen in both languages: in the list and in its editor
  for (const lang of ["pol", "eng"]) { const s = start({ lang, width: 218 }, {}, true); s.press("START"); s.pick(s.S.MenuSettings); for (let i = 0; i < 3; i++) s.press("DOWN");
    for (const txt of [s.S.SetFirst, s.S.FirstSauna]) { const op = s.render().ops.find(o => o.op === "text" && o.text === txt); ok(op && op.w < 218 * 0.84, `${lang} 218 px, settings list: "${txt}" fits (${op && op.w} px)`); }
    s.press("START"); s.press("DOWN"); const op = s.render().ops.find(o => o.op === "text" && o.text === s.S.FirstCold); ok(op && op.w < 218 * 0.8, `${lang} 218 px, editor: "${s.S.FirstCold}" fits (${op && op.w} px)`); }
  // a watch on which the new setting has never been stored behaves as before: sauna first
  { const o = start({}, { rounds: 2 }); o.W.props.delete("coldFirst"); toReady(o, "contrast"); eq(kinds(o), "SCSC", "setting missing in the stored settings: sauna first"); o.press("BACK"); }
  // the "ready" screen of a session is titled with the mode name ("Sesja" / "Session"), whichever phase comes first; the Sauna mode keeps "Sauna"
  for (const lang of ["pol", "eng"]) for (const coldFirst of [false, true]) for (const width of [218, 260, 454]) { const t = start({ lang, width }, { rounds: 2, coldFirst }, true); toReady(t, "contrast"); const ops = t.render().ops.filter(o => o.op === "text"); const top = ops.reduce((m, o) => (o.y < m.y ? o : m));
    eq([top.text, ops.some(o => o.text === t.S.ActContrast)], [t.S.ModeContrast, false], `${lang} ${width} px, ${coldFirst ? "plunge" : "sauna"} first: the title is the mode name, not the activity name`); ok(top.w < width * 0.62, `${lang} ${width} px: the title fits the narrow top of the screen (${top.w} px)`); t.press("BACK"); }
  { const t = start({}, {}, true); toReady(t, "sauna"); const ops = t.render().ops.filter(o => o.op === "text"); eq(ops.reduce((m, o) => (o.y < m.y ? o : m)).text, t.S.ActSauna, "Sauna mode: the title is still the activity name"); t.press("BACK"); }
  // the setting does not touch the single modes
  for (const m of ["cold", "sauna"]) { a = start({}, { coldFirst: true }); toReady(a, m); eq(kinds(a), m === "cold" ? "C" : "S", `${m} mode is not affected`); a.press("BACK"); }
};

T["4q. Body Battery: brak odczytu nie kasuje ostatniej wartości"] = () => {
  let bb = 60; const a = start({ bb: () => bb }); toReady(a, "cold"); a.press("START"); a.wait(20); bb = null; a.wait(6); a.press("START"); finishSummary(a, 4); a.press("START");
  eq(a.W.saved[0].fields.bb_end, 60, "Body Battery at the end stays the last known value when the history is empty");
  cleanState(a, "bb null");
};

T["4z. Zegarki dotykowe (vívoactive, Venu, D2 Air, Legacy, Approach S50): przesunięcie góra/dół zastępuje UP/DOWN, reszta dotyku wyłączona; zegarki z przyciskami: dotyk wyłączony"] = () => {
  const SIZE = { vivoactive4: 260, vivoactive4s: 218, vivoactive5: 390, vivoactive6: 390, venu: 390, venud: 390, venu2: 416, venu2plus: 416, venu2s: 360, venu3: 454, venu3s: 390, venu441mm: 390, venu445mm: 454, d2air: 390, d2airx10: 416,
    legacyherocaptainmarvel: 218, legacyherofirstavenger: 260, legacysagadarthvader: 260, legacysagarey: 218, approachs50: 390 }, TOUCH_IDS = Object.keys(SIZE);
  const NEW_BUTTON = { instinct3amoled45mm: 390, instinct3amoled50mm: 416, instinctcrossoveramoled: 390 };
  const ids = [...fs.readFileSync(RES + "/manifest.xml", "utf8").matchAll(/<iq:product id="(\w+)"\/>/g)].map(m => m[1]);
  eq([ids.length, TOUCH_IDS.length, TOUCH_IDS.every(i => ids.includes(i)), Object.keys(NEW_BUTTON).every(i => ids.includes(i))], [103, 20, true, true], "103 watches in the manifest: 20 touch watches and 83 with five buttons, the three Instinct AMOLED among them");
  for (const id of ids) { const m = id.match(/^(?:.*?)(\d{3})x\d{3}$/); ok(!m, `${id}: a product id, not a folder name`); }
  for (const d of fs.readdirSync(RES).filter(d => /^resources-/.test(d) && !/^resources-(pol|round-\d+x\d+)$/.test(d))) ok(ids.includes(d.replace("resources-", "")), `${d}: the folder belongs to a watch from the manifest`);
  // 1. The switch is a JSON resource of the build (no language versions): 1 only in the folders of the four touch watches, 0 for everything else.
  const hasSwitch = d => fs.existsSync(`${RES}/${d}/data`) && fs.readdirSync(`${RES}/${d}/data`).some(f => /<jsonData id="TouchUi">/.test(fs.readFileSync(`${RES}/${d}/data/${f}`, "utf8")));
  eq(fs.readdirSync(RES).filter(d => /^resources-/.test(d) && hasSwitch(d)).sort(), TOUCH_IDS.map(i => "resources-" + i).sort(), "the touch switch is set only in the folders of the 20 touch watches");
  ok(/<jsonData id="TouchUi">0<\/jsonData>/.test(fs.readFileSync(RES + "/resources/data/data.xml", "utf8")), "default of the switch: off");
  for (const d of fs.readdirSync(RES).filter(d => /^resources/.test(d) && fs.existsSync(`${RES}/${d}/strings`))) for (const f of fs.readdirSync(`${RES}/${d}/strings`)) ok(!/TouchUi/.test(fs.readFileSync(`${RES}/${d}/strings/${f}`, "utf8")), `${d}/strings/${f}: the switch is not a string (a string would need a copy in every language)`);
  for (const id of ids) { const a = start({ device: id, width: SIZE[id] || NEW_BUTTON[id] || 260 }); eq(a.G.get("gTouchUi"), TOUCH_IDS.includes(id), `${id}: touch control is ${TOUCH_IDS.includes(id) ? "on" : "off"}`); }
  { const a = start(); eq(a.G.get("gTouchUi"), false, "no watch folder at all: touch control off"); }
  for (const lang of ["pol", "eng"]) for (const id of TOUCH_IDS) { const a = start({ device: id, width: SIZE[id], lang }); eq(a.G.get("gTouchUi"), true, `${id}, language ${lang}: touch control on`); }
  for (const lang of ["pol", "eng"]) { const a = start({ device: "fr955", lang }); eq(a.G.get("gTouchUi"), false, `fr955, language ${lang}: touch control off`); }
  for (const bad of [0, 2, 10, 11, -1, 1.5, "", "true", "01", " 1", true, null]) { const a = start({ device: "vivoactive4" }); a.W.json.TouchUi = bad; a.W.callGlobal("initTouchUi"); eq(a.G.get("gTouchUi"), false, `switch value ${JSON.stringify(bad)}: off (only exactly 1 switches touch on)`); }
  { const a = start({ device: "fr955" }); a.W.json.TouchUi = 1; a.W.callGlobal("initTouchUi"); eq(a.G.get("gTouchUi"), true, "control: the value 1 does switch touch on"); }
  // launcher icons in the sizes the Garmin compiler asks for (its warnings of 11.12.2026)
  { const dim = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    for (const [id, n, dir] of [["vivoactive4", 35, "resources-vivoactive4"], ["vivoactive4s", 30, "resources-vivoactive4s"], ["vivoactive5", 56, "resources-vivoactive5"], ["vivoactive6", 54, "resources-round-390x390"],
        ["legacyherofirstavenger", 35, "resources-legacyherofirstavenger"], ["legacysagadarthvader", 35, "resources-legacysagadarthvader"], ["legacyherocaptainmarvel", 30, "resources-legacyherocaptainmarvel"], ["legacysagarey", 30, "resources-legacysagarey"]]) {
      eq(dim(`${RES}/${dir}/drawables/launcher_icon.png`), [n, n], `${id}: launcher icon ${n}x${n}`); if (id !== "vivoactive6") ok(/id="LauncherIcon"/.test(fs.readFileSync(`${RES}/${dir}/drawables/drawables.xml`, "utf8")), `${id}: the icon is declared in its folder`); else ok(!fs.existsSync(`${RES}/resources-vivoactive6/drawables`), "vivoactive6 uses the icon of the 390 px screens"); } }

  // A touch watch has two buttons (START, BACK). The helpers of this file press UP / DOWN: on a touch watch they become swipes.
  const touch = (opts, props, raw) => { const a = start(Object.assign({ device: "vivoactive4" }, opts || {}), props, raw); const p = a.press; a.swipes = 0;
    a.press = k => { if (k === "MENU" || k === "CLOCK") throw new Error("a touch watch has no " + k + " button"); if (k === "UP" || k === "DOWN") a.swipes++; p(k === "UP" ? "SWIPE_DOWN" : k === "DOWN" ? "SWIPE_UP" : k); }; return a; };

  // 2. The same walk-through on a button watch (UP / DOWN) and on every touch watch (swipes) gives the same activity and the same summary.
  const walk = a => { toReady(a, "contrast", 2, 3); a.askFeeling = true; a.press("START"); a.wait(70); a.press("DOWN"); a.press("DOWN"); a.press("UP"); a.wait(5); a.press("START"); a.wait(20); a.press("START"); a.wait(45); a.press("START");
    eq(a.topName(), "NumPickerView", "walk: feeling question at the end"); a.press("UP"); a.press("START"); eq(a.topName(), "SummaryView", "walk: summary"); const summary = a.texts(); a.press("START");
    return JSON.stringify([a.W.saved.map(x => [x.name, x.fields, x.lapList]), summary]); };
  const ref = walk(start({}, { rounds: 1, combined: true }));
  eq([JSON.parse(ref)[0].length, JSON.parse(ref)[0][0][2].length, /water_temp|sauna_temp/.test(ref)], [1, 2, true], "walk on the button watch: one activity with two laps and its fields");
  for (const id of TOUCH_IDS) for (const sm of [null, "key", "full", "fr955"]) { const a = touch({ device: id, width: SIZE[id], swipeMode: sm }, { rounds: 1, combined: true }); const got = walk(a);
    ok(a.swipes >= 8, `${id}: the walk used ${a.swipes} swipes and no UP / DOWN button`);
    if (SIZE[id] === 260) eq(got, ref, `${id} (swipe right as ${sm || "touch event"}): same activity and summary as on a button watch`);
    else eq(JSON.parse(got)[0], JSON.parse(ref)[0], `${id} (swipe right as ${sm || "touch event"}): same activity as on a button watch`); }

  // 3. Number and list questions: swipe down = UP, swipe up = DOWN.
  { const b = start(), t = touch(); for (const a of [b, t]) { a.press("START"); a.pick(a.S.ModeCold); } const v0 = b.top().view.f.value; eq(t.top().view.f.value, v0, "water temperature: same start value");
    b.press("UP"); t.press("SWIPE_DOWN"); eq([b.top().view.f.value !== v0, t.top().view.f.value], [true, b.top().view.f.value], "swipe down changes the value like UP");
    for (let i = 0; i < 3; i++) { b.press("DOWN"); t.press("SWIPE_UP"); } eq(t.top().view.f.value, b.top().view.f.value, "swipe up changes the value like DOWN");
    b.press("START"); t.press("START"); for (let i = 0; i < 2; i++) { b.press("DOWN"); t.press("SWIPE_UP"); } eq([t.top().view.f.value, t.has(t.S.TitleWaterType)], [b.top().view.f.value, true], "water type list scrolls with swipes"); }

  // 4. During a phase a swipe only changes the data screen. It never discards, not even while the red warning is shown.
  { const a = touch({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(40); const page = () => a.top().view.f.page; const seen = [page()];
    for (let i = 0; i < 4; i++) { a.press("SWIPE_UP"); seen.push(page()); } eq(seen, [0, 1, 2, 3, 0], "swipe up walks through the four data screens");
    a.press("SWIPE_DOWN"); eq(page(), 3, "swipe down goes back"); a.press("SWIPE_UP"); a.wait(4);
    a.press("BACK"); ok(a.model().f.backArmedMs !== null && a.has(a.S.HintDiscardPhaseTouch) && !a.has(a.S.HintDiscardPhase), "red warning with the hint for touch watches (hold, not UP)");
    const st = a.state(); a.press("SWIPE_DOWN"); a.press("SWIPE_UP"); a.press("SWIPE_DOWN"); eq([a.W.discarded.length, a.state(), a.W.session !== null && a.W.session.recording], [0, st, true], "swipes during the warning do not discard the phase");
    a.wait(4); a.press("BACK_HOLD"); eq([a.W.discarded.length, a.W.saved.length], [1, 0], "BACK held 1.5 s discards the phase on a touch watch too");
    // the same presses on a button watch: UP during the warning discards (unchanged)
    const b = start({}, { rounds: 2 }); toReady(b, "contrast"); b.press("START"); b.wait(40); b.press("BACK"); ok(b.has(b.S.HintDiscardPhase) && !b.has(b.S.HintDiscardPhaseTouch), "button watch: hint names UP"); b.press("UP"); eq(b.W.discarded.length, 1, "button watch: UP during the warning still discards"); }

  for (const id of ["legacysagarey", "legacyherofirstavenger", "venu2s", "venu3s", "venu2plus", "venu3"]) for (const lang of ["pol", "eng"]) { const t = touch({ device: id, width: SIZE[id], lang }, { rounds: 2 }); toReady(t, "contrast"); t.press("START"); t.wait(20); t.press("BACK");
    const hint = t.render().ops.find(o => o.op === "text" && o.text === t.S.HintDiscardPhaseTouch); ok(hint && hint.w < SIZE[id] * 0.86, `${id} ${lang}: the "hold to discard" hint fits (${hint ? hint.w : "missing"} of ${SIZE[id]} px)`);
    t.press("BACK_HOLD"); eq(t.W.discarded.length, 1, `${id} ${lang}: BACK held discards the phase`); }
  for (const id of Object.keys(NEW_BUTTON)) { const b = start({ device: id, width: NEW_BUTTON[id], amoled: true }, { rounds: 1, combined: true }); const got = walk(b); eq(JSON.parse(got)[0], JSON.parse(ref)[0], `${id}: the same walk with UP / DOWN gives the same activity`);
    const c = start({ device: id, width: NEW_BUTTON[id], amoled: true, swipeMode: "fr955" }, { rounds: 2 }); toReady(c, "contrast"); c.press("START"); c.wait(20); const s0 = JSON.stringify([c.state(), c.top().view.f.page, c.W.stack.length]);
    for (const g of ["SWIPE", "SWIPE_UP", "SWIPE_DOWN", "SWIPE_LEFT", "TAP", "HOLD"]) c.press(g); eq(JSON.stringify([c.state(), c.top().view.f.page, c.W.stack.length]), s0, `${id}: touch does nothing`); }

  // 5. Everything else on the touch screen is ignored on a touch watch as well: taps, long touches, swipes to the side.
  const OTHER = ["TAP", "HOLD", "SWIPE_LEFT", "SWIPE", "TAP", "SWIPE", "HOLD"];
  const snap = a => JSON.stringify([a.topName(), a.W.stack.length, a.model() ? [a.model().f.state, a.model().f.idx, a.model().f.pendingSave, a.model().f.backArmedMs !== null] : null, a.W.saved.length, a.W.discarded.length, a.W.session ? a.W.session.recording : null, a.top().view.f.value, a.top().view.f.focus, a.top().view.f.page]);
  const untouched = (a, where) => { const before = snap(a); for (const g of OTHER) a.press(g); ok(!a.W.leftBySystem && a.W.stack.length > 0, `${where}: the app is still open`); eq(snap(a), before, `${where}: taps and side swipes change nothing`); };
  for (const sm of [null, "key", "full", "fr955"]) for (const combined of [false, true]) { const a = touch({ swipeMode: sm }, { rounds: 1, combined, askSauna: true }); a.askFeeling = true; const tag = `touch watch, ${combined ? "one activity" : "separate"}, swipe right=${sm || "touch event"}`;
    untouched(a, `${tag} home`); a.press("START"); untouched(a, `${tag} menu`); a.pick(a.S.ModeContrast); untouched(a, `${tag} water temperature`); a.press("START"); untouched(a, `${tag} water type`); a.press("START"); untouched(a, `${tag} ready`);
    a.press("START"); untouched(a, `${tag} sauna temperature`); a.press("START"); a.wait(30); untouched(a, `${tag} sauna phase`); a.press("DOWN"); untouched(a, `${tag} data screen`); a.press("BACK"); untouched(a, `${tag} red warning`); a.wait(4);
    a.press("START"); if (!combined) { untouched(a, `${tag} feeling`); a.press("START"); } untouched(a, `${tag} transition`); a.wait(4); a.press("START"); a.wait(20); untouched(a, `${tag} water phase`); a.press("START"); untouched(a, `${tag} last question`); a.press("START");
    eq(a.topName(), "SummaryView", `${tag}: summary reached with START, BACK and swipes only`); untouched(a, `${tag} summary`); a.press("START"); a.pick(a.S.MenuStats); untouched(a, `${tag} stats`); a.press("BACK"); a.pick(a.S.MenuSettings); untouched(a, `${tag} settings`);
    eq(a.W.saved.length, combined ? 1 : 2, `${tag}: activities saved`); }

  // 6. Settings and stats with swipes.
  { const b = start({}, {}, true), t = touch({}, {}, true); for (const a of [b, t]) { a.press("START"); a.pick(a.S.MenuSettings); a.press("START"); a.press("UP"); a.press("UP"); a.press("DOWN"); a.press("START"); for (let i = 0; i < 3; i++) a.press("DOWN"); a.press("START"); a.press("DOWN"); a.press("START"); }
    eq([t.W.props.get("coldTarget"), t.W.props.get("coldFirst")], [b.W.props.get("coldTarget"), b.W.props.get("coldFirst")], "goal editor and settings list work with swipes as with UP / DOWN"); ok(t.W.props.get("coldTarget") !== 600 && t.W.props.get("coldFirst") === true, "both settings really changed"); }
  { const day = 86400, base = Math.floor(1814400000 / day) * day; const mkS = () => new Map([["seasons", new Map([[2026, new Map([["cold", 3], ["sauna", 1], ["coldTime", 400], ["saunaTime", 600], ["longest", 200], ["longestSauna", 600]])], [2027, new Map([["cold", 1], ["sauna", 0], ["coldTime", 100], ["saunaTime", 0], ["longest", 100], ["longestSauna", 0]])]])]]);
    for (const id of ["vivoactive4s", "legacysagadarthvader", "venu2s", "approachs50", "d2airx10", "venu445mm"]) for (const lang of ["pol", "eng"]) { const t = touch({ device: id, width: SIZE[id], lang, storage: mkS(), epoch: base + 241 * day }); t.press("START"); t.pick(t.S.MenuStats);
      if (t.has(t.S.HintYearsTouch)) { const before = t.texts().join("|"); const hint = t.render().ops.find(o => o.op === "text" && o.text === t.S.HintYearsTouch); ok(hint.w < SIZE[id] * 0.8, `${id} ${lang}: the swipe hint fits (${hint.w} px)`); ok(!t.has(t.S.HintYears), `${id} ${lang}: no UP / DOWN in the hint`); t.press("SWIPE_UP"); const mid = t.texts().join("|"); t.press("SWIPE_DOWN"); eq([mid !== before, t.texts().join("|")], [true, before], `${id} ${lang}: swipes switch between seasons`); }
      else ok(false, `${id} ${lang}: stats with two seasons should show the swipe hint`); } }

  // 7. First screen: a swipe down opens the button test (as UP does), START leaves it.
  { const t = touch(); t.press("SWIPE_DOWN"); eq(t.topName(), "DiagView", "touch watch: swipe down on the first screen opens the button test"); t.press("SWIPE"); t.press("TAP"); eq(t.topName(), "DiagView", "the test stays open"); ok(t.has("touch on") && !t.has("touch off"), "the test screen says that touch control is on"); t.press("START"); eq(t.topName(), "HomeView", "START leaves the test");
    for (const w of [218, 260, 466]) { const b = start({ width: w }); b.press("UP"); const hint = b.render().ops.find(o => o.op === "text" && /touch off/.test(o.text)); ok(hint && hint.w < w * 0.86 && !b.has("touch on"), `button watch ${w} px: the test screen says "touch off" and the line fits`); } }

  // 8. Button watches: the swipes that work on a touch watch do nothing at all (the whole touch screen stays off).
  for (const id of ["fr955", "fenix7", "fenix8solar51mm", "fr165", "epix2pro47mm", "instinct3amoled45mm", "instinct3amoled50mm", "instinctcrossoveramoled"].filter(i => ids.includes(i))) { const a = start({ device: id }, { rounds: 2 }); const s0 = snap(a); a.press("SWIPE_DOWN"); eq(snap(a), s0, `${id}: swipe down on the first screen does nothing`);
    toReady(a, "contrast"); a.press("START"); a.wait(30); const s1 = snap(a); for (const g of ["SWIPE_UP", "SWIPE_DOWN", "SWIPE_LEFT", "TAP", "HOLD"]) a.press(g); eq(snap(a), s1, `${id}: swipes during a phase do nothing`);
    a.press("BACK"); const s2 = snap(a); a.press("SWIPE_DOWN"); a.press("SWIPE_UP"); eq([snap(a), a.W.discarded.length], [s2, 0], `${id}: swipes during the red warning do nothing`); }
};

T["4za. Audyt 1.3.1: wyciszenie alarmu przyciskiem BACK, długie przytrzymanie BACK zgłaszane na różne sposoby, sesja bez żadnej fazy, GPS, odmowa zapisu"] = () => {
  const alarms = a => a.W.vibes.filter(x => x.kind === "alarm").length;
  // 1. The first BACK during a limit alarm only silences it, until the phase ends.
  for (const dev of [null, "vivoactive4"]) { const tag = dev ? "touch watch" : "button watch";
    const a = start({ device: dev || undefined }, { coldLimit: 120, coldTarget: 60 }); toReady(a, "cold"); a.press("START"); a.wait(125); const n0 = alarms(a);
    ok(n0 >= 1 && a.model().f.limitTime === true && a.has(a.S.LblLimit), `${tag}: time alarm sounds`);
    a.press("BACK"); eq([a.model().f.alarmMuted, a.model().f.backArmedMs, a.state(), a.W.session.recording], [true, null, 1, true], `${tag}: first BACK silences the alarm and does not start the "end session" warning`);
    a.wait(60); eq(alarms(a), n0, `${tag}: no alarm vibration for the rest of the phase`);
    ok(a.has(a.S.LblLimit) && a.render().ops.some(o => o.op === "circle" && o.color === 0xFF0000), `${tag}: the red ring and the word stay`);
    a.press("BACK"); ok(a.model().f.backArmedMs !== null, `${tag}: the next BACK is the ordinary one (red warning)`); a.press("BACK"); eq(a.state(), 3, `${tag}: third BACK ends the session`); a.press("START"); a.press("START"); eq(a.W.saved.length, 1, `${tag}: activity saved`); }
  { // a new phase sounds again; heart-rate alarm
    const a = start({}, { rounds: 2, saunaLimit: 60, hrLimit: 0 }); toReady(a, "contrast"); a.press("START"); a.wait(65); const n1 = alarms(a); ok(n1 >= 1, "sauna 1: alarm"); a.press("BACK"); a.wait(30); eq(alarms(a), n1, "sauna 1: silenced");
    a.press("START"); a.wait(4); a.press("START"); a.wait(10); a.press("START"); a.wait(4); a.press("START"); eq([a.state(), a.model().f.alarmMuted], [1, false], "sauna 2 started: the silencing does not carry over"); a.wait(65); ok(alarms(a) > n1, "sauna 2: the alarm sounds again"); }
  { const a = start({}, { hrLimit: 120 }); a.hr.v = 80; toReady(a, "sauna"); a.press("START"); a.wait(10); eq(alarms(a), 0, "heart rate below the limit: quiet"); a.hr.v = 140; a.wait(20); const n = alarms(a); ok(n >= 1 && a.model().f.limitHr, "heart-rate alarm sounds");
    a.press("BACK"); a.wait(40); eq([alarms(a), a.model().f.backArmedMs], [n, null], "heart-rate alarm silenced by BACK"); a.hr.v = 90; a.wait(5); a.hr.v = 150; a.wait(20); eq(alarms(a), n, "stays silent when the heart rate rises again in the same phase"); }
  { const a = start({}, { coldLimit: 60, rounds: 1 }); toReady(a, "contrast"); a.press("START"); a.wait(4); a.press("START"); a.wait(4); a.press("START"); a.wait(70); ok(a.model().f.limitTime, "alarm in the plunge of a session");
    a.press("BACK_HOLD"); eq([a.W.discarded.length, a.state()], [1, 2], "BACK held during an alarm still discards the phase"); }
  { const a = start({}, { coldLimit: 60 }); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("BACK"); ok(a.model().f.backArmedMs !== null && !a.model().f.alarmMuted, "no alarm: BACK is the ordinary one"); }

  // 2. A long hold of BACK is recognised when the button is released, whatever the watch sends afterwards - and it acts exactly once.
  for (const hm of [undefined, "no-key", "menu"]) for (const order of [undefined, "down-key-up"]) for (const dev of [null, "vivoactive4"]) { if (hm && order) continue; const tag = `hold reported as ${hm || "release + key"}${order ? ", key before release" : ""}, ${dev ? "touch" : "button"} watch`;
    let a = start({ device: dev || undefined, holdMode: hm, keyOrder: order }, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20);
    a.press("BACK_HOLD"); eq([a.W.discarded.length, a.state(), a.model().f.backArmedMs], [1, 2, null], `${tag}: phase discarded once, session goes on`);
    a.press("BACK"); ok(a.model().f.backArmedMs !== null, `${tag}: a short BACK right after the hold works normally`); a.wait(4);
    a.press("START"); a.wait(5); a.press("START"); eq(a.W.saved.length, 1, `${tag}: the repeated phase is saved`);
    // on a question a held BACK skips exactly one question
    a = start({ device: dev || undefined, holdMode: hm, keyOrder: order }); a.press("START"); a.pick(a.S.ModeContrast); const t0 = a.top().view.f.title; a.press("BACK_HOLD"); const t1 = a.top().view.f.title; ok(a.topName() === "NumPickerView" && t1 !== t0, `${tag}: held BACK skips the first question`);
    a.press("START"); const t2 = a.top().view.f.title; ok(t2 !== t1 && t2 !== t0, `${tag}: and only that one (${t0} -> ${t1} -> ${t2})`);
    // in the menu a held BACK leaves exactly one level
    a = start({ device: dev || undefined, holdMode: hm, keyOrder: order }); a.press("START"); a.pick(a.S.MenuSettings); const depth = a.W.stack.length; a.press("BACK_HOLD"); eq([a.W.stack.length, a.topName()], [depth - 1, "Menu:" + a.S.AppName], `${tag}: held BACK in the settings goes back one level`); }
  { // a swipe (2 ms "press") right after a handled hold stays ignored, on the watch that reports no key event for a hold
    const a = start({ holdMode: "no-key", swipeMode: "fr955" }, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.press("BACK_HOLD"); const before = JSON.stringify([a.state(), a.model().f.backArmedMs, a.W.stack.length]);
    for (let i = 0; i < 3; i++) a.press("SWIPE"); eq(JSON.stringify([a.state(), a.model().f.backArmedMs, a.W.stack.length]), before, "swipes after a hold do nothing");
    const k = start({ holdMode: "no-key", swipeMode: "key" }, { rounds: 2 }); toReady(k, "contrast"); k.press("START"); k.wait(20); k.press("BACK_HOLD"); k.wait(3); k.press("SWIPE"); eq([k.state(), k.model().f.backArmedMs], [2, null], "a swipe delivered as a bare BACK key after a hold does nothing"); }

  // 3. A session in which every phase was discarded ends in the menu: no summary and no empty activity.
  for (const combined of [false, true]) { const tag = combined ? "one activity" : "separate activities";
    const a = start({}, { rounds: 2, combined }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("BACK_HOLD"); a.press("BACK"); a.press("BACK");
    eq([a.model(), a.topName(), a.W.saved.length, a.W.session], [null, "Menu:" + a.S.AppName, 0, null], `${tag}: discarded phase, then BACK twice: back in the menu, nothing saved`); cleanState(a, `empty session, ${tag}`);
    const st = a.W.storage.get("seasons"); ok(!st || [...st.values()].every(d => d.get("sauna") === 0 && d.get("cold") === 0), `${tag}: nothing in the stats`);
    // with one counted phase the summary is shown as before
    const b = start({}, { rounds: 2, combined }); b.askFeeling = true; toReady(b, "contrast"); b.press("START"); b.wait(30); b.press("START"); if (!combined) b.press("START"); b.wait(3); b.press("START"); b.wait(10); b.press("BACK_HOLD"); b.press("BACK"); b.press("BACK");
    if (combined) b.press("START"); eq(b.topName(), "SummaryView", `${tag}: one phase counted, the next discarded: summary`); b.press("START"); eq(b.W.saved.length, 1, `${tag}: the counted phase is saved`); }

  // 4. A very short last plunge: the GPS does not keep searching on the feeling and summary screens.
  { const a = start({ gpsFixAfter: 500 }, { gps: 1 }); a.askFeeling = true; toReady(a, "cold"); ok(a.W.gps.on, "GPS searching before the plunge"); a.press("START"); a.wait(4); ok(a.W.gps.on, "still searching 4 s into the plunge"); a.press("START"); eq([a.topName(), a.W.gps.on], ["NumPickerView", false], "plunge ended: GPS off on the feeling question"); }

  // 5. The watch refuses to save (save() answers "no"): the recording is not left open and the app goes on.
  { const a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.W.saveReturnsFalse = true; a.press("START");
    eq([a.W.session, a.W.saved.length, a.model().f.rec.f.savedCount, a.state()], [null, 0, 0, 2], "refused save: recording closed, nothing counted as saved, session goes on"); a.W.saveReturnsFalse = false;
    a.wait(5); a.press("START"); a.wait(10); a.press("START"); eq(a.W.saved.length, 1, "the next phase is recorded and saved normally"); ok(!a.W.warnings.length, "no API misuse: " + a.W.warnings[0]); }
};

T["4zb. Audyt 1.4.0 (2): zamknięcie aplikacji w trakcie sesji, zapamiętany START, pasek faz przy 20 rundach, dane z zegarka i telefonu poza zakresem, rzadkie ścieżki"] = () => {
  const SIZES = [218, 240, 260, 280, 360, 390, 416, 454, 466];
  const seasonsEmpty = a => { const st = a.W.storage.get("seasons"); return !st || [...st.values()].every(d => d.get("sauna") === 0 && d.get("cold") === 0); };

  // 1. The watch closes the app in the middle of a session.
  { // one-activity session: the totals of the session are written, like on the summary screen
    const a = start({}, { rounds: 3, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(120); a.press("START"); a.wait(10); a.press("START"); a.wait(60); a.press("START"); a.wait(5);
    eq([a.state(), a.W.saved.length, a.W.session !== null], [2, 0, true], "one-activity session: in a transition, recording open");
    a.stop(); const s = a.W.saved[0] || { fields: {} };
    eq([a.W.saved.length, s.fields.rounds, s.fields.cold_time, s.fields.sauna_time], [1, 1, 60, 120], "closed in a transition: one activity with rounds and both times");
    const st = a.W.storage.get("seasons"); ok(st && [...st.values()].some(d => d.get("sauna") === 1 && d.get("cold") === 1), "closed in a transition: the session is in the stats"); cleanState(a, "closed in a transition"); }
  { // closed during a phase: that phase is booked and counted in the totals
    const a = start({}, { rounds: 3, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(120); a.press("START"); a.wait(10); a.press("START"); a.wait(45); a.stop();
    const s = a.W.saved[0] || { fields: {} }; eq([a.W.saved.length, s.fields.rounds, s.fields.sauna_time], [1, 1, 120], "closed during the plunge: saved with the totals"); near(s.fields.cold_time, 45, 1, "closed during the plunge: the running plunge is counted"); cleanState(a, "closed during a phase"); }
  { // every phase was discarded: nothing worth keeping, and the recording must not stay open
    const a = start({}, { rounds: 2, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("BACK_HOLD");
    eq([a.state(), a.W.session !== null], [2, true], "one-activity session after a discarded phase: recording open (paused)");
    a.stop(); eq([a.W.saved.length, a.W.session], [0, null], "closed with every phase discarded: no empty activity, recording closed"); ok(seasonsEmpty(a), "closed with every phase discarded: nothing in the stats"); cleanState(a, "closed, all discarded"); }
  { // discarded, then a real phase, then closed: saved
    const a = start({}, { rounds: 2, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("BACK_HOLD"); a.wait(4); a.press("START"); a.wait(50); a.stop();
    eq(a.W.saved.length, 1, "closed after a discarded and a repeated phase: saved"); near(a.W.saved[0].fields.sauna_time, 50, 1, "only the repeated phase is counted"); cleanState(a, "closed, repeated phase"); }
  { // single mode, summary on screen, the feeling already answered
    const a = start(); toReady(a, "cold"); a.press("START"); a.wait(60); a.press("START"); finishSummary(a, 5); eq(a.topName(), "SummaryView", "summary shown");
    a.stop(); eq([a.W.saved.length, (a.W.saved[0] || { fields: {} }).fields.feeling], [1, 5], "closed on the summary: the answered feeling is in the activity"); cleanState(a, "closed on the summary"); }
  { // separate activities: closed while the feeling question of a phase is open
    const a = start({}, { rounds: 2 }); a.askFeeling = true; toReady(a, "contrast"); a.press("START"); a.wait(60); a.press("START");
    ok(a.has(a.S.TitleFeeling) && a.W.session !== null, "feeling question open, activity not saved yet"); a.stop(); eq([a.W.saved.length, a.W.session], [1, null], "closed on the feeling question: the phase is saved"); cleanState(a, "closed on the feeling question"); }

  // 2. A START remembered while the watch was still writing the previous activity.
  { const a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.advance(60500); a.press("START");
    eq([a.state(), a.W.saved.length], [2, 1], "sauna saved, transition"); a.advance(1000, 100); a.press("START");
    ok(a.model().f.queuedStartMs !== null && a.state() === 2 && a.has(a.S.HintQueued), "START during the write: remembered");
    a.advance(2100, 100); eq([a.state(), a.model().f.queuedStartMs !== null], [2, true], "just after the write window, before the next tick: still waiting");
    const vib = a.W.vibes.length; a.press("START"); eq([a.state(), a.W.session !== null], [1, true], "a second START at that moment starts the plunge at once");
    a.advance(3000, 100); eq([a.state(), a.model().f.queuedStartMs, a.W.warnings.length, a.W.vibes.length - vib], [1, null, 0, 1], "the remembered START is dropped: the phase is not started a second time");
    near(a.call(a.model(), "elapsedSec"), 3, 1, "the plunge counts from the second START"); a.advance(57000); a.press("START"); eq(a.W.saved.length, 2, "plunge saved"); near(a.W.saved[1].timerSec, 60, 1, "with its full time"); }
  { // ... and the session is ended instead (BACK twice)
    const a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.advance(60500); a.press("START"); a.advance(500, 100); a.press("START"); ok(a.model().f.queuedStartMs !== null, "START remembered");
    a.press("BACK"); a.press("BACK"); eq([a.state(), a.topName()], [3, "SummaryView"], "BACK twice: summary"); a.wait(6);
    eq([a.state(), a.model().f.queuedStartMs, a.W.session, a.W.saved.length], [3, null, null, 1], "no phase starts behind the summary"); a.press("START"); cleanState(a, "queued START, session ended"); }
  { // ... and on the "ready" screen of a second session started right after the first was saved
    const a = start(); toReady(a, "cold"); a.press("START"); a.advance(30500); a.press("START"); finishSummary(a, 4); a.press("START"); toReadyFromMenu(a, "cold"); a.press("START");
    ok(a.model().f.queuedStartMs !== null && a.state() === 0, "second session: START remembered on the ready screen"); a.press("BACK"); eq([a.model(), a.topName()], [null, "Menu:" + a.S.AppName], "BACK there leaves; nothing starts"); a.wait(5); cleanState(a, "queued START, cancelled"); eq(a.W.saved.length, 1, "only the first activity exists"); }

  // 3. Phase bar of a session: never wider than 56 % of the screen, never on the ring - also with 20 rounds.
  for (const width of SIZES) for (const rounds of [1, 2, 3, 6, 10, 12, 13, 14, 15, 16, 20]) { const a = start({ width }, { rounds }); toReady(a, "contrast"); a.press("START"); a.wait(30);
    const ops = a.render().ops; const label = ops.find(o => o.op === "text" && o.text.startsWith(a.S.LblRound)); const bars = ops.filter(o => o.op === "rect" && label && o.y > label.y && o.y < label.y + label.h && o.h <= Math.max(3, Math.floor(width / 65)) + 1 && o.w <= width * 0.56);
    const dim = bars.filter((b, i) => bars.findIndex(c => c.x === b.x) === i); const left = Math.min(...dim.map(b => b.x)), right = Math.max(...dim.map(b => b.x + b.w)); const cy = width / 2, rad = width / 2 - (2 + Math.floor(width / 28) + 2);
    const half = Math.sqrt(Math.max(0, rad * rad - Math.pow(cy - dim[0].y, 2)));
    eq(dim.length, rounds * 2, `${width}px, ${rounds} rounds: one segment per phase`);
    ok(right - left <= Math.floor(width * 0.56) && dim.every(b => b.w >= 2), `${width}px, ${rounds} rounds: bar ${right - left}px wide (limit ${Math.floor(width * 0.56)}), segments ${dim[0].w}px`);
    ok(left >= cy - half && right <= cy + half, `${width}px, ${rounds} rounds: the bar stays inside the ring`);
    ok(Math.abs((left + right) / 2 - cy) <= 1.5, `${width}px, ${rounds} rounds: the bar is centred`); }

  // 4. A phase of 100 minutes and more: the timer steps down to a smaller font and still fits.
  for (const width of SIZES) { const a = start({ width }, { saunaTarget: 0 }); toReady(a, "sauna"); a.press("START"); a.wait(5); const timer = () => a.render().ops.find(o => o.op === "text" && /^\d+:\d\d$/.test(o.text) && /^FNum/.test(o.font));
    a.model().f.phaseStartMs -= 5990 * 1000; a.wait(1); const t99 = timer(); a.wait(10); const t100 = timer(); a.model().f.phaseStartMs -= 54000 * 1000; a.wait(1); const t1000 = timer();
    ok(/^99:/.test(t99.text) && t99.font === "FNumL" && t99.w <= width * 0.74, `${width}px: 99 minutes in the big font`);
    ok(/^100:/.test(t100.text) && t100.font !== "FNumL" && t100.w <= width * 0.74, `${width}px: 100 minutes in a smaller font (${t100.font}, ${t100.w}px of ${Math.floor(width * 0.74)})`);
    ok(/^1000:/.test(t1000.text) && t1000.w <= width * 0.80, `${width}px: 1000 minutes still drawn (${t1000.font}, ${t1000.w}px)`); a.press("DOWN"); a.render(); }

  // 5. Settings that arrive from the phone app in another type.
  { const a = start(); const get = (k, d) => a.call("Cfg", "get", [k, d]);
    a.W.props.set("coldTarget", "300"); eq(get("coldTarget", 600), 300, "a number sent as text is read as a number");
    a.W.props.set("coldTarget", "abc"); eq(get("coldTarget", 600), 600, "text that is no number: the default");
    a.W.props.set("coldTarget", new F(240.7)); eq(get("coldTarget", 600), 240, "a decimal number is cut to a whole one");
    a.W.props.set("gps", true); eq(get("gps", 0), 1, "a switch reads as 1"); a.W.props.set("gps", false); eq(get("gps", 1), 0, "... or 0");
    eq(get("noSuchSetting", 7), 7, "an unknown setting: the default"); a.W.props.set("rounds", null); eq(get("rounds", 3), 3, "an empty value: the default");
    a.W.props.set("coldTarget", "120"); a.W.props.set("rounds", 3); toReady(a, "cold"); ok(a.has("2:00"), "goal sent as text \"120\": the ready screen shows 2:00"); a.press("START"); a.wait(121); ok(a.W.vibes.some(v => v.kind === "double"), "... and the goal vibration comes after 2 minutes"); }
  for (const [given, rounds, unlimited] of [[99, 20, false], [-3, 0, true], [0, 0, true], [20, 20, false]]) { const a = start({}, { rounds: given }); toReady(a, "contrast"); eq([a.model().f.rounds, a.model().f.unlimited, a.model().f.plan.length], [rounds, unlimited, 40 * (rounds === 0 ? 1 : rounds / 20)], `rounds setting ${given}: taken as ${rounds}${unlimited ? " (no limit)" : ""}`); a.render(); }

  // 6. Keys the app does not use, touch events without a meaning, the button test while it closes.
  { const a = start(); a.press("UP"); eq(a.topName(), "DiagView", "button test open"); const d = a.top().delegate;
    eq(a.call(d, "onKey", [{ getKey: () => 1, getType: () => 0 }]), false, "LIGHT key: not taken by the app (the watch switches its light)"); ok(a.has("key KEY1"), "the button test lists the unknown key by its number");
    for (const ev of ["onRelease", "onDrag", "onFlick"]) eq(a.call(d, ev, [{}]), true, `${ev}: swallowed`);
    a.G.set("gDiag", null); ok(a.render().ops.some(o => o.op === "text" && o.text === "BUTTON TEST"), "the button test still draws while it is closing (no lines)"); }
  { const a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); const d = a.top().delegate; const snap = () => JSON.stringify([a.state(), a.model().f.idx, a.model().f.backArmedMs, a.top().view.f.page, a.W.stack.length]); const before = snap();
    for (const ev of ["onRelease", "onDrag", "onFlick"]) a.call(d, ev, [{}]); eq(a.call(d, "onKey", [{ getKey: () => 1, getType: () => 0 }]), false, "LIGHT during a phase: left to the watch"); eq(snap(), before, "none of them changes anything during a phase"); }

  // 7. Ticks that come late (the watch was busy).
  { const a = start({}, { interval: 30, coldLimit: 0 }); toReady(a, "cold"); a.press("START"); a.wait(10); const v0 = a.W.vibes.length; a.advance(120000, 120000);
    ok(a.W.vibes.length - v0 <= 1, `one tick 2 minutes late: the missed interval vibrations are not replayed (${a.W.vibes.length - v0})`); near(a.call(a.model(), "elapsedSec"), 130, 1, "the phase time is right all the same"); a.wait(30); ok(a.W.vibes.length - v0 >= 1, "and the next interval vibrates again");
    a.press("START"); finishSummary(a, 4); a.W.clock += 61500; eq(a.call(a.model(), "recLeft"), 0, "\"60 s after leaving\" asked after its time: 0, not a negative number"); ok(a.has(a.S.SumTitle), "the summary draws with the plain title"); a.wait(1); eq(a.call(a.model(), "recLeft"), null, "the next tick closes the measurement"); }

  // 8. Time of day with the 12-hour setting.
  { const a = start({ is24: false, tz: 0 }); const at = (h, m) => { a.W.epoch = 20800 * 86400 + h * 3600 + m * 60; return a.call("Util", "clockStr"); };
    eq([at(0, 5), at(1, 7), at(11, 59), at(12, 0), at(12, 30), at(13, 7), at(23, 59)], ["12:05", "1:07", "11:59", "12:00", "12:30", "1:07", "11:59"], "12-hour clock: midnight and noon read 12");
    a.W.is24 = true; eq([at(0, 5), at(13, 7)], ["0:05", "13:07"], "24-hour clock"); }

  // 9. Weather from the watch: missing and impossible values are left out one by one.
  { const one = w => { const a = start({ weather: w }); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("START"); eq(a.W.saved.length, 1, "plunge saved whatever the weather data"); const f = a.W.saved[0].fields; return [f.air_temp, f.feels_like, f.wind, f.humidity]; };
    eq(one({ temperature: -3, feelsLikeTemperature: -8.4, windSpeed: 4.2, relativeHumidity: 81 }), [-3, -8, 15, 81], "complete weather: four fields");
    eq(one({ temperature: null, feelsLikeTemperature: -8.4, windSpeed: null, relativeHumidity: 81 }), [undefined, -8, undefined, 81], "air and wind missing: the other two are stored");
    eq(one({ temperature: -3, feelsLikeTemperature: null, windSpeed: 4.2, relativeHumidity: null }), [-3, undefined, 15, undefined], "feels-like and humidity missing");
    eq(one({ temperature: 150, feelsLikeTemperature: -120, windSpeed: 90, relativeHumidity: 140 }), [undefined, undefined, undefined, undefined], "impossible values (150 °C, -120 °C, 324 km/h, 140 %): none stored");
    eq(one({ temperature: null, feelsLikeTemperature: null, windSpeed: null, relativeHumidity: null }), [undefined, undefined, undefined, undefined], "all four missing: no weather"); }

  // 10. Sensor callbacks with nothing in them.
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(40); const m = a.model(); const hrv = m.f.hrvMs; ok(hrv !== null, "variability measured");
    for (const data of [null, {}, { heartRateData: null }, { heartRateData: { heartBeatIntervals: null } }, { heartRateData: { heartBeatIntervals: [] } }]) a.call(m, "onBeats", [data]); eq(m.f.hrvMs, hrv, "empty beat data: the last value stays, nothing breaks");
    a.call(m, "onBeats", [{ heartRateData: { heartBeatIntervals: [null, 50, 5000, 100000] } }]); eq(m.f.hrvMs, hrv, "impossible beat intervals are ignored");
    m.f.gpsFix = false; for (const info of [null, { accuracy: null }, { accuracy: 0 }, { accuracy: 2 }]) a.call(m, "onPosition", [info]); eq(m.f.gpsFix, false, "no position, or a poor one: no GPS fix"); a.call(m, "onPosition", [{ accuracy: 3 }]); eq(m.f.gpsFix, true, "a usable position: GPS fix"); }

  // 11. Body Battery that is not known at the start and appears later.
  { let bb = null; const a = start({ bb: () => bb }, { rounds: 2, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(10); a.press("UP"); ok(a.has(a.S.LblBB) && a.texts().includes("--"), "body page: no Body Battery yet");
    bb = 58; a.wait(6); eq([a.model().f.bbStart, a.model().f.bbNow], [null, 58], "a reading arrives during the session"); ok(a.texts().includes("58"), "body page: shows the value alone, no arrow");
    a.press("BACK"); a.press("BACK"); finishSummary(a, 4); ok(a.texts().includes("-- → 58"), "summary: unknown before, 58 after"); a.press("START"); eq([a.W.saved[0].fields.bb_start, a.W.saved[0].fields.bb_end], [undefined, 58], "activity: only the \"after\" field"); }

  // 12. Stored data in an unexpected shape.
  { const rec = n => new Map([["cold", n], ["sauna", 0], ["coldTime", 60 * n], ["saunaTime", 0], ["longest", 60], ["longestSauna", 0]]);
    const storage = new Map([["seasons", new Map([[2024, rec(4)], ["2025", rec(9)], [2026, rec(6)], [2023, rec(3)], [2025, rec(5)]])]]); const a = start({ storage, epoch: 1795284000 });
    eq(a.call("Stats", "seasons"), [2026, 2025, 2024, 2023], "seasons stored in any order come out newest first; a key that is no year is ignored");
    a.press("START"); a.pick(a.S.MenuStats); ok(a.has("SEZON 2026/27"), "stats open on the newest season"); a.press("DOWN"); ok(a.has("SEZON 2025/26") && a.texts().includes("5"), "next: 2025/26"); a.press("UP"); a.press("UP"); ok(a.has("SEZON 2023/24"), "UP from the newest wraps to the oldest"); }
  { const a = start(); eq([a.call("Util", "fmtTime", [-5]), a.call("Util", "fmtTime", [null]), a.call("Util", "fmtTime", [0]), a.call("Util", "fmtTime", [6000])], ["0:00", "--", "0:00", "100:00"], "time text: negative, unknown, zero, 100 minutes"); }
  for (const [wt, st, showW, showS] of [[99, 500, "30", "120"], [-40, 3, "-2", "40"]]) { const a = start({ storage: new Map([["last", new Map([["wt", wt], ["st", st], ["wtype", 1], ["stype", 0]])]]) }, { rounds: 1 }); a.press("START"); a.pick(a.S.ModeContrast);
    ok(a.texts().includes(showW), `remembered water temperature ${wt}: the question starts at ${showW}`); a.press("START"); a.press("START"); ok(a.texts().includes(showS), `remembered sauna temperature ${st}: the question starts at ${showS}`); }

  // 13. The watch refuses parts of a recording.
  { const a = start(); a.W.failField = "hrv_rmssd"; toReady(a, "cold"); a.press("START"); eq([a.state(), a.W.session, a.W.discarded.length], [1, null, 1], "a field cannot be created: the half-made recording is dropped, the phase runs");
    a.wait(30); a.render(); a.press("START"); finishSummary(a, 4); ok(a.has(a.S.SumDone), "summary: nothing to save"); a.press("START"); eq([a.W.saved.length, a.topName()], [0, "Menu:" + a.S.AppName], "back in the menu, nothing saved"); ok(seasonsEmpty(a), "nothing in the stats"); cleanState(a, "field failure"); }
  { const a = start(); a.W.failField = "air_temp"; toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("START"); const f = (a.W.saved[0] || { fields: {} }).fields;
    eq([a.W.saved.length, f.water_temp, f.air_temp, f.feels_like], [1, 4, undefined, undefined], "a weather field cannot be created: the plunge is saved without weather"); cleanState(a, "weather field failure"); }
  { const a = start(); delete a.TB.ActivityRecording; toReady(a, "sauna"); a.press("START"); a.wait(30); eq([a.state(), a.W.session], [1, null], "no recording on this watch: the phase runs all the same"); a.press("START"); finishSummary(a, 4); a.press("START"); eq([a.W.saved.length, a.topName()], [0, "Menu:" + a.S.AppName], "... and ends in the menu"); cleanState(a, "no recording module"); }
  { const a = start({}, { coldTarget: 20, coldLimit: 40 }); toReady(a, "cold"); a.W.failBacklight = true; a.press("START"); a.wait(25); eq(a.G.get("Util").members.get("lightOffAt"), null, "backlight refused at the goal: nothing to switch off later"); a.wait(30); ok(a.model().f.limitTime && a.W.vibes.some(v => v.kind === "alarm"), "the alarm still vibrates"); a.render(); }
  { const a = start({}, { coldTarget: 20, coldLimit: 26 }); toReady(a, "cold"); a.press("START"); a.wait(21); ok(a.G.get("Util").members.get("lightOffAt") !== null && a.W.lightOn, "light on at the goal"); a.W.failBacklight = true; a.wait(6); eq(a.G.get("Util").members.get("lightOffAt"), null, "refused when asked again at the alarm: the app stops tracking the light"); }
  { const a = start({}, { rounds: 2, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(5); const r = a.model().f.rec; a.call(r, "setTotals", [300, 70000, 90000]); eq([r.f.vRounds, r.f.vColdTime, r.f.vSaunaTime], [255, 65000, 65000], "totals beyond what the activity fields can hold are capped"); }

  // 14. A button pressed again while a screen is closing.
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); const flow = a.W.app.f.flow; const depth = a.W.stack.length;
    a.call(flow, "finish", [true]); a.call(flow, "finish", [true]); a.call(flow, "cancel", []); eq([a.W.stack.length, a.topName(), a.W.saved.length], [depth - 1, "Menu:" + a.S.AppName, 1], "summary closed twice: one screen closed, one activity"); cleanState(a, "double close"); }
  { const a = start(); toReady(a, "cold"); const flow = a.W.app.f.flow; const depth = a.W.stack.length; a.call(flow, "cancel", []); a.call(flow, "cancel", []); eq([a.W.stack.length, a.topName()], [depth - 1, "Menu:" + a.S.AppName], "ready screen left twice: one screen closed"); cleanState(a, "double cancel"); }

  // 15. The session screen is still drawn for a moment after the last phase (the feeling question slides in over it).
  for (const page of [0, 1, 2, 3]) { const a = start({}, { rounds: 1 }); a.askFeeling = true; toReady(a, "contrast"); a.press("START"); a.wait(20); a.press("START"); a.press("START"); a.wait(3); a.press("START"); a.wait(20); for (let i = 0; i < page; i++) a.press("DOWN");
    a.press("START"); eq([a.state(), a.has(a.S.TitleFeeling), a.W.stack.length], [3, true, 4], `page ${page}: last phase ended, feeling question on top`); const top = a.W.stack.pop(); let err = null; try { a.render(); } catch (e) { err = e.message; } a.W.stack.push(top);
    eq(err, null, `page ${page}: the session screen underneath draws without an error`); a.press("START"); eq(a.topName(), "SummaryView", `page ${page}: summary follows`); }

  // 16. Launcher icons in the sizes the Garmin compiler asked for (its warnings of 17.12.2026 for version 1.4.0).
  { const dim = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    const want = { instinct3amoled45mm: 60, venu2plus: 70, approachs50: 56, venu: 60, venu2: 70, venu3: 70, d2air: 60, venu2s: 61, d2airx10: 70, venud: 60, instinctcrossoveramoled: 38, venu3s: 70 };
    for (const id in want) { const dir = `${RES}/resources-${id}/drawables`; eq(fs.existsSync(dir + "/launcher_icon.png") ? dim(dir + "/launcher_icon.png") : null, [want[id], want[id]], `${id}: launcher icon ${want[id]}x${want[id]}`); ok(fs.existsSync(dir + "/drawables.xml") && /id="LauncherIcon"/.test(fs.readFileSync(dir + "/drawables.xml", "utf8")), `${id}: the icon is declared in its folder`); }
    for (const d of fs.readdirSync(RES).filter(d => /^resources/.test(d) && fs.existsSync(`${RES}/${d}/drawables`))) { const [w, h] = dim(`${RES}/${d}/drawables/launcher_icon.png`); ok(w === h && fs.readdirSync(`${RES}/${d}/drawables`).sort().join() === "drawables.xml,launcher_icon.png", `${d}: one square icon and its declaration, nothing else`); }
    for (const id of ["instinct3amoled45mm", "instinctcrossoveramoled"]) ok(!fs.existsSync(`${RES}/resources-${id}/data`), `${id}: an icon folder only - no touch switch on a five-button watch`); }
  // 17. A watch that lacks parts of the system the app only uses when they exist.
  { const strip = { "no user profile": a => { delete a.TB.UserProfile; }, "no activity monitor": a => { delete a.TB.ActivityMonitor; }, "no sensor history": a => { delete a.TB.SensorHistory; }, "no weather": a => { delete a.TB.Weather; },
      "no backlight control": a => { delete a.TB.Attention.backlight; }, "histories that return nothing": a => { a.TB.SensorHistory.getBodyBatteryHistory = () => null; a.TB.SensorHistory.getStressHistory = () => null; a.W.stress = null; },
      "no sensor data at all": a => { a.TB.Sensor.getInfo = () => null; a.TB.ActivityMonitor.getInfo = () => null; }, "heart rate only from the activity": a => { a.TB.Sensor.getInfo = () => ({}); },
      "no burn-in flag (older firmware)": a => { a.W.amoled = undefined; }, "no anti-aliasing": a => { a.W.noAntiAlias = true; } };
    for (const what in strip) { const a = start({}, { rounds: 1, coldTarget: 20, coldLimit: 30, combined: what.length % 2 === 0 }); strip[what](a); toReady(a, "contrast"); a.render(); a.press("START"); a.wait(25); a.render(); for (let i = 0; i < 4; i++) { a.press("DOWN"); a.render(); }
      a.press("START"); a.wait(3); a.render(); a.press("START"); a.wait(35); a.render(); a.press("START"); if (a.topName() !== "SummaryView") finishSummary(a, 4); a.render(); a.press("START");
      eq([a.topName(), a.W.saved.length >= 1, a.W.warnings.length], ["Menu:" + a.S.AppName, true, 0], `${what}: a whole session runs and is saved`); cleanState(a, what); }
    { const a = start({}, {}); delete a.TB.UserProfile; toReady(a, "sauna"); eq(a.model().f.maxHr, 180, "no user profile: the heart-rate colours use 180 as the maximum"); }
    { const a = start({}, {}); a.TB.Sensor.getInfo = () => ({}); a.hr.v = 91; toReady(a, "sauna"); a.press("START"); a.wait(3); eq(a.model().f.hr, 91, "heart rate missing from the sensor: taken from the activity"); }
    { const a = start({}, {}); a.TB.Sensor.getInfo = () => null; a.TB.Activity.getActivityInfo = () => null; toReady(a, "sauna"); a.press("START"); a.wait(3); eq(a.model().f.hr, null, "no heart rate anywhere: shown as --"); ok(a.texts().includes("--"), "... on the screen"); }
    { const a = start({ amoled: true }); const u = k => a.call("Util", k); const on = [u("iceColor"), u("heatColor")]; a.W.amoled = undefined; ok(JSON.stringify([u("iceColor"), u("heatColor")]) !== JSON.stringify(on) && u("isAmoled") === false, "no burn-in flag: the 64-colour palette is used"); } }

  // 18. The stats screen drawn before the watch told it that it is shown.
  { const a = start(); a.press("START"); a.pick(a.S.MenuStats); a.top().view.f.list = []; ok(a.has("SEZON"), "stats: the list of seasons is built when it is missing"); }

  // 19. Body Battery text on the data page.
  { const a = start({ bb: () => 61 }, {}); toReady(a, "sauna"); a.press("START"); a.wait(6); const v = a.top().view; const text = (s, n) => { a.model().f.bbStart = s; a.model().f.bbNow = n; return a.call(v, "bbText"); };
    eq([text(null, null), text(null, 58), text(62, 62), text(62, 58)], ["--", "58", "62", "62 → 58"], "Body Battery: unknown, known only now, unchanged, changed"); }
};
T["4zc. Wersja 1.5.0: temperatura w nazwie aktywności (ustawienie), sesje przekazywane do Naawyki na telefonie"] = () => {
  const names = a => a.W.saved.map(s => s.name);
  const obj = m => m instanceof Map ? Object.fromEntries([...m].map(([k, v]) => [k, obj(v)])) : Array.isArray(m) ? m.map(obj) : m;
  const outbox = a => obj(a.W.storage.get("outbox") || []);
  const lastSent = a => obj(a.W.sent[a.W.sent.length - 1]);
  const plunge = (a, secs, feeling) => { toReady(a, "cold"); a.press("START"); a.wait(secs); a.press("START"); finishSummary(a, feeling === undefined ? 4 : feeling); a.press("START"); };
  const again = (a, mode, secs) => { toReadyFromMenu(a, mode); a.press("START"); a.wait(secs); a.press("START"); finishSummary(a, 4); a.press("START"); };

  // ---- A. Temperature in the name of the activity ----
  { const a = start(); plunge(a, 30); eq(names(a), ["Morsowanie"], "setting off (default): plain name, as before"); eq(a.W.saved[0].fields.water_temp, 4, "the temperature stays in its field"); }
  { const a = start({}, { tempInName: true }); plunge(a, 30); eq(names(a), ["Morsowanie 4°C"], "setting on: the water temperature follows the name"); eq(a.W.saved[0].fields.water_temp, 4, "... and stays in its field"); }
  { const a = start({}, { tempInName: true }); toReady(a, "cold", -5); a.press("START"); a.wait(20); a.press("START"); finishSummary(a, 4); a.press("START"); eq(names(a), ["Morsowanie -1°C"], "a temperature below zero keeps its minus"); }
  { const a = start({}, { tempInName: true }); toReady(a, "sauna"); const t = a.model().f.saunaTemp; a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("START"); eq(names(a), [`Sauna ${t}°C`], "sauna: its temperature follows the name"); ok(t >= 40, "a sauna temperature was entered"); }
  { const a = start({ lang: "eng" }, { tempInName: true }); plunge(a, 30); eq(names(a), ["Cold plunge 4°C"], "English name with the temperature"); }
  { const a = start({ lang: "eng", units: "statute" }, { tempInName: true }); toReady(a, "cold"); const c = a.model().f.waterTemp; a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("START");
    eq(names(a), [`Cold plunge ${Math.round(c * 9 / 5 + 32)}°F`], "a watch set to Fahrenheit names the activity in °F"); eq(a.W.saved[0].fields.water_temp, c, "the field stays in °C"); }
  { const a = start({}, { tempInName: true }); a.press("START"); a.pick(a.S.ModeCold); a.press("BACK"); a.press("START"); eq(a.model().f.waterTemp, null, "temperature question skipped"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("START");
    eq(names(a), ["Morsowanie"], "no temperature entered: plain name, nothing invented"); }
  { const a = start({}, { tempInName: true, rounds: 2 }); toReady(a, "contrast"); const st = a.model().f.saunaTemp; for (let i = 0; i < 4; i++) { a.press("START"); a.wait(30); a.press("START"); a.wait(4); }
    eq(names(a), [`Sauna ${st}°C`, "Morsowanie 4°C", `Sauna ${st}°C`, "Morsowanie 4°C"], "session, separate activities: every activity with its own temperature"); }
  { const a = start({}, { tempInName: true, rounds: 2, combined: true }); toReady(a, "contrast"); const st = a.model().f.saunaTemp; for (let i = 0; i < 4; i++) { a.press("START"); a.wait(30); a.press("START"); a.wait(4); } finishSummary(a, 4); a.press("START");
    eq(names(a), [`Sauna ${st}°C`], "session as one activity: named after the sauna with its temperature only"); eq(a.W.saved[0].fields.water_temp, 4, "the water temperature is in its field"); }
  { const a = start({}, { rounds: 2, combined: true }); toReady(a, "contrast"); for (let i = 0; i < 4; i++) { a.press("START"); a.wait(30); a.press("START"); a.wait(4); } finishSummary(a, 4); a.press("START"); eq(names(a), ["Sauna"], "session as one activity, setting off: plain name"); }
  { // temperature asked before every sauna: the one-activity name carries the first one
    const a = start({}, { tempInName: true, rounds: 2, combined: true, askSauna: true }); a.askSaunaTemp = true; a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); eq(a.topName(), "SessionView", "ready screen without a sauna temperature yet");
    a.press("START"); ok(a.has(a.S.TitleSaunaT), "temperature question before the first sauna"); a.press("UP"); const first = a.top().view.f.value; a.press("START"); if (a.topName() !== "SessionView") a.press("START"); eq(a.W.session.name, `Sauna ${first}°C`, "the recording is named with the first sauna's temperature");
    a.wait(30); a.press("START"); a.wait(3); a.press("START"); a.wait(20); a.press("START"); a.wait(3); a.press("START"); if (a.has(a.S.TitleSaunaT)) { a.press("UP"); a.press("UP"); a.press("START"); } if (a.topName() !== "SessionView") a.press("START");
    a.wait(20); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); a.press("START"); eq(names(a), [`Sauna ${first}°C`], "a later, different sauna temperature does not rename the activity"); }
  { // session starting with the plunge, temperature asked before every sauna: not known when the recording is created
    const a = start({}, { tempInName: true, rounds: 1, combined: true, askSauna: true, coldFirst: true }); a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START"); a.press("START"); eq([a.state(), a.W.session.name], [1, "Sauna"], "plunge first, sauna temperature still unknown: plain name"); }
  { const a = start({}, { tempInName: true, rounds: 1, combined: true, coldFirst: true }); toReady(a, "contrast"); const st = a.model().f.saunaTemp; a.press("START"); eq([a.state(), a.W.session.name], [1, `Sauna ${st}°C`], "plunge first, sauna temperature asked before the session: in the name"); }
  { const a = start({}, { tempInName: "1" }); plunge(a, 20); eq(names(a), ["Morsowanie 4°C"], "the setting sent by the phone app as text still works"); }
  ok(names(start()).length === 0, "nothing saved by merely starting the app");

  // ---- B. Sessions handed to the phone ----
  { const a = start(); eq([a.W.sent.length, a.W.phoneCb !== null], [0, true], "app start: listens for the phone, sends nothing when nothing waits");
    plunge(a, 95, 5); const m = lastSent(a); const e = Math.floor(a.W.epoch);
    eq([a.W.sent.length, m.app, m.v, m.items.length], [1, "brrn", 1, 1], "after a plunge: one message with one entry");
    eq(m.items[0], { id: "c" + (e - 95), kind: "cold", start: e - 95, secs: 95, count: 1, temp: 4, feeling: 5 }, "the entry: id, kind, start (Unix time), seconds, count, °C, feeling");
    eq(outbox(a), m.items, "the entry waits on the watch until the phone confirms it");
    ok(a.phone(new Map([["app", "naawyki"], ["ack", ["c" + (e - 95)]]])), "the phone confirms"); eq(outbox(a), [], "confirmed: removed from the watch");
    const b = start({ storage: a.W.storage }); eq(b.W.sent.length, 0, "next app start: nothing left to send");
    eq(a.W.saved[0].name, "Morsowanie", "the activity itself is untouched"); cleanState(a, "after a confirmed plunge"); }
  { // never confirmed: sent again on every start and after the next session, together with the new one
    const a = start(); plunge(a, 60); const first = outbox(a)[0]; const b = start({ storage: a.W.storage, epoch: a.W.epoch + 86400 }); eq([b.W.sent.length, lastSent(b).items], [1, [first]], "not confirmed: sent again when the app starts");
    b.press("START"); again(b, "sauna", 300); const items = lastSent(b).items; eq([items.length, items[0], items[1].kind, items[1].secs, items[1].id], [2, first, "sauna", 300, "s" + (Math.floor(b.W.epoch) - 300)], "after the next session: both entries in one message, oldest first");
    ok(items[1].temp >= 40 && items[1].feeling === 4 && items[1].count === 1, "sauna entry: temperature, feeling, one entry");
    b.phone(new Map([["app", "naawyki"], ["ack", [first.id]]])); eq(outbox(b).map(i => i.kind), ["sauna"], "the phone confirms one of two: the other keeps waiting");
    b.phone(new Map([["app", "naawyki"], ["ack", ["s" + (Math.floor(b.W.epoch) - 300), "x999"]]])); eq(outbox(b), [], "confirmed with an unknown id alongside: removed, the unknown id ignored"); }
  { // the phone is away
    const a = start({ phone: false }); plunge(a, 40); eq([a.W.sent.length, outbox(a).length], [0, 1], "no phone connected: nothing sent, the entry waits");
    a.W.phone = true; a.phone(new Map([["app", "naawyki"], ["sync", 1]])); eq([a.W.sent.length, lastSent(a).items.length], [1, 1], "the phone asks (sync): the waiting entry is sent");
    a.phone(new Map([["app", "naawyki"], ["ack", [outbox(a)[0].id]], ["sync", 1]])); eq([outbox(a), a.W.sent.length, lastSent(a)], [[], 2, { app: "brrn", v: 1, items: [] }], "confirmation and sync together: removed first, then the request is answered with an empty list"); }
  { // messages that are not for this purpose, or broken
    const a = start(); plunge(a, 40); const before = JSON.stringify(outbox(a)); const sent = a.W.sent.length; const id = outbox(a)[0].id;
    for (const bad of [null, "ack", 5, [id], new Map(), new Map([["ack", [id]]]), new Map([["app", "other"], ["ack", [id]]]), new Map([["app", 7], ["ack", [id]]]), new Map([["app", "naawyki"]]), new Map([["app", "naawyki"], ["ack", id]]), new Map([["app", "naawyki"], ["ack", [null, 5, [id], "c1"]]]), new Map([["app", "naawyki"], ["ack", null], ["sync", null]])]) a.phone(bad);
    eq([JSON.stringify(outbox(a)), a.W.sent.length], [before, sent], "twelve foreign or broken messages: nothing removed, nothing sent, no error"); a.render(); }
  { // a whole session, separate activities: one entry per kind with the totals and the last feeling of that kind
    const a = start({}, { rounds: 3 }); a.askFeeling = true; toReady(a, "contrast"); const st = a.model().f.saunaTemp; const feel = [3, 5, 4, 2, 5, 1]; const at = [];
    for (let i = 0; i < 6; i++) { a.press("START"); if (a.topName() !== "SessionView") a.press("START"); at.push(Math.floor(a.W.epoch)); a.wait(i % 2 === 0 ? 100 : 20); a.press("START"); finishSummary(a, feel[i]); a.wait(3); }
    eq(a.topName(), "SummaryView", "summary"); a.press("START"); const m = lastSent(a);
    eq(m.items, [{ id: "c" + at[1], kind: "cold", start: at[1], secs: 60, count: 3, temp: 4, feeling: 1 }, { id: "s" + at[0], kind: "sauna", start: at[0], secs: 300, count: 3, temp: st, feeling: 5 }], "three rounds: two entries, totals of each kind, its last feeling");
    eq([a.W.sent.length, a.W.saved.length], [1, 6], "one message for the session, six activities in Garmin Connect"); }
  { // one-activity session: the feeling of the session goes to both entries; a discarded phase is not counted
    const a = start({}, { rounds: 2, combined: true }); toReady(a, "contrast"); a.press("START"); a.wait(50); a.press("BACK_HOLD"); a.wait(3); a.press("START"); const t1 = Math.floor(a.W.epoch); a.wait(100); a.press("START"); a.wait(3); a.press("START"); a.wait(25); a.press("START"); a.wait(3); a.press("BACK"); a.press("BACK"); finishSummary(a, 2); a.press("START");
    const it = lastSent(a).items; eq(it.map(i => [i.kind, i.secs, i.count, i.feeling]), [["cold", 25, 1, 2], ["sauna", 100, 1, 2]], "one activity: both entries, the discarded 50 s not counted, the session's feeling"); eq(it[1].start, t1, "the sauna entry starts with the phase that counted"); ok(it.every(i => Number.isInteger(i.start) && Number.isInteger(i.secs)), "whole seconds only"); }
  { // nothing to hand over
    const a = start(); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("BACK_HOLD"); eq([a.W.sent.length, outbox(a)], [0, []], "a discarded plunge: nothing for the phone");
    again(a, "cold", 30); a.W.sent.length = 0; a.W.storage.delete("outbox"); toReadyFromMenu(a, "sauna"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("BACK"); a.press("BACK");
    eq([a.W.saved.length, a.W.sent.length, outbox(a)], [1, 0, []], "a sauna discarded on the summary: nothing for the phone");
    toReadyFromMenu(a, "cold"); a.press("BACK"); eq([a.W.sent.length, outbox(a)], [0, []], "a session left on the ready screen: nothing for the phone"); }
  { // feeling and temperature skipped: the entry simply has no such values
    const a = start(); a.press("START"); a.pick(a.S.ModeCold); a.press("BACK"); a.press("START"); a.press("START"); a.wait(45); a.press("START"); finishSummary(a, null); a.press("START");
    eq(Object.keys(lastSent(a).items[0]).sort(), ["count", "id", "kind", "secs", "start"], "skipped temperature and feeling are left out, not sent as empty values"); }
  { // the watch closes the app in the middle of a session
    const a = start({}, { rounds: 3 }); toReady(a, "contrast"); a.press("START"); a.wait(120); a.press("START"); a.wait(5); a.press("START"); a.wait(40); a.stop();
    eq(outbox(a).map(i => [i.kind, i.secs, i.count]), [["cold", 40, 1], ["sauna", 120, 1]], "closed by the watch: what was recorded is handed over"); cleanState(a, "closed with the link"); }
  { // the limits of the waiting list
    const e = 1795284000; const old = n => new Map([["id", "c" + n], ["kind", "cold"], ["start", n], ["secs", 60], ["count", 1]]);
    const storage = new Map([["outbox", [...Array(25).keys()].map(i => old(e - 86400 - i))]]); const a = start({ storage, epoch: e }); eq(lastSent(a).items.length, 25, "25 entries waiting from before: sent as they are");
    plunge(a, 30); const box = outbox(a); eq([box.length, box[19].id, box[0].id], [20, "c" + e, "c" + (e - 86400 - 6)], "after the next session: the 20 newest are kept, the new one among them");
    const st2 = new Map([["outbox", [old(e - 31 * 86400), old(e - 30 * 86400 - 1), old(e - 29 * 86400), old(e - 5)]]]); const b = start({ storage: st2, epoch: e }); plunge(b, 30);
    eq(outbox(b).map(i => i.start), [e - 29 * 86400, e - 5, e], "entries older than 30 days are dropped when a new one is added"); }
  { // unexpected content in the storage
    for (const junk of ["text", 7, new Map([["a", 1]])]) { const a = start({ storage: new Map([["outbox", junk]]) }); eq(a.W.sent.length, 0, `outbox holding ${typeof junk === "object" ? "a dictionary" : JSON.stringify(junk)}: treated as empty at start`); plunge(a, 30); eq(outbox(a).length, 1, "... and replaced by a proper list after a session"); } }
  { // a list with broken entries among good ones (Monkey C cannot catch a wrong type, so they must be filtered)
    const e = 1795284000; const good = new Map([["id", "c" + (e - 500)], ["kind", "cold"], ["start", e - 500], ["secs", 60], ["count", 1]]);
    const storage = new Map([["outbox", [5, "x", null, [1], new Map(), new Map([["id", "c1"]]), new Map([["id", 7], ["start", e]]), new Map([["id", "c2"], ["start", "soon"]]), good]]]); const a = start({ storage, epoch: e });
    eq(lastSent(a).items.map(i => i.id), ["c" + (e - 500)], "eight broken entries in the storage: only the complete one is sent"); a.phone(new Map([["app", "naawyki"], ["ack", ["zzz"]]])); plunge(a, 30);
    eq(outbox(a).map(i => i.id), ["c" + (e - 500), "c" + e], "... and after a session the list holds the good one and the new one"); a.phone(new Map([["app", "naawyki"], ["ack", ["c" + (e - 500), "c" + e]]])); eq(outbox(a), [], "both confirmed"); }
  { // the watch refuses
    const a = start(); a.W.failTransmit = true; plunge(a, 30); eq([a.W.saved.length, a.topName(), outbox(a).length, a.W.sent.length], [1, "Menu:" + a.S.AppName, 1, 0], "transmit fails: the session ends normally, the entry waits"); cleanState(a, "transmit failure");
    const b = start({ beforeBoot: (x, W) => { W.failRegister = true; } }); plunge(b, 30); eq([b.W.phoneCb, b.W.sent.length, outbox(b).length], [null, 1, 1], "listening for the phone refused: entries are still sent");
    const c = start({ beforeBoot: x => { delete x.TB.Communications.registerForPhoneAppMessages; } }); plunge(c, 30); eq([c.W.phoneCb, c.W.sent.length], [null, 1], "a watch without phone-app messages: entries are still sent");
    const d = start({ beforeBoot: (x, W) => { W.failTransmit = true; }, storage: new Map([["outbox", [new Map([["id", "c5"], ["kind", "cold"], ["start", 1795284000], ["secs", 60], ["count", 1]])]]]) }); eq([d.topName(), d.W.sent.length], ["HomeView", 0], "transmit fails at app start: the app starts all the same"); }
  { // the permission the feature needs
    ok(/<iq:uses-permission id="Communications"\/>/.test(fs.readFileSync(RES + "/manifest.xml", "utf8")), "manifest: Communications permission present"); }
};

T["4zd. Wersja 1.6.0: ustawienie „Duży tekst” – większe pismo na każdym ekranie, układ dopasowany, zwykły rozmiar bez zmian"] = () => {
  const TEXT = ["FXt", "FTiny", "FSmall", "FMed", "FRow"], LARGE = TEXT.map(f => f + "B");
  const ops = a => a.render().ops, texts = a => ops(a).filter(o => o.op === "text");
  const fontsOf = a => [...new Set(texts(a).map(o => String(o.font)))];
  const onlyNormal = a => !fontsOf(a).some(f => LARGE.includes(f)), onlyLarge = a => !fontsOf(a).some(f => TEXT.includes(f)) && fontsOf(a).some(f => LARGE.includes(f));
  const op = (a, t) => texts(a).find(o => o.text === t), opIn = (a, t) => texts(a).find(o => o.text.includes(t));
  const big = (opts, props) => start(opts || {}, Object.assign({ bigText: true }, props || {}));
  const Y = (a, f) => Math.floor(a.W.height * f + 1e-9);
  const view = a => a.top().view.f;

  // ---- A. The same walk through the app in both sizes: every screen uses one set of fonts only ----
  const walk = (a, good, tag) => { const at = name => ok(good(a), `${tag}: ${name}`);
    at("start screen"); a.press("START"); at("main menu"); a.pick(a.S.MenuSettings); at("settings"); a.press("START"); at("number picker"); a.press("BACK"); a.press("DOWN"); a.press("DOWN"); a.press("DOWN"); a.press("START"); at("list picker"); a.press("BACK"); a.press("BACK");
    a.pick(a.S.MenuStats); at("statistics"); a.press("BACK"); a.pick(a.S.ModeContrast); at("water temperature"); a.press("START"); at("water type"); a.press("START"); at("sauna temperature"); a.press("START"); at("ready"); a.press("START"); a.wait(20); at("phase");
    for (const p of ["time", "session", "body"]) { a.press("DOWN"); at("page " + p); } a.press("DOWN"); a.press("BACK"); at("phase after the first BACK"); a.wait(5); a.press("START"); a.wait(10); at("transition"); a.press("BACK"); at("transition after the first BACK"); a.wait(5);
    a.press("START"); a.wait(20); a.press("START"); a.wait(3); a.press("START"); a.wait(10); a.press("BACK"); a.press("BACK"); a.askFeeling = true; if (a.topName() === "NumPickerView") { at("feeling"); a.press("START"); } eq(a.topName(), "SummaryView", `${tag}: summary reached`); at("summary, countdown"); a.wait(61); at("summary"); };
  { const a = start({}, { rounds: 2, combined: true }); eq([a.modVar("Util", "big"), a.call("Util", "sz", [1, 2])], [false, 1], "setting off (default): normal text"); walk(a, onlyNormal, "normal"); }
  { const a = big({}, { rounds: 2, combined: true }); eq([a.modVar("Util", "big"), a.call("Util", "sz", [1, 2])], [true, 2], "setting on: large text"); walk(a, onlyLarge, "large"); }
  { const a = big({ lang: "eng", width: 218 }, { rounds: 2, combined: true }); walk(a, onlyLarge, "large, 218 px, English"); }
  { const a = big({ width: 454, amoled: true, device: "venu3" }, { rounds: 2, combined: true }); const kp = a.press; a.press = k => kp(k === "UP" ? "SWIPE_DOWN" : k === "DOWN" ? "SWIPE_UP" : k); walk(a, onlyLarge, "large, touch watch"); }
  // the large fonts are larger: every text font, on every screen size
  for (const w of [218, 240, 260, 280, 360, 390, 416, 454, 466]) { const n = start({ width: w }), b = big({ width: w }); const h = (a, id) => a.call("Util", "font", [id]).line;
    ok([0, 1, 2, 3, 7].every(id => h(b, id) > h(n, id)), `${w} px: each of the five text fonts is taller in large text`); ok([4, 5, 6].every(id => h(b, id) === h(n, id)), `${w} px: the number fonts are the same`); }

  // ---- B. Switching: on the watch at once (test 8), from the phone through onSettingsChanged ----
  { const a = start(); a.press("START"); ok(onlyNormal(a), "menu in normal text"); a.W.props.set("bigText", true); ok(onlyNormal(a), "a changed property alone changes nothing"); const u0 = a.W.updates; a.call(a.W.app, "onSettingsChanged", []);
    ok(onlyLarge(a), "onSettingsChanged (settings sent from the phone): large text at once"); ok(a.W.updates > u0, "... and the screen is redrawn"); a.W.props.set("bigText", false); a.call(a.W.app, "onSettingsChanged", []); ok(onlyNormal(a), "and back"); }
  { const a = big(); a.W.props.set("bigText", "yes"); a.call(a.W.app, "onSettingsChanged", []); eq(a.modVar("Util", "big"), false, "a value that is not a boolean counts as off"); }

  // ---- C. Phase screen ----
  { const n = start(), b = big(); for (const a of [n, b]) { toReady(a, "cold"); a.press("START"); a.wait(30); }
    ok(ops(n).some(o => o.op === "line") && ops(b).some(o => o.op === "line"), "heart-rate line drawn in both sizes"); eq([op(n, "70").font, op(b, "70").font, op(n, "4°C").font, op(b, "4°C").font], ["FSmall", "FSmallB", "FSmall", "FSmallB"], "heart rate and temperature in the bold font of their size");
    n.press("BACK"); b.press("BACK"); ok(n.has(n.S.HintDiscardPhase) && ops(n).some(o => o.op === "line"), "normal text, first BACK: one warning line, the chart stays");
    ok(op(b, b.S.HintEnd) && op(b, b.S.HintDiscardUp) && !b.has(b.S.HintDiscardPhase), "large text, first BACK: the warning in two lines"); ok(!ops(b).some(o => o.op === "line"), "... in place of the heart-rate chart"); ok(op(b, "70") && op(b, "4°C"), "... heart rate and temperature stay");
    eq([op(b, b.S.HintEnd).y, op(b, b.S.HintDiscardUp).y, op(b, b.S.HintEnd).color], [Y(b, 0.60), Y(b, 0.68), 0xFF0000], "two red lines under the timer"); ok(!opIn(b, b.S.LblGoal), "the goal line gives way to the warning");
    b.press("UP"); ok(b.state() !== 1, "UP after BACK still discards the phase"); }
  { const a = big({ device: "vivoactive5", width: 390, amoled: true }); toReady(a, "cold"); a.press("START"); a.wait(10); a.press("BACK"); ok(op(a, a.S.HintEnd) && op(a, a.S.HintDiscardHold) && !a.has(a.S.HintDiscardUp), "touch watch, large text: second line says \"hold\""); }
  { // a long temperature gets the next smaller font, a usual one does not
    const mk = (f, opts) => { const a = f(Object.assign({ histTemp: 38.4 }, opts)); a.press("START"); a.pick(a.S.ModeCold); a.press("BACK"); a.press("START"); a.wait(9); a.press("START"); a.wait(30); return a; };
    const c = mk(big, {}), f = mk(big, { units: "statute" }), nf = mk(o => start(o), { units: "statute" });
    eq([op(c, "~38°C").font, op(c, "70").font], ["FSmallB", "FSmallB"], "large text, \"~38°C\" (5 characters): bold font"); eq([op(f, "~100°F").font, op(f, "70").font], ["FTinyB", "FTinyB"], "large text, \"~100°F\" (6 characters): both numbers in the smaller font"); eq(op(nf, "~100°F").font, "FSmall", "normal text: always the bold font"); }
  { const n = start({}, { rounds: 3 }), b = big({}, { rounds: 3 }); for (const a of [n, b]) { toReady(a, "contrast"); a.press("START"); a.wait(5); }
    eq([opIn(n, n.S.LblRound).y, opIn(b, b.S.LblRound).y], [Y(n, 0.175), Y(b, 0.175)], "round number on the same line in both sizes"); eq([opIn(n, n.S.LblRound).font, opIn(b, b.S.LblRound).font], ["FXt", "FXtB"], "in the font of its size"); }

  // ---- D. Data pages ----
  { const n = start(), b = big(); for (const a of [n, b]) { toReady(a, "cold"); a.press("START"); a.wait(30); a.press("DOWN"); }
    const rows = a => texts(a).filter(o => String(o.font).startsWith("FRow") && (o.just & 3) === 2).map(o => o.text);
    eq(rows(n).length, 5, "normal text, time page: five rows"); ok(rows(n).includes(n.S.LblHrv), "... with the variability"); eq(rows(b).length, 4, "large text, time page: four rows"); ok(!rows(b).includes(b.S.LblHrv), "... the variability is left to the body page");
    eq([opIn(n, n.S.LblTime.toUpperCase ? n.S.LblTime : "").font, texts(b).find(o => o.font === "FXtB") !== undefined], ["FXt", true], "page title in the font of its size");
    n.press("DOWN"); b.press("DOWN"); n.press("DOWN"); b.press("DOWN"); eq([rows(n).length, rows(b).length], [5, 5], "body page: five rows in both sizes"); ok(rows(b).includes(b.S.LblHrv), "large text: the variability is on the body page"); }

  // ---- E. Between the phases ----
  { const n = start({}, { rounds: 2 }), b = big({}, { rounds: 2 }); for (const a of [n, b]) { toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("START"); a.wait(10); }
    ok(op(n, n.S.LblNext), "normal text: the word \"next\" above the next phase"); ok(!op(b, b.S.LblNext), "large text: no word \"next\", the next phase is named in its colour"); ok(opIn(b, b.S.ShortCold) && opIn(b, b.S.ShortCold).font === "FSmallB", "... in the large bold font");
    eq([opIn(n, n.S.LblAfterExit).y, opIn(b, b.S.LblAfterExit).y], [Y(n, 0.51), Y(b, 0.48)], "the 60 s line: a little higher than before in normal text, on its own place in large text");
    eq([op(n, n.S.HintEnter).y, op(b, b.S.HintEnter).y <= Y(b, 0.84)], [Y(n, 0.87), true], "hint line: 0.87 of the height, with large text 0.84 or a little above it"); n.wait(55); b.wait(55); eq([op(n, n.S.LblNotCounted).y, op(b, b.S.LblNotCounted).y], [Y(n, 0.47), Y(b, 0.455)], "\"not counted\" note in the middle"); }
  { const n = start({}, { rounds: 2 }), b = big({}, { rounds: 2 }); for (const a of [n, b]) { toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("START"); a.wait(1); ok(a.has(a.S.HintSaving), "previous activity still being written"); a.press("START"); }
    ok(n.has(n.S.HintQueued), "normal text: \"start in a moment\""); ok(op(b, b.S.HintQueuedShort) && !b.has(b.S.HintQueued), "large text: the short form, so that it does not climb into the heart rate"); b.wait(5); eq(b.state(), 1, "... and the remembered START still starts the phase"); }

  // ---- F. Ready screen ----
  { const n = start(), b = big(); for (const a of [n, b]) toReady(a, "cold"); eq([opIn(n, n.S.LblGoal).y, opIn(b, b.S.LblGoal).y], [Y(n, 0.535), Y(b, 0.48)], "plunge: goal line"); eq([opIn(n, "GPS").y, opIn(b, "GPS").y], [Y(n, 0.775), Y(b, 0.74)], "GPS line"); eq([op(n, n.S.ModeCold).font, op(b, b.S.ModeCold).font], ["FSmall", "FSmallB"], "title in the bold font of its size"); }
  { const n = start({}, { rounds: 3 }), b = big({}, { rounds: 3 }); for (const a of [n, b]) toReady(a, "contrast"); eq([opIn(n, n.S.ShortSauna).y, opIn(n, n.S.ShortCold).y, opIn(b, b.S.ShortSauna).y, opIn(b, b.S.ShortCold).y], [Y(n, 0.36), Y(n, 0.46), Y(b, 0.32), Y(b, 0.425)], "session: the two goals");
    eq([opIn(n, n.S.LblRounds).y, opIn(b, b.S.LblRounds).y], [Y(n, 0.555), Y(b, 0.525)], "rounds line"); }
  { const b = big({}, { rounds: 3, coldFirst: true }); toReady(b, "contrast"); ok(opIn(b, b.S.ShortCold).y < opIn(b, b.S.ShortSauna).y, "large text, session starting with the plunge: the plunge goal is the upper line"); }
  for (const f of [start, big]) { const a = f({}, { rounds: 3, coldTarget: 0, saunaTarget: 0 }); toReady(a, "contrast"); ok(op(a, a.S.ShortSauna) && op(a, a.S.ShortCold) && !a.has("0:00"), `${f === big ? "large" : "normal"} text: a goal that is switched off shows the name alone, no "0:00"`);
    const c = f({}, { rounds: 3, coldTarget: 0 }); toReady(c, "contrast"); ok(op(c, c.S.ShortCold) && c.has(c.S.ShortSauna + "  12:00"), "one goal off: the other keeps its time"); }

  // ---- G. Summary ----
  const rowsY = a => texts(a).filter(o => String(o.font).startsWith("FRow") && (o.just & 3) === 2).map(o => o.y);
  { const n = start(), b = big(); for (const a of [n, b]) { toReady(a, "cold"); a.press("START"); a.wait(60); a.press("START"); finishSummary(a, 4); a.wait(10); eq(a.topName(), "SummaryView", "summary"); }
    ok(ops(n).some(o => o.op === "arc") && n.has(n.S.SumIn), "normal text, 60 s still running: ring and the time in the title"); ok(!ops(b).some(o => o.op === "arc" || o.op === "circle"), "large text: no ring, the rows have the whole width"); const green = b.call("Util", "overColor", []); eq([op(b, b.S.SumTitle).color, op(b, b.S.SumTitle).y <= Y(b, 0.135) + 14], [green, true], "... the title is green");
    const rec = b => texts(b).find(o => (o.just & 3) === 0 && o.y === op(b, b.S.SumRecovery).y); ok(/^0:\d\d$/.test(rec(b).text) && rec(b).color === green, `... and the time left is in the row of the heart rate after 60 s (${rec(b).text})`); ok(rec(n).text === "…", "normal text: dots in that row, as before");
    eq(rowsY(n).map((y, i) => y), [0, 1, 2, 3, 4, 5].map(i => Y(n, 0.24 + i * 0.08)), "normal text: six rows 0.08 apart from 0.24"); eq(rowsY(b), [0, 1, 2, 3, 4, 5].map(i => Y(b, 0.215 + i * 0.097)), "large text: six rows 0.097 apart from 0.215");
    b.W.clock += 61500; ok(rec(b).text === "…" || /^\d+$/.test(rec(b).text), "time over, drawn before the next tick: dots or the value, never a time"); b.wait(1); n.wait(61); ok(/^\d+$/.test(rec(b).text) && rec(b).color === 0xFFFFFF, "afterwards the heart rate, in white"); eq(op(b, b.S.SumTitle).color, 0xAAAAAA, "and the title is grey again");
    ok(op(b, b.S.SumSave) && op(b, b.S.SumDiscard), "the two hint lines"); b.press("BACK"); ok(op(b, b.S.SumDiscardConfirm), "BACK: red confirmation line"); b.press("START"); eq(b.W.saved.length, 1, "START saves"); }
  { const n = start({}, { rounds: 1, combined: true }), b = big({}, { rounds: 1, combined: true }); for (const a of [n, b]) { toReady(a, "contrast"); a.press("START"); a.wait(40); a.press("START"); a.wait(5); a.press("START"); a.wait(40); a.press("START"); finishSummary(a, 4); a.wait(70); }
    ok(op(n, n.S.SumTemps) && !n.has(n.S.SumTempsShort + " "), "normal text: \"water / sauna\" row"); ok(op(b, b.S.SumTempsShort) && !b.has(b.S.SumTemps), "large text: the short label, both temperatures fit beside it");
    eq(rowsY(b).length, 7, "seven rows in a session summary"); const ys = rowsY(b); eq([ys[0], ys[6]], [Y(b, 0.215), Y(b, 0.215 + 0.485)], "large text, seven rows: from 0.215 to 0.70, closer together"); ok(ys.every((y, i) => i === 0 || (y - ys[i - 1] >= 20 && y - ys[i - 1] <= 22)), "evenly spaced"); }
  { const b = big(); toReady(b, "sauna"); b.press("START"); b.wait(30); b.press("START"); finishSummary(b, 4); b.wait(70); const ys = rowsY(b); ok(ys.length < 6 && ys[1] - ys[0] === Y(b, 0.215 + 0.097) - Y(b, 0.215), `large text, ${ys.length} rows: never more than 0.097 apart`); }

  // ---- H. Statistics ----
  { const storage = () => new Map([["seasons", new Map([[2025, new Map([["cold", 3], ["sauna", 2], ["coldTime", 400], ["saunaTime", 900], ["longest", 200], ["longestSauna", 600]])], [2026, new Map([["cold", 365], ["sauna", 365], ["coldTime", 219000], ["saunaTime", 328500], ["longest", 3600], ["longestSauna", 10800]])]])]]);
    const n = start({ storage: storage() }), b = big({ storage: storage() }); for (const a of [n, b]) { a.press("START"); a.pick(a.S.MenuStats); }
    eq(rowsY(n), [0, 1, 2, 3, 4, 5].map(i => Y(n, 0.28 + i * 0.1)), "normal text: rows as before"); eq(rowsY(b), [0, 1, 2, 3, 4, 5].map(i => Y(b, 0.25 + i * 0.097)), "large text: rows a little closer"); ok(op(n, n.S.HintYears) && op(b, b.S.HintYears), "hint about the seasons in both sizes");
    ok(op(b, b.S.HintYears).y - rowsY(b)[5] >= 20, "large text: the hint keeps clear of the last row"); b.press("DOWN"); ok(b.has("2025/26"), "DOWN still shows the earlier season"); }

  // ---- I. Lists and questions ----
  { const n = start({}, {}, true), b = big({}, {}); for (const a of [n, b]) { a.press("START"); a.pick(a.S.MenuSettings); }
    const arrows = a => a.has("‹") && a.has("›"); const seen = { n: [], b: [] };
    for (let i = 0; i < 14; i++) { if (!arrows(n)) seen.n.push(view(n).items[view(n).focus][0]); if (!arrows(b)) seen.b.push(view(b).items[view(b).focus][0]); n.press("DOWN"); b.press("DOWN"); }
    eq(seen.n, [], "normal text: every setting has its arrows at the sides"); ok(seen.b.includes(b.S.SetBreath) && seen.b.length < 6, `large text: the arrows give way to the longest names only (${seen.b.join(", ")})`);
    b.pick(b.S.SetCombined); const word = () => op(b, b.S.SaveSeparate) || op(b, b.S.SaveOne); eq(word().font, "FMed", "large text, a list with a word that is too wide: the normal size"); b.press("DOWN"); eq(word().font, "FMed", "... for every word of that list, so the size does not jump"); b.press("BACK");
    b.pick(b.S.SetFirst); eq((op(b, b.S.FirstSauna) || op(b, b.S.FirstCold)).font, "FMedB", "other lists: the large font"); b.press("BACK");
    n.pick(n.S.SetCombined); eq((op(n, n.S.SaveSeparate) || op(n, n.S.SaveOne)).font, "FMed", "normal text: unchanged"); }
  { const arrowTop = a => Math.min(...ops(a).filter(o => o.op === "poly" && o.pts.length === 3)[0].pts.map(p => p[1]));
    const open = (w, label) => { const a = big({ width: w }); a.press("START"); a.pick(a.S.MenuSettings); a.pick(a.S[label]); return a; };
    const short = open(260, "SetRounds"), wide = open(218, "SetHrLimit"); const a26 = Math.floor(260 / 26);
    eq(arrowTop(short), Y(short, 0.295) - Math.floor(a26 / 2), "a short title: the arrow in its usual place"); const t = op(wide, wide.S.SetHrLimit); ok(arrowTop(wide) - t.y >= Math.floor(wide.call("Util", "font", [0]).line / 2) + 2, "a wide title on the smallest screen: the arrow keeps its distance below it"); ok(arrowTop(wide) > Y(wide, 0.295) - 4, "... it moved down for that"); }
  { const n = start(), b = big(); for (const a of [n, b]) { toReady(a, "cold"); a.press("START"); a.wait(20); a.askFeeling = true; a.press("START"); }
    eq([op(n, n.S.TitleFeeling).y, op(b, b.S.TitleFeeling).y], [Y(n, 0.20), Y(b, 0.19)], "question title"); ok(opIn(b, b.S.HintPicker) && opIn(b, b.S.HintSkip), "both hint lines in large text"); }

  // ---- J. The button test keeps the normal font (its lines are too wide for the large one) ----
  { const b = big(); ok(onlyLarge(b), "start screen in large text"); b.press("UP"); eq(b.topName(), "DiagView", "button test opened"); b.press("UP"); b.press("DOWN"); eq(fontsOf(b), ["FXt"], "button test: the normal small font only"); b.press("START"); ok(onlyLarge(b), "back on the start screen: large text again");
    const n = start(); n.press("UP"); n.press("UP"); eq(fontsOf(n), ["FXt"], "normal text: the same font"); }

  // ---- K. One font set in memory at a time ----
  { const a = big(); a.press("START"); a.pick(a.S.MenuSettings); a.pick(a.S.SetCombined); a.render(); ok(a.modVar("Util", "medPlain") != null, "the normal-size list font is loaded for the wide list"); a.press("BACK"); a.pick(a.S.SetBigText); a.press("DOWN"); a.press("START");
    eq([a.modVar("Util", "big"), a.modVar("Util", "medPlain")], [false, null], "large text switched off: the extra font is dropped with the large set"); ok(onlyNormal(a), "and the list is in normal text"); }
};

T["4ze. Wersja 1.6.0: oddech szacowany z odstępów między uderzeniami serca, gdy zegarek go nie podaje"] = () => {
  // heart beats with a breathing wave: hr beats a minute, the interval swings by amp ms, brpm times a minute
  const rsa = (hr, brpm, amp, noise) => { let t = 0, due = 0, seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 - 0.5; };       // noise: evenly spread within +-noise ms
    return () => { due += 1000; const out = []; for (;;) { const v = Math.round(60000 / hr + amp * Math.sin(2 * Math.PI * t * brpm / 60000) + 2 * (noise || 0) * rnd()); if (t + v > due) break; t += v; out.push(v); } return out; }; };
  const body = a => { const v = a.top().view.f; v.page = 3; const t = a.texts(); v.page = 0; return t; };
  const breathRow = a => { const v = a.top().view.f; v.page = 3; const ops = a.render().ops.filter(o => o.op === "text"); v.page = 0; const label = ops.find(o => o.text === a.S.LblResp); return ops.find(o => o !== label && o.y === label.y).text; };
  const run = (opts, secs) => { const a = start(opts); toReady(a, "cold"); a.press("START"); a.wait(secs); return a; };

  // ---- A. The watch code gives the same answers as the reference calculation, case by case ----
  { const cases = JSON.parse(fs.readFileSync(__dirname + "/breath_cases.json", "utf8")).cases; const a = start({ beatsApi: false }); toReady(a, "cold"); const meter = a.model().f.meter; let same = 0, withRate = 0, right = 0, slow = 0; const wrong = [];
    for (const c of cases) { a.call(meter, "clear", []); for (const v of c.seq) a.call(meter, "add", [v]); const r = a.call(meter, "rate", []); if (r === c.exp) same++; else wrong.push(`${c.hr}/${c.br}: ${r} vs ${c.exp}`);
      if (r !== null) { withRate++; if (c.amp > 0 && Math.abs(r - c.br) <= 2) right++; else if (c.slow > 0 && Math.abs(r - 6) <= 1) slow++; } }
    eq([same, wrong.slice(0, 3)], [cases.length, []], `${cases.length} made-up series of heart beats (clean, noisy, with missed and doubled beats, with a slow wave, without any breathing wave): every answer as the reference calculation`);
    ok(withRate >= 50 && withRate <= cases.length / 2, `an estimate is given for the clean ones only (${withRate} of ${cases.length})`); ok(right >= withRate * 0.85, `it is within 2 breaths a minute of the truth in ${right} of ${withRate}`); ok(withRate - right - slow <= 2, `the others are a strong slow wave taken for breathing (${slow}), a known limit of the method; anything else: ${withRate - right - slow}`); }

  // ---- B. In a session: the watch has no breathing rate, the heart shows 12 breaths a minute ----
  { const a = run({ resp: () => null, hr: () => 60, beats: rsa(60, 12, 40) }, 20); eq(breathRow(a), "--", "20 s of heart beats: too early, no value"); eq([a.model().f.resp, a.model().f.respEst], [null, false], "nothing estimated yet");
    a.wait(25); eq(breathRow(a), "~12" + a.S.UPerMin, "after 45 s: the estimate, marked with ~"); eq([a.model().f.resp, a.model().f.respEst], [12, true], "12 breaths a minute, flagged as the app's own");
    a.wait(60); eq(breathRow(a), "~12" + a.S.UPerMin, "stays there"); a.press("START"); finishSummary(a, 4); a.press("START"); const s = a.W.saved[0];
    ok(s.recSamples.respiration >= 55, `the estimate is written into the breathing graph of the activity (${s.recSamples.respiration} samples)`); eq(s.fields.resp_avg, 12, "and into the average"); eq(a.W.warnings, [], "no warnings"); }
  for (const [hr, br, amp] of [[52, 6, 60], [75, 9, 30], [95, 15, 20], [125, 18, 8], [140, 22, 6]]) { const a = run({ resp: () => null, hr: () => hr, beats: rsa(hr, br, amp, 1.5) }, 60); near(a.model().f.resp, br, 1, `heart rate ${hr}, ${br} breaths a minute, wave of ${amp} ms`); }
  // ---- C. The watch's own value always comes first ----
  { const a = run({ resp: () => 14, hr: () => 60, beats: rsa(60, 8, 40) }, 60); eq([breathRow(a), a.model().f.respEst], ["14" + a.S.UPerMin, false], "the watch reports 14: shown without ~, although the heart shows 8");
    a.W.resp = () => null; a.wait(5); eq([breathRow(a), a.model().f.respEst], ["~8" + a.S.UPerMin, true], "the watch stops reporting: the estimate takes over within 5 s"); a.W.resp = () => 0; a.wait(5); eq(a.model().f.resp, 8, "a zero from the watch is no value either");
    a.W.resp = () => 15; a.wait(5); eq([breathRow(a), a.model().f.respEst], ["15" + a.S.UPerMin, false], "the watch reports again: its value is back"); }
  // ---- D. Nothing is invented ----
  { const a = run({ resp: () => null, hr: () => 70, beats: rsa(70, 12, 0, 25) }, 90); eq([breathRow(a), a.model().f.resp], ["--", null], "irregular heart beats without a breathing wave: no value"); a.press("START"); finishSummary(a, 4); a.press("START"); ok(!a.W.saved[0].recSamples.respiration && a.W.saved[0].fields.resp_avg === undefined, "and nothing written"); }
  { const a = run({ resp: () => null, hr: () => 70, beats: rsa(70, 12, 1) }, 90); eq(a.model().f.resp, null, "a wave of 1 ms is below what can be told from noise: no value"); }
  { const a = run({ resp: () => null, hr: () => 60, beats: rsa(60, 30, 40) }, 90); eq(a.model().f.resp, null, "2 heart beats per breath cannot be told apart: no value"); }
  { let k = 0; const a = run({ resp: () => null, hr: () => 71, beats: () => [k++ % 2 ? 815 : 875] }, 90); eq(a.model().f.resp, null, "every second beat longer (a pattern of the heart, not of the breath): no value, although it is perfectly regular"); }
  { const a = run({ resp: () => null, hr: () => 150, beats: rsa(150, 45, 14) }, 90); eq(a.model().f.resp, null, "a wave 45 times a minute is faster than breathing at rest: no value"); const b = run({ resp: () => null, hr: () => 150, beats: rsa(150, 38, 14) }, 90); near(b.model().f.resp, 38, 1, "38 a minute is still given"); }
  { const a = run({ resp: () => null, hr: () => 60, beats: rsa(60, 3.9, 300) }, 120); eq(a.model().f.resp, null, "a very strong wave 4 times a minute is slower than breathing: no value"); const b = run({ resp: () => null, hr: () => 60, beats: rsa(60, 5.2, 300) }, 120); near(b.model().f.resp, 5, 1, "5 a minute is still given"); }
  { const a = run({ resp: () => null, beatsApi: false }, 90); eq([breathRow(a), a.model().f.resp], ["--", null], "a watch without beat intervals: no value, as before"); }
  { const a = run({ resp: null, beatsApi: false }, 30); eq(breathRow(a), "--", "a watch without any breathing data: no value"); }
  // ---- E. A lost heart signal ends the estimate ----
  { let on = true; const gen = rsa(60, 10, 40); const a = run({ resp: () => null, hr: () => 60, beats: () => on ? gen() : [] }, 60); eq(a.model().f.resp, 10, "10 breaths a minute while the beats arrive"); on = false; a.wait(8); eq(a.model().f.resp, 10, "8 s without beats: the last value stays");
    a.wait(8); eq([a.model().f.resp, a.model().f.respEst, a.model().f.meter.f.buf.length, breathRow(a)], [null, false, 0, "--"], "more than 10 s without beats: at the next reading the value goes and the old beats are forgotten"); on = true; a.wait(20); eq(a.model().f.resp, null, "beats are back: nothing for the first 25 s"); a.wait(35); eq(a.model().f.resp, 10, "then the estimate returns"); }
  { const a = run({ resp: () => null, hr: () => 60, beats: rsa(60, 12, 40) }, 60); const m = a.model().f.meter; ok(m.f.buf.length <= 128, "at most 128 intervals are kept"); a.wait(300); ok(m.f.buf.length <= 128, "... also after five minutes");
    for (const bad of [null, 0, -5, 250, 2500, new F(800.5), "800"]) a.call(m, "add", [bad]); eq(m.f.buf.slice(-7), [0, 0, 0, 0, 0, 0, 0], "values that cannot be a heart beat (nothing, zero, negative, 250 ms, 2500 ms, not a whole number, text) are marked, not used"); }
  { // artefacts: a missed beat (double interval) and an extra beat are marked; a real change of pace is believed after three
    const a = start({ beatsApi: false }); toReady(a, "cold"); const m = a.model().f.meter; for (const v of [800, 810, 1620, 805, 390, 410, 800]) a.call(m, "add", [v]); eq(m.f.buf, [800, 810, 0, 805, 0, 0, 800], "1620 after 810 and 390, 410 after 805 are artefacts");
    a.call(m, "clear", []); for (const v of [800, 500, 505, 498, 502, 500]) a.call(m, "add", [v]); eq(m.f.buf, [800, 0, 0, 0, 502, 500], "a lasting jump: three rejected, then the new pace counts"); }
  // ---- F. The row fits in both text sizes ----
  for (const big of [false, true]) for (const w of [218, 260, 454]) { const a = start({ width: w, resp: () => null, hr: () => 150, beats: rsa(150, 38, 12) }, { bigText: big }); toReady(a, "cold"); a.press("START"); a.wait(60); a.model().f.resp = 38; a.model().f.respEst = true; const v = a.top().view.f; v.page = 3;
    const ops = a.render().ops.filter(o => o.op === "text"); const label = ops.find(o => o.text === a.S.LblResp), val = ops.find(o => o.text === "~38" + a.S.UPerMin); ok(val && val.y === label.y, `${w} px, ${big ? "large" : "normal"} text: "~38/min" in the breathing row`); }
};

T["4zf. Połączenie z telefonem: rozmowa z odbiornikiem krok po kroku, odpowiedź na prośbę bez sesji, stan połączenia na ekranie testu przycisków; numer wersji"] = () => {
  const obj = m => m instanceof Map ? Object.fromEntries([...m].map(([k, v]) => [k, obj(v)])) : Array.isArray(m) ? m.map(obj) : m;
  const outbox = a => obj(a.W.storage.get("outbox") || []);
  const status = a => a.call(a.W.app.f.link, "status", []);
  const plunge = (a, secs) => { toReady(a, "cold"); a.press("START"); a.wait(secs); a.press("START"); finishSummary(a, 4); a.press("START"); };
  const session = (a, mode, secs) => { toReadyFromMenu(a, mode); a.press("START"); a.wait(secs); a.press("START"); finishSummary(a, 4); a.press("START"); };
  // The receiver, as the shared description has it: it asks for sessions when it starts, takes every entry that has
  // id (text without a comma), kind ("cold" / "sauna") and start (> 0), stores each id once and confirms what it
  // stored - but only when a habit is chosen for that kind.
  const Receiver = (a, habits) => { const r = { stored: new Map(), log: [], seen: 0, habits: habits || { cold: true, sauna: true } }; r.attach = b => { a = b; r.seen = 0; return b; };
    r.pump = () => { while (r.seen < a.W.sent.length) { const raw = a.W.sent[r.seen++]; const m = obj(raw);
        const plain = v => v !== null && v !== undefined && (typeof v === "string" || typeof v === "number" || (Array.isArray(v) && v.every(plain)) || (typeof v === "object" && Object.entries(v).every(([k, x]) => typeof k === "string" && plain(x))));
        if (!plain(m)) { r.log.push("not sendable"); continue; }
        if (m.app !== "brrn" || m.v !== 1 || !Array.isArray(m.items)) { r.log.push("no sessions: " + Object.keys(m).join(",")); continue; }
        let fresh = 0, known = 0, noHabit = 0; const ack = [];
        for (const it of m.items) { if (typeof it.id !== "string" || it.id.includes(",") || !["cold", "sauna"].includes(it.kind) || !(Number.isInteger(it.start) && it.start > 0)) { r.log.push("entry rejected"); continue; }
          if (!r.habits[it.kind]) { noHabit++; continue; } if (r.stored.has(it.id)) known++; else { r.stored.set(it.id, it); fresh++; } ack.push(it.id); }
        r.log.push(`sessions ${m.items.length} new ${fresh} known ${known} no habit ${noHabit}`); if (ack.length) a.phone(new Map([["app", "naawyki"], ["ack", ack]])); } };
    r.open = () => { a.phone(new Map([["app", "naawyki"], ["sync", 1]])); r.pump(); }; return r; };

  // ---- A. A day with the receiver running: every way of saving arrives once ----
  { const a = start({}, { rounds: 2 }); const r = Receiver(a); r.open(); eq(r.log, ["sessions 0 new 0 known 0 no habit 0"], "the receiver asks at its start: the watch answers at once, with an empty list (\"Brrn is there, nothing waits\")");
    plunge(a, 40); r.pump(); eq([r.log[1], outbox(a)], ["sessions 1 new 1 known 0 no habit 0", []], "plunge saved: one entry arrives, is confirmed and leaves the watch");
    session(a, "sauna", 50); r.pump(); eq([r.log[2], outbox(a).length], ["sessions 1 new 1 known 0 no habit 0", 0], "sauna saved: the same");
    toReadyFromMenu(a, "contrast"); for (let i = 0; i < 4; i++) { a.press("START"); a.wait(30); a.press("START"); a.wait(4); } if (a.topName() !== "SummaryView") a.press("START"); a.wait(62); a.press("START"); r.pump();
    eq([r.log[3], outbox(a).length], ["sessions 2 new 2 known 0 no habit 0", 0], "session saved as separate activities: one entry for the water and one for the sauna");
    eq([...r.stored.values()].map(e => [e.kind, e.count, e.secs]), [["cold", 1, 40], ["sauna", 1, 50], ["cold", 2, 60], ["sauna", 2, 60]], "kinds, counts and seconds as done"); eq(new Set(r.stored.keys()).size, 4, "four different ids");
    const b = r.attach(start({ storage: a.W.storage }, { rounds: 2 })); r.pump(); eq(b.W.sent.length, 0, "Brrn started again: nothing waits, nothing is sent"); r.open(); eq(r.log.slice(4), ["sessions 0 new 0 known 0 no habit 0"], "... and a request is answered with an empty list: nothing arrives twice"); }
  { const a = start({}, { rounds: 1, combined: true }); const r = Receiver(a); toReady(a, "contrast"); for (let i = 0; i < 2; i++) { a.press("START"); a.wait(30); a.press("START"); a.wait(4); } finishSummary(a, 5); a.press("START"); r.pump();
    eq([r.log, outbox(a).length, [...r.stored.values()].map(e => [e.kind, e.feeling])], [["sessions 2 new 2 known 0 no habit 0"], 0, [["cold", 5], ["sauna", 5]]], "session saved as one activity: both entries, each with the feeling"); }
  // ---- B. The receiver is not there, or has no habit chosen ----
  { const a = start(); plunge(a, 30); plunge2(a); function plunge2(b) { toReadyFromMenu(b, "cold"); b.press("START"); b.wait(20); b.press("START"); finishSummary(b, 4); b.press("START"); }
    eq([outbox(a).length, a.W.sent.length], [2, 2], "nobody answers: both sessions wait, each save sends everything that waits"); const r = Receiver(a, { cold: false, sauna: true }); r.pump(); eq([r.log[1], outbox(a).length], ["sessions 2 new 0 known 0 no habit 2", 2], "receiver without a habit for plunges: nothing confirmed, the watch keeps both");
    const b = r.attach(start({ storage: a.W.storage })); r.pump(); eq([r.log[2], outbox(b).length], ["sessions 2 new 0 known 0 no habit 2", 2], "the same at the next start of Brrn"); r.habits.cold = true; r.open(); eq([r.log[3], outbox(b), r.stored.size], ["sessions 2 new 2 known 0 no habit 0", [], 2], "a habit is chosen and the receiver asks: both arrive and leave the watch"); }
  { const a = start({ phone: false }); plunge(a, 30); eq([outbox(a).length, a.W.sent.length, status(a)], [1, 0, ["waiting: 1", "sent: never", "phone app: silent"]], "no phone: the session waits, nothing is sent");
    const b = start({ storage: a.W.storage }); const r = Receiver(b); r.pump(); eq([outbox(b), r.stored.size], [[], 1], "phone back, Brrn started: delivered and confirmed"); }
  { const a = start(); a.phone(new Map([["app", "naawyki"], ["sync", 1]])); a.phone(new Map([["app", "other"], ["sync", 1]])); a.phone(new Map([["sync", 1]])); a.phone("sync"); eq(a.W.sent.length, 1, "only a request that names its sender is answered");
    a.W.phone = false; a.phone(new Map([["app", "naawyki"], ["sync", 1]])); eq(a.W.sent.length, 1, "no phone connection: no answer attempted"); a.W.phone = true; a.W.failTransmit = true; a.phone(new Map([["app", "naawyki"], ["sync", 1]])); eq(a.topName() !== null, true, "a failing transmission does not disturb the app"); }
  { const a = start(); eq(a.W.sent.length, 0, "start of the app with nothing waiting: nothing is sent (an empty list is only the answer to a request)"); }

  // ---- C. State of the link, shown when the button test opens ----
  { const a = start(); eq(status(a), ["waiting: 0", "sent: never", "phone app: silent"], "fresh start");
    plunge(a, 30); const t = a.call("Util", "clockStr", []); eq(status(a), ["waiting: 1", `sent: ${t} ok`, "phone app: silent"], "after a session: one waits, it was handed to the phone, the phone app has not answered");
    a.phone(new Map([["app", "naawyki"], ["ack", [outbox(a)[0].id]]])); eq(status(a), ["waiting: 0", `sent: ${t} ok`, `phone app: ${t}`], "after the confirmation: nothing waits, the time of the answer");
    a.press("BACK"); eq(a.topName(), "HomeView", "back on the first screen"); a.press("UP"); eq(a.topName(), "DiagView", "button test"); const lines = a.texts(); ok(["waiting: 0", `sent: ${t} ok`, `phone app: ${t}`].every(x => lines.includes(x)), "the three lines are on the screen when it opens");
    ok(!lines.join(" ").toLowerCase().includes("naawyki"), "without the name of the other app"); a.press("DOWN"); ok(a.texts().includes("waiting: 0") && a.texts().some(x => x.includes("DOWN")), "button presses are listed below them"); a.press("START"); eq(a.topName(), "HomeView", "START leaves the test"); }
  { const a = start({ transmitResult: "error" }); plunge(a, 30); ok(/^sent: \d+:\d\d failed$/.test(status(a)[1]), "the watch reports that the phone was not reached: \"failed\""); eq(outbox(a).length, 1, "... and the session still waits"); }
  { const a = start({ transmitResult: "none" }); plunge(a, 30); ok(/^sent: \d+:\d\d \.\.\.$/.test(status(a)[1]), "no result yet: three dots"); a.W.transmitResult = undefined; a.phone(new Map([["app", "naawyki"], ["sync", 1]])); ok(/ ok$/.test(status(a)[1]), "the next transmission reports its own result");
    a.W.transmitResult = "none"; a.phone(new Map([["app", "naawyki"], ["sync", 1]])); ok(/ \.\.\.$/.test(status(a)[1]), "a new transmission without a result yet does not show the old ok"); }
  { const a = start(); a.phone(new Map([["app", "someone"], ["sync", 1]])); eq(status(a)[2], "phone app: silent", "a message from another app does not count as an answer"); }
  { const a = start({ is24: false, epoch: Math.floor(1795284000 / 86400) * 86400 + 23 * 3600 + 58 * 60 }); plunge(a, 30); ok(/^sent: 1[012]:\d\d ok$/.test(status(a)[1]), `12-hour clock: the time without AM / PM (${status(a)[1]})`); }
  // ---- D. The number on the first screen is the number of this package ----
  { const ver = fs.readFileSync(RES + "/VERSION", "utf8").trim(); const a = start(); ok(/^\d+\.\d+\.\d+$/.test(ver), `VERSION holds a number (${ver})`); ok(a.texts().includes("v" + ver), `the first screen shows v${ver}`);
    eq((fs.readFileSync(SRC + "/Util.mc", "utf8").match(/const APP_VERSION = "([^"]+)"/) || [])[1], ver, "the constant in the code is the same number"); }
};
T["4zg. Wersja 1.6.2 (audyt): nieudany zapis widać na ekranie, START tuż po starcie fazy, Fahrenheit, długie czasy, wartości z telefonu, wibracja celu"] = () => {
  const colorOf = (a, t) => { const o = a.render().ops.find(o => o.op === "text" && o.text.includes(t)); return o ? o.color : null; };
  const RED = 0xFF0000, LT = 0xAAAAAA, DK = 0x555555;

  // --- B-03: a recording the watch refuses to save ---
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(60); a.press("START"); finishSummary(a, 4);
    ok(a.has(a.S.SumSave), "summary of an open recording: START: zapisz");
    const v0 = a.W.vibes.length; a.W.saveReturnsFalse = true; a.press("START"); a.W.saveReturnsFalse = false;
    eq(a.topName(), "SummaryView", "refused save: the summary stays on the screen");
    ok(a.has("Nie zapisano: 1"), "it says: Nie zapisano: 1"); eq(colorOf(a, "Nie zapisano"), RED, "in red");
    ok(a.has(a.S.SumDone) && !a.has(a.S.SumSave) && !a.has(a.S.SumDiscard), "below it START: gotowe - nothing is left to save or discard");
    ok(a.W.vibes.slice(v0).some(v => v.kind === "alarm"), "with the alarm vibration");
    eq([a.W.saved.length, a.W.session, a.W.storage.has("seasons"), (a.W.storage.get("outbox") || []).length], [0, null, false, 0], "nothing saved, recording closed, no statistics, nothing for the phone");
    a.wait(5); ok(a.has("Nie zapisano: 1"), "the message stays until a button is pressed");
    a.press("START"); ok(a.topName().startsWith("Menu:"), "START then leaves to the menu"); cleanState(a, "after a refused save"); }
  { const a = start(); toReady(a, "sauna"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, null);
    a.W.saveReturnsFalse = true; a.press("START"); a.W.saveReturnsFalse = false; ok(a.has("Nie zapisano: 1"), "sauna: the same message");
    a.press("BACK"); ok(a.topName().startsWith("Menu:"), "BACK leaves as well"); cleanState(a, "after a refused save, BACK"); }
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.W.failSave = true; a.press("START"); a.W.failSave = false;
    ok(a.has("Nie zapisano: 1") && a.topName() === "SummaryView", "a save that throws an error is reported the same way"); a.press("START"); cleanState(a, "after a save error"); }
  { const a = start({}, { rounds: 1 }); toReady(a, "contrast"); a.press("START"); a.wait(30); a.W.saveReturnsFalse = true; a.press("START"); a.W.saveReturnsFalse = false;
    a.wait(5); a.press("START"); a.wait(30); a.press("START");
    eq(a.topName(), "SummaryView", "session, separate activities, the sauna was refused: summary"); eq(a.W.saved.length, 1, "one activity saved (the plunge)");
    ok(a.has("Nie zapisano: 1") && !a.has("Zapisano: 1"), "the summary names the one that was not saved"); eq(colorOf(a, "Nie zapisano"), RED, "in red");
    a.press("START"); ok(a.topName().startsWith("Menu:"), "START leaves"); cleanState(a, "after a session with a refused save"); }
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("START");
    eq([a.W.saved.length, a.topName().startsWith("Menu:")], [1, true], "a normal save still leaves at once"); }
  { const a = start(); toReady(a, "contrast"); for (let r = 0; r < 3; r++) { a.press("START"); a.wait(20); a.press("START"); a.wait(4); a.press("START"); a.wait(20); a.press("START"); a.wait(4); }
    ok(a.has("Zapisano: 6") && !a.has("Nie zapisano"), "session with every save accepted: Zapisano: 6 as before"); eq(colorOf(a, "Zapisano"), LT, "in grey"); a.press("START"); }

  // --- B-01: START in the first two seconds of a phase ---
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(0.3, 100); a.press("START");
    eq([a.state(), a.model().f.count[0]], [1, 0], "plunge: START 0.3 s after the start does nothing"); a.wait(1.5, 100); a.press("START"); eq(a.state(), 1, "1.8 s: still nothing");
    a.wait(0.4, 100); a.press("START"); eq([a.topName(), a.model().f.count[0], a.model().f.total[0]], ["NumPickerView", 1, 2], "after 2 s START ends the phase as always"); }
  { const a = start(); toReady(a, "cold"); a.press("START"); a.press("DOWN"); a.press("START"); eq(a.state(), 1, "the same on a data page"); a.press("UP");
    a.press("BACK"); ok(a.model().f.backArmedMs !== null, "BACK is not held back: the warning appears at once"); a.press("BACK"); eq(a.topName(), "NumPickerView", "and BACK twice ends the session in the first seconds too"); }
  { const a = start({}, { rounds: 2 }); a.askSaunaType = true; toReady(a, "contrast"); a.press("START"); eq(a.top().view.f.title, a.S.TitleSaunaType, "session: START on 'ready' asks for the sauna type");
    a.press("START"); eq(a.state(), 1, "START answers: the sauna runs"); a.wait(0.3, 100); a.press("START");
    eq([a.state(), a.model().f.count[1], a.topName()], [1, 0, "SessionView"], "a third START right behind it does not end the sauna");
    a.wait(3); a.askSaunaType = false; a.press("START"); eq([a.model().f.count[1], a.W.saved.length], [1, 1], "later START ends and saves it"); eq(a.W.saved[0].timerSec >= 3, true, "with its real time, not 0:00"); }
  { const a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.press("START"); a.press("START");
    ok(a.model().f.queuedStartMs !== null, "START while the sauna is being saved: remembered"); a.wait(3.2, 100); eq([a.state(), a.model().f.plan[a.model().f.idx]], [1, 0], "the plunge starts by itself");
    a.press("START"); eq(a.state(), 1, "START in the two seconds after it appeared does nothing, although its time already counts more"); ok(a.call(a.model(), "elapsedSec") >= 3, "(the time counts from the remembered press)");
    a.wait(2.1, 100); a.press("START"); eq(a.model().f.count[0], 1, "then START ends it"); }

  // a session that ended after its first phase counts only what was done (was covered by the random test alone)
  { const a = start({}, { coldFirst: 1, rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.press("START"); a.wait(4); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); if (a.topName() === "SummaryView") a.press("START");
    const d = a.W.storage.get("seasons"); const rec = d && [...d.values()][0]; eq([rec.get("cold"), rec.get("sauna"), rec.get("saunaTime")], [1, 0, 0], "session started with the plunge and ended after it: 1 entry to the water, none to the sauna"); }
  { const a = start({}, { rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(20); a.press("START"); a.wait(4); a.press("BACK"); a.press("BACK"); finishSummary(a, 4); if (a.topName() === "SummaryView") a.press("START");
    const d = a.W.storage.get("seasons"); const rec = d && [...d.values()][0]; eq([rec.get("cold"), rec.get("sauna")], [0, 1], "session ended after its first sauna: 1 entry to the sauna, none to the water"); }

  // --- B-02: Fahrenheit as typed ---
  { const wrong = []; let stored = 0;
    for (let f = 28; f <= 86; f++) { const st = new Map([["last", new Map([["wt", Math.round((f - 32) * 5 / 9)], ["st", 85], ["wtype", 1], ["stype", 0], ["wtF", f]])]]);
      const a = start({ units: "statute", lang: "eng", storage: st }); a.press("START"); a.pick(a.S.ModeCold); const shown = a.top().view.f.value; a.press("START"); a.press("START"); a.press("START"); a.wait(12);
      if (shown !== f || !a.texts().includes(f + "°F")) wrong.push(f + "->" + shown + "/" + a.texts().find(t => /°F/.test(t)));
      if (a.model().f.waterTemp === Math.round((f - 32) * 5 / 9)) stored++; }
    eq(wrong, [], "every water temperature from 28 to 86 °F is offered and shown as typed"); eq(stored, 59, "and still stored in whole degrees Celsius for the activity file"); }
  { const a = start({ units: "statute", lang: "eng" }, { tempInName: 1 }); a.press("START"); a.pick(a.S.ModeCold); for (let i = 0; i < 10; i++) a.press("DOWN"); eq(a.top().view.f.value, 29, "39 °F offered, set to 29 °F");
    a.press("START"); a.press("START"); a.press("START"); a.wait(15); ok(a.texts().includes("29°F"), "phase screen: 29°F (was 28°F)"); eq(a.W.session.name, "Cold plunge 29°F", "activity name: 29°F");
    a.press("START"); finishSummary(a, 4); ok(a.texts().includes("29°F"), "summary: 29°F"); a.press("START"); eq(a.W.saved[0].fields.water_temp, -2, "the file carries -2 °C");
    const st = a.W.storage; const b = start({ units: "statute", lang: "eng", storage: st }); b.press("START"); b.pick(b.S.ModeCold); eq(b.top().view.f.value, 29, "next time 29 °F is suggested (was 28)");
    const c = start({ storage: st }); c.press("START"); c.pick(c.S.ModeCold); eq(c.top().view.f.value, -2, "the watch switched to Celsius: -2 °C"); c.press("START"); c.press("START"); c.press("START"); c.wait(12); ok(c.texts().includes("-2°C"), "and shown in Celsius");
    c.press("START"); finishSummary(c, 4); c.press("START"); const d = start({ units: "statute", lang: "eng", storage: st }); d.press("START"); d.pick(d.S.ModeCold); eq(d.top().view.f.value, 28, "back on Fahrenheit after a Celsius session: the Celsius value converted (28 °F), the old typed value is not brought back"); }
  { const wrong = []; for (let f = 100; f <= 250; f += 7) { const st = new Map([["last", new Map([["wt", 4], ["st", Math.round((f - 32) * 5 / 9)], ["wtype", 1], ["stype", 0], ["stF", f]])]]);
      const a = start({ units: "statute", lang: "eng", storage: st }); a.press("START"); a.pick(a.S.ModeSauna); const shown = a.top().view.f.value; a.press("START"); a.press("START"); a.wait(12); if (shown !== f || !a.texts().includes(f + "°F")) wrong.push(f); }
    eq(wrong, [], "sauna temperatures in °F (every seventh from 100 to 250) offered and shown as typed"); }
  { const st = new Map([["last", new Map([["wt", -2], ["st", 85], ["wtype", 1], ["stype", 0]])]]); const a = start({ units: "statute", lang: "eng", storage: st }); a.press("START"); a.pick(a.S.ModeCold);
    eq(a.top().view.f.value, 28, "values remembered by an older version (no typed value): converted as before"); }
  { const st = new Map([["last", new Map([["wt", 4], ["st", 85], ["wtype", 1], ["stype", 0], ["wtF", 29], ["stF", 250]])]]); const a = start({ units: "statute", lang: "eng", storage: st }); a.press("START"); a.pick(a.S.ModeCold);
    eq(a.top().view.f.value, 39, "a typed value that no longer belongs to the stored Celsius value (4 °C, typed 29 °F) is not offered: 39 °F"); a.press("START"); a.press("START"); a.press("BACK"); a.pick(a.S.ModeSauna); eq(a.top().view.f.value, 185, "the same for the sauna: 185 °F"); }
  { const a = start({ units: "statute", lang: "eng" }); a.press("START"); a.pick(a.S.ModeCold); for (let i = 0; i < 10; i++) a.press("DOWN"); a.press("START"); a.press("START"); a.press("START"); a.wait(12); ok(a.texts().includes("29°F"), "typed 29 °F, shown as 29°F");
    a.W.units = "metric"; a.wait(2); ok(a.texts().includes("-2°C") && !a.texts().includes("29°F"), "the watch is switched to Celsius during the phase: -2°C"); a.W.units = "statute"; a.wait(2); ok(a.texts().includes("29°F"), "and back: 29°F again"); }
  { const a = start({ units: "statute", lang: "eng" }, { askSauna: 1, rounds: 2 }); a.askSaunaType = false; a.press("START"); a.pick(a.S.ModeContrast); a.press("START"); a.press("START");
    a.press("START"); eq(a.top().view.f.title, a.S.TitleSaunaT, "session with 'temperature per sauna': asked before the sauna"); a.press("DOWN"); const typed = a.top().view.f.value; a.press("START"); a.wait(12);
    ok(a.texts().includes(typed + "°F"), "the typed value on the sauna screen"); a.press("START"); a.wait(5); a.press("START"); a.wait(10); a.press("START"); a.wait(5);
    a.press("START"); a.press("BACK"); a.wait(12); eq([a.model().f.saunaTemp, a.model().f.saunaTempF], [null, null], "second sauna, question skipped: no temperature, typed value forgotten too"); }

  // --- B-04: long totals in hours ---
  { const a = start(); const f = x => a.call("Util", "fmtLong", [x]);
    eq([f(null), f(0), f(185), f(5999), f(6000), f(6059), f(6060), f(216000), f(432000), f(435540)], ["--", "0:00", "3:05", "99:59", "1:40 h", "1:40 h", "1:41 h", "60:00 h", "120:00 h", "120:59 h"], "fmtLong: minutes and seconds below 100 minutes, then hours:minutes h"); }
  { const st = new Map([["seasons", new Map([[2026, new Map([["season", 2026], ["cold", 180], ["sauna", 180], ["coldTime", 216000], ["saunaTime", 432000], ["longest", 3600], ["longestSauna", 7200]])]])]]);
    const a = start({ storage: st }); a.press("START"); a.pick(a.S.MenuStats); const t = a.texts();
    ok(t.includes("60:00 h") && t.includes("120:00 h") && t.includes("60:00") && t.includes("2:00 h"), "statistics: 60:00 h in the water, 120:00 h in the sauna, record 60:00 and 2:00 h (was 3600:00, 7200:00, 60:00, 120:00)"); }
  { const a = start({}, { saunaTarget: 0, saunaLimit: 0 }); toReady(a, "sauna"); a.press("START"); a.wait(6300, 30000); a.press("START"); finishSummary(a, 4); ok(a.texts().some(t => t === "1 x  1:45 h"), "summary of a 105-minute sauna: 1 x  1:45 h"); a.press("START"); }

  { const a = start({}, { saunaTarget: 0, saunaLimit: 0, rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(6300, 30000); a.press("START"); a.wait(5);
    const pages = []; for (let i = 0; i < 4; i++) { a.press("DOWN"); pages.push(...a.texts()); } ok(pages.includes("1 x  1:45 h"), "session page after a 105-minute sauna: 1 x  1:45 h"); }

  // --- B-05, B-13: grey hints, the discard warning ---
  { const a = start(); a.press("START"); eq(colorOf(a, " / "), LT, "menu: position in the list in light grey"); a.pick(a.S.ModeCold); eq(colorOf(a, a.S.HintSkip), LT, "question: BACK: pomiń in light grey");
    const b = start(); eq(colorOf(b, "v1."), LT, "home screen: version in light grey");
    const st = new Map([["seasons", new Map([[2025, new Map([["season", 2025], ["cold", 1], ["sauna", 0], ["coldTime", 60], ["saunaTime", 0], ["longest", 60], ["longestSauna", 0]])]])]]);
    const c = start({ storage: st }); c.press("START"); c.pick(c.S.MenuStats); eq(colorOf(c, c.S.HintYears), LT, "statistics: UP / DOWN: sezony in light grey");
    const d = start({}, { rounds: 2 }); toReady(d, "contrast"); d.press("START"); d.wait(10); d.press("START"); d.wait(70); eq(colorOf(d, d.S.LblNotCounted), LT, "transition after the 60 s: 'nie liczy się' in light grey"); }
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("BACK");
    ok(a.has("BACK: odrzuć!") && !a.has(a.S.SumDiscard + " ") && !a.texts().includes(a.S.SumDiscard), "summary, first BACK: the warning names what the second one does - BACK: odrzuć!"); eq(colorOf(a, "BACK: odrzuć!"), RED, "in red");
    a.wait(2.5, 100); ok(a.has("BACK: odrzuć!"), "2.5 s: still shown"); a.wait(0.8, 100); ok(!a.has("BACK: odrzuć!") && a.texts().includes(a.S.SumDiscard), "after 3 s it is gone (the same 3 s as during a session)");
    a.press("BACK"); eq([a.topName(), a.W.discarded.length], ["SummaryView", 0], "BACK after the 3 s only warns again"); a.wait(1); a.press("BACK"); eq(a.W.discarded.length, 1, "BACK within the 3 s discards"); }
  { const a = start(); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.wait(70); a.press("BACK"); a.wait(3.5, 100); a.press("BACK");
    eq([a.topName(), a.W.discarded.length], ["SummaryView", 0], "the 3 s also hold when the screen was not redrawn in between (the button itself checks the time)"); }
  { const a = start({}, { bigText: 1 }); toReady(a, "cold"); a.press("START"); a.wait(30); a.press("START"); finishSummary(a, 4); a.press("BACK");
    ok(a.has("BACK: odrzuć!"), "large text: the same warning"); eq(colorOf(a, "BACK: odrzuć!"), RED, "in red"); a.press("BACK"); eq(a.W.discarded.length, 1, "the second BACK discards"); }

  // --- B-06: the goal vibration with late ticks ---
  { const a = start({}, { coldTarget: 180 }); toReady(a, "cold"); a.press("START"); a.wait(174); const v0 = a.W.vibes.length; a.wait(14, 7000);
    eq(a.W.vibes.slice(v0).filter(v => v.kind === "double").length, 1, "ticks 7 s apart across the goal: the double buzz comes once"); a.wait(60); eq(a.W.vibes.slice(v0).filter(v => v.kind === "double").length, 1, "and not again later"); }
  { const a = start({}, { coldTarget: 60, rounds: 2 }); toReady(a, "contrast"); a.press("START"); a.wait(5); a.press("START"); a.wait(5); a.press("START"); a.wait(70); const n1 = a.W.vibes.filter(v => v.kind === "double").length;
    a.press("START"); a.wait(5); a.press("START"); a.wait(5); a.press("START"); a.wait(5); a.press("START"); a.wait(70); eq([n1, a.W.vibes.filter(v => v.kind === "double").length], [1, 2], "every plunge of a session has its own goal buzz"); }
  { const a = start({}, { coldTarget: 60, coldLimit: 60 }); toReady(a, "cold"); a.press("START"); a.wait(58); const v0 = a.W.vibes.length; a.wait(14, 7000);
    ok(a.W.vibes.slice(v0).every(v => v.kind !== "double") && a.model().f.limitTime === true, "goal and alarm at the same second, late tick: the alarm wins as before"); }

  // --- B-07, B-08: values the phone accepts and the watch menu does not have ---
  { const a = start({}, { interval: 45, breath: 20, coldTarget: 90, saunaTarget: 20, coldLimit: 150 }); a.press("START"); a.pick(a.S.MenuSettings);
    a.pick(a.S.SetInterval); eq(a.top().view.f.labels[a.top().view.f.value], "0:30", "interval 45 s from the phone: the list opens at the nearest entry (was: Wył.)"); a.press("BACK"); eq(a.W.props.get("interval"), 45, "BACK leaves the phone's value alone");
    a.pick(a.S.SetInterval); a.press("START"); eq(a.W.props.get("interval"), 30, "START stores the entry shown, not 0");
    a.pick(a.S.SetBreath); eq(a.top().view.f.labels[a.top().view.f.value], "0:30", "breathing guide 20 s: nearest entry 0:30"); a.press("BACK");
    a.pick(a.S.SetColdTarget); eq(a.top().view.f.value, 2, "goal 90 s: offered as 2 min (was 1)"); a.press("BACK");
    a.pick(a.S.SetSaunaTarget); eq(a.top().view.f.value, 1, "goal 20 s: offered as 1 min, not as 'off'"); a.press("BACK");
    a.pick(a.S.SetColdLimit); eq(a.top().view.f.value, 3, "alarm 150 s: 3 min"); a.press("BACK"); }
  { const a = start({}, { hrLimit: 7 }); a.press("START"); a.pick(a.S.MenuSettings); const row = a.menu().items.find(i => i[0] === a.S.SetHrLimit); eq(row[1], a.S.Off, "heart-rate alarm 7 from the phone: the menu shows Wył.");
    a.pick(a.S.SetHrLimit); eq(a.top().view.f.value, 0, "the picker opens at off"); a.press("UP"); eq(a.top().view.f.value, 90, "UP: 90"); a.press("UP"); eq(a.top().view.f.value, 95, "UP: 95");
    a.press("DOWN"); a.press("DOWN"); eq(a.top().view.f.value, 0, "DOWN from 90: off"); a.press("DOWN"); eq(a.top().view.f.value, 220, "DOWN from off: 220"); a.press("UP"); eq(a.top().view.f.value, 0, "UP from 220: off"); a.press("BACK"); }
  { const a = start({}, { hrLimit: 152 }); a.press("START"); a.pick(a.S.MenuSettings); eq(a.menu().items.find(i => i[0] === a.S.SetHrLimit)[1], "152 bpm", "heart-rate alarm 152 from the phone: shown as it is");
    a.pick(a.S.SetHrLimit); eq(a.top().view.f.value, 152, "and the picker opens at 152"); a.press("BACK"); eq(a.W.props.get("hrLimit"), 152, "BACK keeps it"); }
  { const a = start({}, { hrLimit: 7 }); toReady(a, "sauna"); a.press("START"); a.wait(40); eq([a.W.vibes.filter(v => v.kind === "alarm").length, a.model().f.limitHr], [0, false], "heart-rate alarm 7: no alarm in the sauna");
    const b = start({}, { hrLimit: 89 }); toReady(b, "sauna"); b.hr.v = 150; b.press("START"); b.wait(40); eq(b.model().f.limitHr, false, "89: still off");
    const c = start({}, { hrLimit: 90 }); toReady(c, "sauna"); c.hr.v = 150; c.press("START"); c.wait(40); eq(c.model().f.limitHr, true, "90: the alarm works"); }

  // --- B-28: the newest history sample can be empty ---
  { const a = start({ stress: null, histStress: () => [null, null, 37], resp: () => 250 }); toReady(a, "cold"); a.press("START"); a.wait(12); a.press("UP"); ok(a.texts().includes("37"), "stress: two empty samples, then 37 - the value is found (was: none)");
    const b = start({ stress: null, histStress: () => [null, null, null, null, null, 41], resp: () => 250 }); toReady(b, "cold"); b.press("START"); b.wait(12); b.press("UP"); ok(!b.texts().includes("41"), "only the five newest samples are looked at");
    const c = start({ stress: null, histStress: () => [], resp: () => 250 }); toReady(c, "cold"); c.press("START"); c.wait(12); c.press("UP"); ok(c.has("--"), "an empty history: no value, no error"); }
};

T["5. Przerwanie sesji: BACK x2, wygaśnięcie ostrzeżenia, anulowanie"] = () => {
  let a = start(); toReady(a, "cold"); a.press("BACK");
  eq(a.topName(), "Menu:" + a.S.AppName, "BACK on the ready screen returns to the menu"); eq(a.W.saved.length + a.W.discarded.length, 0, "nothing recorded"); cleanState(a, "after cancel");
  a = start(); a.askFeeling = true; toReady(a, "contrast"); a.press("START"); a.wait(40);
  a.press("BACK"); eq(a.state(), 1, "one BACK does not end the session"); ok(a.has(a.S.HintDiscardPhase), "warning shown"); a.wait(4); ok(!a.has(a.S.HintDiscardPhase), "warning expires after 3 s");
  a.press("BACK"); eq(a.state(), 1, "BACK after expiry only re-arms"); a.wait(1); a.press("BACK"); eq(a.state(), 3, "second BACK within 3 s ends the session");
  eq(a.topName(), "NumPickerView", "goes to the feeling question"); eq(a.W.saved.map(s => [s.name, s.timerSec]), [], "nothing saved before the answer"); a.press("START"); eq(a.W.saved.map(s => [s.name, s.timerSec]), [["Sauna", 45]], "the interrupted phase is saved with its time, after the answer");
  finishSummary(a, 4); a.press("START"); cleanState(a, "after early finish");
  a = start(); toReady(a, "contrast"); a.press("START"); a.wait(30); a.press("START"); a.wait(5); a.press("BACK"); ok(a.has(a.S.HintBackEnd), "warning on the transition screen"); a.press("BACK");
  eq(a.state(), 3, "BACK x2 during a transition ends the session"); finishSummary(a, null); a.press("START"); eq(a.W.saved.length, 1, "one phase saved"); cleanState(a, "after finish in transition");
  a = start(); a.press("START"); a.pick(a.S.ModeCold); ok(a.has(a.S.HintSkip), "question screen offers BACK: skip"); a.press("BACK"); ok(a.has(a.S.TitleWaterType), "BACK skips the temperature and goes to the next question");
  a.press("BACK"); eq(a.topName(), "SessionView", "BACK skips the water type too"); a.press("BACK"); eq(a.topName(), "Menu:" + a.S.AppName, "BACK on the ready screen leaves to the menu"); cleanState(a, "after leaving via the ready screen");
};

T["6. Alerty: interwał, cel, limit czasu, oddech, limit tętna"] = () => {
  let a = start({}, { coldTarget: 60, interval: 30, coldLimit: 120, breath: 30 }); toReady(a, "cold"); a.press("START"); const t0 = a.W.clock;
  a.wait(3); ok(a.has(a.S.LblInhale), "breathing guide: inhale"); a.wait(3); ok(a.has(a.S.LblExhale), "breathing guide: exhale"); a.wait(26); ok(!a.has(a.S.LblInhale) && !a.has(a.S.LblExhale), "guide ends after 30 s");
  a.wait(110);
  const v = a.W.vibes.map(x => [Math.round((x.t - t0) / 1000), x.kind]);
  eq(v, [[0, "short"], [4, "long"], [10, "short"], [14, "long"], [20, "short"], [24, "long"], [30, "short"], [60, "double"], [90, "short"], [120, "alarm"], [130, "alarm"], [140, "alarm"]], "vibration timeline");
  ok(a.has(a.S.LblLimit), "LIMIT! label shown"); ok(a.render().ops.some(o => o.op === "circle" && o.color === 0xFF0000), "ring turns red");
  a = start({}, { hrLimit: 120 }); toReady(a, "sauna"); a.hr.v = 100; a.press("START"); a.wait(20); ok(!a.has(a.S.LblLimit), "no alarm below the HR limit");
  a.hr.v = 125; a.wait(31); eq(a.W.vibes.filter(x => x.kind === "alarm").length, 3, "HR alarm repeats every 15 s"); ok(a.has(a.S.LblLimit), "LIMIT! shown for heart rate");
  a.hr.v = 110; a.wait(2); ok(!a.has(a.S.LblLimit), "alarm clears when HR drops");
  a = start(); toReady(a, "cold"); a.press("START"); a.wait(400); eq(a.W.vibes.map(x => x.kind), ["short", "double"], "defaults: only start and goal vibrations, no alerts");
};

T["7. Strony danych UP/DOWN, kropki, godzina"] = () => {
  const a = start(); toReady(a, "contrast"); a.press("DOWN"); a.press("UP"); ok(a.has(a.S.HintStart), "UP/DOWN do nothing on the ready screen");
  a.press("START"); a.wait(20);
  const dots = () => a.render().ops.filter(o => o.op === "disc" && o.x > a.W.width * 0.8 && Math.abs(o.y - a.W.height / 2) < a.W.height * 0.1).length;
  eq(dots(), 0, "no page dots before any page change"); ok(!a.texts().some(t => t === "17:18" || t === "17:19"), "no clock on the main page");
  a.press("DOWN"); ok(a.has(a.S.LblTime), "DOWN -> time page"); eq(dots(), 0, "still no page dots after a change");
  a.press("DOWN"); ok(a.has(a.S.LblSoFar), "DOWN -> so-far page"); ok(a.has(a.S.LblRoundsLeft), "rounds left shown in contrast");
  a.press("DOWN"); ok(a.has(a.S.LblBody), "DOWN -> body page"); a.press("DOWN"); ok(a.has(a.S.LblRound) && !a.has(a.S.LblBody), "DOWN -> back to the main page"); a.press("UP"); a.press("UP"); ok(a.has(a.S.LblSoFar), "UP goes the other way");
  a.press("START"); eq(a.state(), 2, "START works from a data page"); a.press("UP"); ok(a.has(a.S.LblTime), "pages also work during a transition");
  a.wait(4); a.press("START"); eq(a.state(), 1, "next phase starts from a data page");
};

T["8. Menu i ustawienia na zegarku: każda opcja, pełne koło wartości"] = () => {
  const a = start({}, {}, true); a.press("START"); eq(a.topName(), "Menu:" + a.S.AppName, "main menu opened"); eq(a.menu().items.map(i => i[0]), [a.S.ModeCold, a.S.ModeSauna, a.S.ModeContrast, a.S.MenuStats, a.S.MenuSettings], "five entries in order");
  ok(a.has("BRRN") && a.has("1 / 5"), "title and position shown");
  ok(a.has("‹") && a.has("›"), "arrows at the sides of the chosen entry"); ok(!a.render().ops.some(o => o.op === "rect" && (o.color === 0x555555 || o.color === 0x55AAFF)), "no highlight band or bar");
  { const st = start({}, {}, true); st.press("START"); st.pick(st.S.MenuStats); const rows = st.render().ops.filter(o => o.op === "text" && o.font === "FRow"); const lefts = new Set(rows.filter(o => (o.just & 3) === 2).map(o => o.x)); const rights = new Set(rows.filter(o => (o.just & 3) === 0).map(o => o.x)); eq([lefts.size, rights.size], [1, 1], "all stats rows start and end at the same x"); ok(rows.filter(o => (o.just & 3) === 2).every(o => /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(o.text)), "stats labels start with a capital letter"); }
  ok(a.render().ops.some(o => o.op === "text" && o.font === "FIcoXS" && o.text === "m"), "snowflake icon before the plunge entry"); a.press("DOWN"); ok(a.render().ops.some(o => o.op === "text" && o.font === "FIcoXS" && o.text === "s"), "heat icon before the sauna entry"); a.press("UP"); a.press("UP"); eq(a.menu().focus, 4, "UP on the first entry wraps to the last"); a.press("DOWN"); eq(a.menu().focus, 0, "DOWN wraps back");
  a.pick(a.S.MenuSettings); eq(a.topName(), "Menu:" + a.S.MenuSettings, "settings opened"); const items = () => a.menu().items; eq(items().length, 14, "14 settings");
  { const fonts = new Set(); for (let i = 0; i < 14; i++) { fonts.add(a.render().ops.find(o => o.op === "text" && o.text === items()[i][0]).font); a.press("DOWN"); } eq([...fonts], ["FTiny"], "every setting name uses the same font"); }
  const keys = ["coldTarget", "saunaTarget", "rounds", "coldFirst", "combined", "tempInName", "interval", "coldLimit", "saunaLimit", "hrLimit", "breath", "gps"];
  eq([items()[0][1], items()[1][1]], ["10:00", "15:00"], "default goals: plunge 10:00, sauna 15:00");
  // every setting opens its own screen; START saves, BACK keeps the old value
  a.press("START"); eq(a.topName(), "NumPickerView", "START on the plunge goal opens a picker"); ok(a.texts().includes("10") && a.has("min"), "picker shows 10 min"); a.press("UP"); a.press("UP"); a.press("UP"); a.press("START");
  eq(a.W.props.get("coldTarget"), 780, "13 minutes saved as 780 s"); eq(items()[0][1], "13:00", "menu shows 13:00"); eq(a.topName(), "Menu:" + a.S.MenuSettings, "back in settings");
  a.press("START"); a.press("DOWN"); a.press("BACK"); eq(a.W.props.get("coldTarget"), 780, "BACK in the picker keeps the old value");
  a.press("START"); for (let k = 0; k < 13; k++) a.press("DOWN"); ok(a.has(a.S.Off), "0 minutes shown as Off"); a.press("DOWN"); ok(a.texts().includes("60"), "DOWN below 0 wraps to 60"); a.press("UP"); a.press("START"); eq(a.W.props.get("coldTarget"), 0, "0 = goal off"); eq(items()[0][1], a.S.Off, "menu shows off");
  a.press("DOWN"); a.press("START"); eq(a.topName(), "NumPickerView", "sauna goal opens a picker too"); for (let k = 0; k < 7; k++) a.press("UP"); a.press("START"); eq(a.W.props.get("saunaTarget"), 1320, "22 minutes saved for the sauna");
  a.press("DOWN"); a.press("START"); ok(a.texts().includes("3"), "rounds picker shows 3"); for (let k = 0; k < 3; k++) a.press("DOWN"); ok(a.has(a.S.NoLimit), "0 rounds shown as no limit"); a.press("START"); eq(a.W.props.get("rounds"), 0, "no limit saved"); eq(items()[2][1], a.S.NoLimit, "menu shows no limit");
  a.press("START"); a.press("UP"); a.press("UP"); a.press("START"); eq(a.W.props.get("rounds"), 2, "2 rounds saved");
  a.press("DOWN"); eq([items()[3][0], items()[3][1]], [a.S.SetFirst, a.S.FirstSauna], "'session starts with' follows the rounds, default: sauna"); a.press("START"); ok(a.has(a.S.FirstSauna) && a.has("1 / 2"), "list: sauna / cold plunge");
  a.press("BACK"); eq(a.W.props.get("coldFirst"), false, "BACK keeps 'sauna'"); a.press("START"); a.press("DOWN"); ok(a.has(a.S.FirstCold), "second entry: cold plunge"); a.press("START"); eq(a.W.props.get("coldFirst"), true, "'cold plunge' saved as boolean true"); eq(items()[3][1], a.S.FirstCold, "menu shows the choice");
  a.press("START"); a.press("DOWN"); a.press("START"); eq([a.W.props.get("coldFirst"), items()[3][1]], [false, a.S.FirstSauna], "and back to sauna");
  a.press("DOWN"); a.press("START"); eq(a.topName(), "NumPickerView", "session-saving setting opens a list"); ok(a.has(a.S.SaveSeparate) && a.has("1 / 2"), "list: separate / one activity"); a.press("DOWN"); a.press("START"); eq(a.W.props.get("combined"), true, "'one activity' saved as boolean true"); eq(items()[4][1], a.S.SaveOne, "menu shows one activity");
  a.press("DOWN"); eq([items()[5][0], items()[5][1]], [a.S.SetTempName, a.S.Off], "'temperature in the name' follows session saving, default: off"); a.press("START"); ok(a.has(a.S.Off) && a.has("1 / 2"), "list: off / on"); a.press("BACK"); eq(a.W.props.get("tempInName"), false, "BACK keeps it off");
  a.press("START"); a.press("DOWN"); ok(a.has(a.S.On) && a.has("2 / 2"), "second entry: on"); a.press("START"); eq([a.W.props.get("tempInName"), items()[5][1]], [true, a.S.On], "'on' saved as boolean true and shown in the menu");
  a.press("DOWN"); a.press("START"); ok(a.has("1 / 9"), "interval list has nine values"); a.press("DOWN"); a.press("DOWN"); a.press("START"); eq(a.W.props.get("interval"), 60, "1:00 interval saved"); eq(items()[6][1], "1:00", "menu shows 1:00");
  a.press("START"); for (let k = 0; k < 6; k++) a.press("DOWN"); a.press("START"); eq(a.W.props.get("interval"), 1800, "last entry is 30:00"); eq(items()[6][1], "30:00", "menu shows 30:00"); a.press("START"); a.press("DOWN"); ok(a.texts().includes("0:30") === false && a.has("1 / 9"), "DOWN from the last entry wraps to the first (Off)"); for (let k = 0; k < 2; k++) a.press("DOWN"); a.press("START"); eq(a.W.props.get("interval"), 60, "back to 1:00");
  a.press("START"); a.press("BACK"); eq(a.W.props.get("interval"), 60, "BACK in a list keeps the old value");
  a.press("DOWN"); a.press("START"); ok(a.has(a.S.Off), "plunge alarm picker, off"); a.press("UP"); ok(a.has("min") && a.texts().includes("1"), "1 min with unit"); a.press("DOWN"); for (let k = 0; k < 7; k++) a.press("UP"); a.press("START"); eq(a.W.props.get("coldLimit"), 420, "plunge alarm 7 min saved"); eq(items()[7][1], "7:00", "menu shows 7:00");
  a.press("DOWN"); a.press("START"); for (let k = 0; k < 25; k++) a.press("UP"); a.press("START"); eq(a.W.props.get("saunaLimit"), 1500, "sauna alarm 25 min saved");
  a.press("DOWN"); a.press("START"); for (let k = 0; k < 12; k++) a.press("UP"); a.press("START"); eq(a.W.props.get("hrLimit"), 145, "HR alarm 145 bpm saved (off, 90, then 5-bpm steps)"); eq(items()[9][1], "145 bpm", "menu shows 145 bpm");
  a.press("DOWN"); a.press("START"); a.press("DOWN"); a.press("START"); eq(a.W.props.get("breath"), 30, "breathing guide 30 s"); a.press("DOWN"); a.press("START"); a.press("DOWN"); a.press("START"); eq(a.W.props.get("gps"), false, "GPS switched off"); eq(items()[11][1], a.S.Off, "menu shows off");
  a.press("DOWN"); eq(items()[12][0], a.S.SetAskSauna, "temperature-per-sauna setting follows the GPS"); a.press("START"); a.press("DOWN"); a.press("START"); eq(a.W.props.get("askSauna"), true, "switched on");
  a.press("DOWN"); eq([items()[13][0], items()[13][1]], [a.S.SetBigText, a.S.Off], "'large text' is the last setting, default: off"); a.press("START"); ok(a.has(a.S.Off) && a.has("1 / 2"), "list: off / on"); a.press("BACK"); eq(a.W.props.get("bigText"), false, "BACK keeps it off");
  a.press("START"); a.press("DOWN"); a.press("START"); eq([a.W.props.get("bigText"), items()[13][1]], [true, a.S.On], "'on' saved as boolean true and shown in the menu");
  eq(a.render().ops.find(o => o.op === "text" && o.text === a.S.SetBigText).font, "FTinyB", "the list is redrawn in the large font at once, without leaving it");
  a.press("START"); a.press("DOWN"); a.press("START"); eq([a.W.props.get("bigText"), a.render().ops.find(o => o.op === "text" && o.text === a.S.SetBigText).font], [false, "FTiny"], "switched off again: normal font at once");
  a.press("DOWN"); eq(a.menu().focus, 0, "DOWN wraps around to the first setting"); eq(items()[4][1], a.S.SaveOne, "session saving shows 'one activity'");
  // real defaults reach the session
  const b = start({}, {}, true); toReady(b, "contrast"); ok(b.has("15:00") && b.has("10:00"), "ready screen shows the default goals"); eq([b.model().f.coldTarget, b.model().f.saunaTarget], [600, 900], "model uses 600 s / 900 s");
  // contrast without a round limit: phases keep alternating until BACK x2
  const u = start({}, { rounds: 0 }); toReady(u, "contrast"); ok(u.has(u.S.NoLimit), "ready screen says no limit"); for (let i = 0; i < 9; i++) { u.press("START"); u.wait(5); u.press("START"); u.wait(4); } u.press("START"); u.wait(3);
  ok(u.state() === 1 && u.model().f.idx === 9, "tenth phase running, session not over"); ok(u.has(u.S.LblRound + " 5") && !u.has(" / "), "round number without a total"); u.press("BACK"); u.press("BACK"); eq(u.state(), 3, "BACK x2 ends an unlimited session"); finishSummary(u, 4); u.press("START"); eq(u.W.saved.length, 10, "ten activities saved"); cleanState(u, "after unlimited");
  const v = start({}, { rounds: 0 }); toReady(v, "cold"); v.press("START"); v.wait(5); v.press("START"); eq(v.state(), 3, "rounds = 0 does not turn a plunge into a session"); finishSummary(v, 4); v.press("START"); eq(v.W.saved.length, 1, "one plunge saved");
  const w2 = start({}, { rounds: 0 }); toReady(w2, "sauna"); w2.press("START"); w2.wait(5); w2.press("START"); eq(w2.state(), 3, "rounds = 0 does not turn a sauna into a session");
  const lng = start({}, { rounds: 0, combined: true }); toReady(lng, "contrast"); for (let i = 0; i < 46; i++) { lng.press("START"); lng.wait(2); lng.press("START"); }
  eq(lng.state(), 2, "an unlimited session is still running after 46 phases (beyond the initial plan of 40)"); ok(lng.has(lng.S.LblNext), "transition shows the next phase"); lng.press("START"); lng.wait(2); lng.press("BACK"); lng.press("BACK"); eq(lng.state(), 3, "BACK x2 ends it"); finishSummary(lng, 4); lng.press("START"); eq(lng.W.saved[0].laps, 47, "47 laps saved");
};

T["9. Angielski, Fahrenheit, zegar 12 h"] = () => {
  const a = start({ lang: "eng", units: "statute", is24: false, epoch: 1795284000 + 6 * 3600 }); a.press("START"); ok(a.has("Cold plunge") && a.has("BRRN"), "English menu");
  a.pick("Cold plunge"); ok(a.has("°F"), "picker in Fahrenheit"); ok(a.has("39"), "4 °C shown as 39 °F"); a.press("DOWN"); a.press("DOWN"); a.press("DOWN"); a.press("START"); ok(a.has("Lake") && a.has("2 / 7"), "water type list in English, starts at Lake"); a.press("UP"); ok(a.has("Tub"), "UP moves to the previous entry"); a.press("UP"); ok(a.has("Other"), "list wraps around"); a.press("DOWN"); a.press("DOWN"); a.press("DOWN"); ok(a.has("Sea"), "DOWN moves to the next entry");  a.press("START");
  eq(a.model().f.waterTemp, 2, "36 °F stored as 2 °C"); a.press("START"); a.wait(30); ok(a.has("36°F"), "phase screen shows °F"); a.press("DOWN"); ok(a.texts().some(t => /^(1[0-2]|[1-9]):\d{2}$/.test(t)), "12-hour clock on the time page"); a.press("UP");
  a.press("START"); finishSummary(a, 4); a.press("START"); eq([a.W.saved[0].name, a.W.saved[0].fields.water_temp, a.W.saved[0].fields.water_type], ["Cold plunge", 2, "Sea"], "English activity, FIT in Celsius");
  const b = start({ lang: "eng", units: "statute" }); toReady(b, "sauna"); eq(b.model().f.saunaTemp, 85, "185 °F default (85 °C) stored as 85 °C");
};

T["10. Pamięć między uruchomieniami: sezony, przeglądanie lat"] = () => {
  const storage = new Map(); const day = 86400; const base = 1795284000;      // 21 Nov 2026
  const run = (epoch, mode) => { const a = start({ storage, epoch }); toReady(a, mode || "cold"); a.press("START"); a.wait(60); a.press("START"); finishSummary(a, 4); a.press("START"); return a; };
  run(base); run(base + 2 * day); run(base + 8 * day, "sauna"); let s = storage.get("seasons").get(2026); eq([s.get("cold"), s.get("sauna"), s.get("coldTime"), s.get("saunaTime")], [2, 1, 120, 60], "season 2026/27 accumulates");
  eq(storage.get("last").get("wt"), 4, "last temperature remembered");
  run(base + 240 * day); const all = storage.get("seasons"); eq([all.get(2026).get("cold"), all.get(2027).get("cold")], [2, 1], "after 1 July a new season starts, the old one is kept");
  const a = start({ storage, epoch: base + 241 * day }); a.press("START"); a.pick(a.S.MenuStats); ok(a.has("SEZON 2027/28") && a.texts().includes("1"), "stats open on the current season"); ok(a.has(a.S.HintYears), "hint about other seasons");
  a.press("DOWN"); ok(a.has("SEZON 2026/27") && a.texts().includes("2"), "DOWN shows the previous season"); a.press("DOWN"); ok(a.has("SEZON 2027/28"), "wraps around"); a.press("UP"); ok(a.has("SEZON 2026/27"), "UP goes back");
  const b = start({ epoch: base }); b.press("START"); b.pick(b.S.MenuStats); ok(b.has("SEZON 2026/27") && !b.has(b.S.HintYears), "no history: current season only, no hint"); b.press("BACK"); b.press("BACK"); ok(!b.texts().some(x => /wejść|Seria/.test(x)), "home no longer shows season or streak");
};

T["11. Sytuacje brzegowe: zamknięcie w trakcie, brak tętna, brak wibracji, spóźnione tyknięcia, dotyk"] = () => {
  let a = start(); toReady(a, "cold"); a.press("START"); a.wait(50); a.stop(); eq(a.W.saved.map(s => s.timerSec), [50], "closing the app mid-phase saves the recording"); cleanState(a, "after forced stop");
  eq(a.W.storage.get("seasons").get(2026).get("cold"), 1, "a plunge saved on a forced stop still reaches the stats");
  a = start(); toReady(a, "contrast"); a.press("START"); a.wait(600); a.press("START"); a.stop(); eq(a.W.storage.get("seasons").get(2026).get("longestSauna"), 600, "a finished sauna reaches the stats even when the app is closed on the transition screen");
  a = start({ hr: () => null }); toReady(a, "contrast"); a.press("START"); a.wait(30); ok(a.has("--"), "missing heart rate shown as --"); a.press("DOWN"); a.render(); a.press("DOWN"); a.render(); a.press("START"); a.wait(5); a.press("START"); a.wait(20);
  a.press("BACK"); a.press("BACK"); finishSummary(a, 4); a.render(); a.press("START"); ok(a.W.saved.every(s => s.fields.hr_min === undefined), "no HR field when there was no heart rate"); eq(a.W.warnings, [], "no warnings without HR");
  a = start({ hasVibe: false }, { interval: 30 }); toReady(a, "cold"); a.press("START"); a.wait(100); a.press("START"); eq(a.state(), 3, "works on a watch without vibration");
  a = start({}, { coldTarget: 60, interval: 20 }); toReady(a, "cold"); a.press("START"); const t0 = a.W.clock; a.wait(100, 2500);
  eq(a.W.vibes.map(x => x.kind), ["short", "short", "short", "double", "short", "short"], "late timer ticks: every alert still fires exactly once");
  a = start(); toReady(a, "cold"); a.press("START"); a.wait(10); for (const k of ["TAP", "SWIPE", "HOLD", "MENU"]) a.press(k); eq(a.state(), 1, "touch and long-press are ignored during a phase"); eq(a.topName(), "SessionView", "still on the session screen");
  a = start(); toReady(a, "sauna"); a.press("START"); a.wait(20); a.press("START"); finishSummary(a, 4); a.press("START");            // saved
  a.pick(a.S.ModeSauna); a.press("START"); ok(a.has(a.S.HintSaving), "ready screen shows 'saving' right after the previous save"); a.press("START"); eq(a.state(), 0, "START right after the previous session was saved: not started yet"); ok(a.has(a.S.HintQueued), "but remembered");
  a.wait(3); eq(a.state(), 1, "the new session starts by itself when the watch is ready"); eq(a.W.warnings, [], "no restart-too-soon warning");
  a = start(); a.press("TAP"); eq(a.topName(), "HomeView", "tap on the home screen does nothing (buttons only)");
  a = start(); eq(a.topName(), "HomeView", "home shown first"); a.wait(2); eq(a.topName(), "HomeView", "still home after 2 s"); a.wait(1); eq(a.topName(), "Menu:" + a.S.AppName, "menu opens by itself after 3 s"); ok(a.W.timers.every(x => !x.running), "home timer stopped");
  a.press("BACK"); eq(a.topName(), "HomeView", "BACK returns to home"); a.wait(5); eq(a.topName(), "HomeView", "the menu does not open again by itself"); a = start(); a.press("MENU"); eq(a.topName(), "Menu:" + a.S.AppName, "long-press UP on home opens the menu");
};

T["12. Wszystkie rozmiary ekranu: każdy stan się rysuje"] = () => {
  for (const width of [218, 240, 260, 280, 360, 390, 416, 454, 466]) for (const amoled of [false, true]) {
    const a = start({ width, amoled }, { coldLimit: 30, breath: 20, rounds: 2 }); let n = 0; const draw = () => { a.render(); n++; };
    draw(); a.press("START"); draw(); a.pick(a.S.ModeContrast); draw(); a.press("START"); draw(); a.press("DOWN"); a.press("DOWN"); draw(); a.press("START"); draw(); a.press("START"); draw();
    a.press("START"); a.wait(5); draw(); a.wait(700); draw(); a.press("DOWN"); draw(); a.press("DOWN"); draw(); a.press("BACK"); draw(); a.press("START"); a.wait(2); draw(); a.press("BACK"); draw(); a.wait(5);
    a.press("START"); a.wait(10); draw(); a.wait(40); draw(); a.press("START"); a.wait(4); a.press("START"); a.wait(3); a.press("START"); a.wait(4); a.press("START"); a.wait(3); a.press("START"); draw(); a.wait(61); draw(); a.press("START");
    a.pick(a.S.MenuStats); draw(); ok(a.topName() === "StatsView" && a.W.saved.length === 4, `${width}px ${amoled ? "AMOLED" : "MIP"}: ${n} states drawn without errors, flow completed`);
  }
};

T["13. Test losowy: 60 000 przypadkowych naciśnięć"] = () => {
  let seed = 12345; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const keys = ["START", "START", "START", "BACK", "UP", "DOWN", "DOWN", "MENU", "TAP", "SWIPE", "HOLD"]; let steps = 0, sessions = 0, exits = 0;
  for (let run = 0; run < 40; run++) {
    const sizes = [218, 240, 260, 280, 360, 390, 416, 454, 466];
    const a = start({ width: sizes[rnd(9)], amoled: rnd(2) === 1, lang: rnd(2) ? "pol" : "eng", units: rnd(3) ? "metric" : "statute", is24: rnd(2) === 1, hasVibe: rnd(5) !== 0 },
      { combined: rnd(2) === 1, rounds: 1 + rnd(4), interval: [0, 30, 60][rnd(3)], coldLimit: [0, 120][rnd(2)], saunaLimit: [0, 600][rnd(2)], hrLimit: [0, 120][rnd(2)], breath: [0, 30][rnd(2)], gps: rnd(2) === 1, coldTarget: [0, 60, 180][rnd(3)], saunaTarget: [0, 300][rnd(2)] });
    a.W.hr = () => rnd(12) === 0 ? null : 50 + rnd(110);
    for (let i = 0; i < 1500 && !a.W.exited; i++) { steps++;
      if (rnd(3) === 0) a.advance([200, 1000, 3000, 7000, 61000, 400000][rnd(6)], rnd(4) === 0 ? 2500 : 1000); else a.press(keys[rnd(keys.length)]);
      if (a.W.exited) break; a.render();
      const top = a.topName();
      if (top === "HomeView" || top === "Menu:" + a.S.AppName || top.startsWith("Menu:" + a.S.MenuSettings) || top === "StatsView") { if (a.W.session || a.W.gps.on || a.W.timers.some(t => t.running && t.cb.name !== "onTimeout")) { ok(false, `run ${run}: recording/GPS/timer still active on ${top}`); return; } }
      if (top === "SummaryView" && a.model() && a.model().f.state !== 3) { ok(false, "summary shown before the session ended"); return; }
    }
    a.stop(); if (a.W.exited) exits++; sessions += a.W.saved.length + a.W.discarded.length;
    if (a.W.session) { ok(false, `run ${run}: recording still open after the app stopped`); return; }
    if (a.W.warnings.length) { ok(false, `run ${run}: API misuse: ${a.W.warnings[0]}`); return; }
    for (const s of a.W.saved) if (s.timerSec < 0 || !/^(Morsowanie|Sauna|Cold plunge)( -?\d+°?C)?$/.test(s.name)) { ok(false, "bad saved activity " + JSON.stringify(s)); return; }
  }
  ok(true, `${steps} random steps, ${sessions} recorded activities, ${exits} app exits - no errors, no leaks`);
};

T["14. Test losowy na zegarkach dotykowych i z przyciskami: gesty, różne sposoby zgłaszania klawiszy, awarie zapisu"] = () => {
  let seed = 2026121; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const TOUCH = { vivoactive4: 260, vivoactive4s: 218, vivoactive5: 390, vivoactive6: 390, venu: 390, venu2: 416, venu2s: 360, venu2plus: 416, venu3: 454, venu3s: 390, venu441mm: 390, venu445mm: 454, d2air: 390, d2airx10: 416, legacysagarey: 218, legacyherofirstavenger: 260, approachs50: 390 },
    BUTTON = { fr955: 260, fenix7s: 240, fr265: 416, fenix8solar51mm: 280, epix2pro51mm: 454, fr245: 240, instinct3amoled45mm: 390, instinct3amoled50mm: 416, instinctcrossoveramoled: 390, fenix9pro51mm: 466, fr265s: 360 };
  const GESTURES = ["TAP", "HOLD", "SWIPE_LEFT", "SWIPE", "SWIPE_UP", "SWIPE_DOWN"];
  const snap = a => { const m = a.model(), f = a.top() ? a.top().view.f : {}; return JSON.stringify([a.topName(), a.W.stack.length, m ? [m.f.state, m.f.idx, m.f.pendingSave, m.f.backArmedMs !== null, m.f.queuedStartMs !== null, m.f.count, m.f.total] : null, a.W.saved.length, a.W.discarded.length, a.W.session ? a.W.session.recording : null, f.value, f.focus, f.page, f.idx]); };
  let steps = 0, gestures = 0, acts = 0, runs = 0;
  for (let run = 0; run < 60; run++) { runs++;
    const touch = run % 2 === 0; const pool = touch ? TOUCH : BUTTON; const id = Object.keys(pool)[rnd(Object.keys(pool).length)];
    const order = [null, null, "down-key-up", "down-key"][rnd(4)], noDown = rnd(8) === 0, sm = [null, "key", "full", "fr955"][rnd(4)];
    const tag = `run ${run} (${id}, key order ${noDown ? "no down" : order || "down-up-key"}, swipe right as ${sm || "touch"})`;
    const keys = touch ? ["START", "START", "START", "BACK", "BACK", "BACK_HOLD", "SWIPE_UP", "SWIPE_DOWN", "SWIPE_UP", "TAP", "HOLD", "SWIPE_LEFT", "SWIPE"]
                       : ["START", "START", "START", "BACK", "BACK", "BACK_HOLD", "UP", "DOWN", "DOWN", "MENU", "CLOCK", "TAP", "HOLD", "SWIPE_LEFT", "SWIPE", "SWIPE_UP", "SWIPE_DOWN"];
    // On these watches a swipe to the right can reach the app as a BACK key that cannot be told from the button
    // (no key-down reports, or no releases reported): there it may act as BACK, everywhere else it must do nothing.
    const strict = !noDown && order !== "down-key";
    const cfg = { combined: rnd(2) === 1, rounds: rnd(5), coldFirst: rnd(2) === 1, askSauna: rnd(2) === 1, interval: [0, 30][rnd(2)], coldLimit: [0, 120][rnd(2)], saunaLimit: [0, 300][rnd(2)], hrLimit: [0, 120][rnd(2)], breath: [0, 30][rnd(2)], gps: rnd(2) === 1, coldTarget: [0, 60, 180][rnd(3)], saunaTarget: [0, 300][rnd(2)] };
    const world = { device: id, width: pool[id], amoled: rnd(2) === 1, lang: rnd(2) ? "pol" : "eng", units: rnd(3) ? "metric" : "statute", swipeMode: sm, keyOrder: order, noKeyDown: noDown, pressMs: [60, 185, 400][rnd(3)], hasVibe: rnd(5) !== 0 };
    let budget = 900, storage = new Map();
    while (budget > 0) {   // the app is started again (with what it stored) every time a BACK on the first screen closed it
    const a = start(Object.assign({ storage }, world), cfg, true);
    a.askFeeling = true; a.askSaunaType = true;
    a.W.hr = () => rnd(12) === 0 ? null : 50 + rnd(110);
    for (; budget > 0 && !a.W.exited; ) { steps++; budget--;
      a.W.failSave = rnd(40) === 0; a.W.failStart = rnd(40) === 0; a.W.failCreate = rnd(60) === 0;
      if (rnd(3) === 0) { a.advance([200, 1000, 3000, 7000, 61000, 400000][rnd(6)], rnd(4) === 0 ? 2500 : 1000); }
      else { const k = keys[rnd(keys.length)]; const isGesture = GESTURES.includes(k);
        const inert = isGesture && ((k === "SWIPE") ? strict : (!touch || k === "TAP" || k === "HOLD" || k === "SWIPE_LEFT"));
        const before = inert ? snap(a) : null; a.press(k);
        if (isGesture) { gestures++; if (a.W.exited || a.W.stack.length === 0) { if (!(k === "SWIPE" && !strict)) { ok(false, `${tag}: the gesture ${k} closed the app`); return; } }
          else if (inert && snap(a) !== before) { ok(false, `${tag}: the gesture ${k} changed something: ${before} -> ${snap(a)}`); return; } } }
      if (a.W.exited || a.W.stack.length === 0) break; a.render();
      const top = a.topName(), m = a.model();
      if (top === "HomeView" || top === "Menu:" + a.S.AppName || top.startsWith("Menu:" + a.S.MenuSettings) || top === "StatsView") { if (a.W.session || a.W.gps.on || a.W.timers.some(t => t.running && t.cb.name !== "onTimeout")) { ok(false, `${tag}: recording/GPS/timer still active on ${top}`); return; } }
      if (top === "SummaryView" && m && m.f.state !== 3) { ok(false, `${tag}: summary shown before the session ended`); return; }
      if (m) { const f = m.f; if (f.state < 0 || f.state > 3 || f.idx < 0 || f.idx > f.plan.length || f.count.some(x => x < 0) || f.total.some(x => x < 0)) { ok(false, `${tag}: impossible session state ${JSON.stringify([f.state, f.idx, f.count, f.total])}`); return; }
        if (top === "SessionView" && f.state === 3) { ok(false, `${tag}: the finished session is still on its screen`); return; } }
    }
    a.W.failSave = false; a.W.failStart = false; a.W.failCreate = false; a.stop(); acts += a.W.saved.length + a.W.discarded.length;
    if (a.W.session) { ok(false, `${tag}: recording still open after the app stopped`); return; }
    if (a.W.warnings.length) { ok(false, `${tag}: API misuse: ${a.W.warnings[0]}`); return; }
    for (const sv of a.W.saved) if (sv.timerSec < 0 || !/^(Morsowanie|Sauna|Cold plunge)$/.test(sv.name)) { ok(false, `${tag}: bad saved activity ${JSON.stringify(sv).slice(0, 200)}`); return; }
    const seasons = a.W.storage.get("seasons"); if (seasons) for (const [y, d] of seasons) for (const [k, v] of d) if (k !== "season" && (!Number.isInteger(v) || v < 0)) { ok(false, `${tag}: stats of ${y} hold ${k} = ${v}`); return; }
    storage = a.W.storage; budget -= 3;
    }
  }
  if (process.env.KSHOW) console.log(`   14: ${runs} runs, ${steps} steps, ${gestures} gestures, ${acts} activities`);
  ok(steps > 20000 && acts > 300, `enough was exercised: ${steps} steps, ${acts} activities`);
  ok(true, `${runs} runs, ${steps} random steps with ${gestures} touch gestures, ${acts} activities - no errors, no leaks, no gesture with an effect it must not have`);
};

// ---------------------------------------------------------------------------
let crashed = 0;
// KONLY=prefix,prefix runs only the scenarios whose names start with one of them (used by the mutation test)
const ONLY = process.env.KONLY ? process.env.KONLY.split("|") : null;
for (const name of Object.keys(T).filter(n => !ONLY || ONLY.some(p => n.startsWith(p)))) {
  current = name; const before = results.length;
  try { T[name](); } catch (e) { if (process.env.KFAST) { console.log(`   CRASH ${name}: ${e.message}`); console.log("TOTAL: 0 passed, 1 failed (stopped at the first failure)"); process.exit(1); } crashed++; results.push({ test: name, ok: false, msg: "CRASH: " + e.message }); console.log(`   CRASH ${name}: ${e.message}`); if (process.env.KSTACK) console.log(e.stack.split("\n").slice(0,6).join("\n")); }
  const mine = results.slice(before); const bad = mine.filter(r => !r.ok).length;
  console.log(`${bad ? "✗" : "✓"} ${name}  (${mine.length - bad}/${mine.length})`);
}
const fails = results.filter(r => !r.ok);
console.log(`\nTOTAL: ${results.length - fails.length} passed, ${fails.length} failed, ${results.length} checks in ${Object.keys(T).length} scenarios`);
if (!process.env.KNOWRITE && !ONLY) fs.writeFileSync(__dirname + "/results.json", JSON.stringify({ results, total: results.length, failed: fails.length }, null, 1));
process.exit(fails.length ? 1 : 0);
