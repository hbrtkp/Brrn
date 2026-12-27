// Coverage of the app code by the test suite and the screen walk-through.
//   BRRN_COV=/tmp/cov_tests.json node tests.js ; BRRN_COV=/tmp/cov_show.json node showcase.js
//   node coverage.js /tmp/cov_tests.json /tmp/cov_show.json
// Lists statements that never ran and conditions that only ever went one way. The few that are
// kept on purpose are named below with the reason; anything else makes the script fail, so that
// neither dead code nor an untested path can come back unnoticed.
const fs = require("fs"), path = require("path");
const plugin = require("/home/claude/mcparse/node_modules/@markw65/prettier-plugin-monkeyc"); const p = (plugin.default || plugin).parsers.monkeyc;
const SRC = "/home/claude/Brrn/source";
const KEPT = {
  "BrrnApp.mc|onStop|TRUE|if (flow != null) {": "the system may stop an app it never started",
  "Buttons.mc|onSelect|NEVER|return false;": "default of the base class; every screen has its own START",
  "Menus.mc|drawMenuIcon|TRUE|} else if (icon == :icoSettings) {": "last entry of a list of names, written out for readability",
  "Menus.mc|onMain|TRUE|} else if (id == :settings) {": "last entry of a list of names, written out for readability",
  "SessionModel.mc|next|TRUE|} else if (state == ST_PHASE) {": "START after the session ended must do nothing",
  "Recorder.mc|resume|TRUE|if (session != null && !session.isRecording()) {": "asks the watch for the real state of the recording",
  "Recorder.mc|save|TRUE|if (!session.isRecording()) {": "asks the watch for the real state of the recording",
  "SessionModel.mc|readWatchTemp|TRUE|if (it != null) {": "sensor history of the watch; the emulator always returns an iterator here",
  "SessionModel.mc|readWatchTemp|TRUE|if (sample != null && sample.data != null) {": "sensor history of the watch; the emulator always has a sample here",
  "Stats.mc|drawRows|TRUE|if (dy < rad) {": "keeps a square root from a negative number if a row is ever placed outside the round screen",
  "Util.mc|fitY|NEVER|return y;": "a text too wide for any line of the screen: drawn at the last position tried",
};
const cov = { st: {}, br: {} };
for (const f of process.argv.slice(2)) { const c = JSON.parse(fs.readFileSync(f, "utf8")); Object.assign(cov.st, c.st); for (const k in c.br) cov.br[k] = (cov.br[k] || 0) | c.br[k]; }
function walk(n, fn, parent) { if (!n || typeof n !== "object") return; if (Array.isArray(n)) { n.forEach(x => walk(x, fn, parent)); return; } if (n.type) fn(n, parent); for (const k in n) if (k !== "loc" && k !== "comments") walk(n[k], fn, n.type ? n : parent); }
const ST = new Set(["VariableDeclaration", "ExpressionStatement", "IfStatement", "ForStatement", "WhileStatement", "ReturnStatement", "BreakStatement", "TryStatement"]);
let total = 0, conds = 0; const found = new Map();
for (const f of fs.readdirSync(SRC).filter(x => x.endsWith(".mc")).sort()) { const src = fs.readFileSync(path.join(SRC, f), "utf8"); const lines = src.split("\n"); const ast = p.parse(src, null, { filepath: f });
  walk(ast, n => { if (n.type !== "FunctionDeclaration" || !n.body) return; const fnName = n.id.name;
    walk(n.body, (m, par) => { const text = m.loc ? lines[m.loc.start.line - 1].trim() : "";
      if (ST.has(m.type) && m.loc && !(par && par.type === "ForStatement" && par.init === m)) { total++; if (!cov.st[f + ":" + m.loc.start.line]) found.set(`${f}|${fnName}|NEVER|${text}`, `${f}:${m.loc.start.line}`); }
      if ((m.type === "IfStatement" || m.type === "ConditionalExpression" || m.type === "LogicalExpression") && m.loc) { conds++; const v = cov.br[f + ":" + m.loc.start.line + ":" + m.loc.start.column + ":" + m.type]; if (v === 1 || v === 2) found.set(`${f}|${fnName}|${v === 1 ? "TRUE" : "FALSE"}|${text}`, `${f}:${m.loc.start.line}`); } }); }); }
let bad = 0;
for (const [k, where] of found) if (!(k in KEPT)) { bad++; const [, fn, kind, text] = k.split("|"); console.log(`${kind === "NEVER" ? "NEVER RUN   " : "ALWAYS " + kind.padEnd(5)} ${where} (${fn}): ${text.slice(0, 100)}`); }
for (const k in KEPT) if (!found.has(k)) { bad++; console.log(`LISTED AS KEPT BUT NOT FOUND (now covered, or the code changed): ${k}`); }
const kept = [...found.keys()].filter(k => k in KEPT);
fs.writeFileSync(__dirname + "/coverage.json", JSON.stringify({ statements: total, conditions: conds, neverRun: kept.filter(k => k.includes("|NEVER|")).length, oneWay: kept.filter(k => !k.includes("|NEVER|")).length, kept: kept.map(k => { const [file, fn, kind, text] = k.split("|"); return { file, fn, kind, text, why: KEPT[k] }; }), unexplained: bad }, null, 1));
console.log(`coverage: ${total} statements, ${conds} conditions; kept on purpose: ${kept.length}; unexplained: ${bad}`);
process.exit(bad ? 1 : 0);
