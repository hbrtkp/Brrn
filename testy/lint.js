// Unused-local check, like the Garmin compiler's warning. Exit 1 if anything is found.
const fs=require("fs"),path=require("path"); const plugin=require("/home/claude/mcparse/node_modules/@markw65/prettier-plugin-monkeyc"); const p=(plugin.default||plugin).parsers.monkeyc;
const SRC="/home/claude/Brrn/source"; let bad=0;
function walk(n,fn){ if(!n||typeof n!=="object")return; if(Array.isArray(n)){n.forEach(x=>walk(x,fn));return;} fn(n); for(const k in n) if(k!=="loc") walk(n[k],fn); }
for(const f of fs.readdirSync(SRC).filter(x=>x.endsWith(".mc"))){ const ast=p.parse(fs.readFileSync(path.join(SRC,f),"utf8"),null,{filepath:f});
  walk(ast,n=>{ if(n.type!=="FunctionDeclaration")return; const decl=new Map(); walk(n.body,m=>{ if(m.type==="VariableDeclaration") for(const d of m.declarations) decl.set(d.id.name,d.loc.start.line); });
    const used=new Map(); walk(n.body,m=>{ if(m.type==="Identifier") used.set(m.name,(used.get(m.name)||0)+1); });
    for(const [name,line] of decl) if((used.get(name)||0)<=1){ console.log(`${f}:${line}: local variable '${name}' is not used`); bad++; } }); }
// Imports: a Toybox module (Math, Ui, Sys ...) used in a file must be imported there with "using";
// the Garmin compiler stops with "undefined symbol" otherwise. Comments and strings are skipped.
{ const files=fs.readdirSync(SRC).filter(x=>x.endsWith(".mc")).map(f=>[f,fs.readFileSync(path.join(SRC,f),"utf8")]); const all=new Set(["Toybox"]); const imp={};
  for(const [f,t] of files){ imp[f]=new Set(); for(const m of t.matchAll(/^using\s+Toybox\.([\w.]+)(?:\s+as\s+(\w+))?\s*;/gm)){ const al=m[2]||m[1].split(".").pop(); imp[f].add(al); all.add(al); } }
  for(const n of ["Math","Lang","System","Graphics","WatchUi","Application","Time","Timer","Attention","Sensor","SensorHistory","Activity","ActivityRecording","FitContributor","Position","Communications","UserProfile","Weather","Test","StringUtil","Background","Complications"]) all.add(n);
  for(const [f,t] of files){ const code=t.replace(/\/\/.*$/gm,"").replace(/"(?:[^"\\]|\\.)*"/g,'""'); const lines=code.split("\n");
    lines.forEach((ln,i)=>{ if(/^\s*using\s/.test(ln)) return; for(const m of ln.matchAll(/(^|[^\w.:$])([A-Z]\w*)\s*\./g)){ const id=m[2]; if(all.has(id)&&!imp[f].has(id)&&id!=="Toybox"){ console.log(`${f}:${i+1}: '${id}' is used but not imported with "using"`); bad++; } } }); } }
process.exit(bad?1:0);
