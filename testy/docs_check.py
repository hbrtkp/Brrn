"""Checks that README, manuals and the install guide describe what the code does.
Exit code 1 lists every mismatch. Run by pack.sh --docs."""
import re, sys, importlib.util
B = "/home/claude/Brrn/"; E = "/home/claude/emu/"
def load(p): return open(p, encoding="utf-8").read()
def strings(lang):
    base = dict(re.findall(r'<string id="(\w+)">(.*?)</string>', load(B + "resources/strings/strings.xml")))
    if lang == "pl": base.update(dict(re.findall(r'<string id="(\w+)">(.*?)</string>', load(B + "resources-pol/strings/strings.xml"))))
    return base
spec = importlib.util.spec_from_file_location("manual", E + "manual.py"); manual = importlib.util.module_from_spec(spec); spec.loader.exec_module(manual)
problems = []
menus = load(B + "source/Menus.mc"); props = dict(re.findall(r'<property id="(\w+)" type="\w+">(.*?)</property>', load(B + "resources/settings/properties.xml")))
defs = re.findall(r'\["(\w+)", Rez\.Strings\.(\w+), [^,\]]*(?:\[[^\]]*\])?[^,]*, (FMT_\w+), (\d+)\]', menus)
def shown(v, fmt, S):
    v = int(v)
    if fmt == "FMT_SAVE": return S["SaveOne"] if v else S["SaveSeparate"]
    if fmt == "FMT_BOOL": return S["On"] if v else S["Off"]
    if fmt == "FMT_FIRST": return S["FirstCold"] if v else S["FirstSauna"]
    if fmt == "FMT_COUNT": return str(v)
    if v == 0: return S["Off"]
    if fmt == "FMT_BPM": return f"{v} bpm"
    return f"{v // 60}:{v % 60:02d}"
for lang, key in (("pl", "pl"), ("en", "en")):
    S = strings(lang); T = manual.T[key]; table = T["set"]
    if len(table) != len(defs): problems.append(f"{lang} manual: {len(table)} settings in the table, the app has {len(defs)}")
    for (k, sid, fmt, dflt), row in zip(defs, table):
        if row[0] != S[sid]: problems.append(f"{lang} manual: setting name '{row[0]}' but the watch shows '{S[sid]}'")
        val = props[k]; val = "1" if val == "true" else "0" if val == "false" else val
        want = shown(val, fmt, S)
        if not (row[1] == want or (fmt == "FMT_SAVE" and want.startswith(row[1]))): problems.append(f"{lang} manual: default of '{row[0]}' is '{row[1]}', the app uses '{want}'")
    heads = [n for n, d in T["hr"] if d is None]
    for sid, h in zip(("LblTime", "LblSoFar", "LblBody"), heads):
        if h != S[sid]: problems.append(f"{lang} manual: block heading '{h}' but the page is called '{S[sid]}'")
    for (name, _, _), sid in zip(T["modes"], ("ModeCold", "ModeSauna", "ModeContrast")):
        if name != S[sid]: problems.append(f"{lang} manual: mode '{name}' but the menu says '{S[sid]}'")
# README settings tables: same names (as a prefix) and defaults as the app, Polish and English
for lang, fname, head in (("pl", "README.pl.md", "### Ustawienia"), ("en", "README.md", "### Settings")):
    S = strings(lang); readme = load(B + fname)
    rows = re.findall(r"^\| ([^|]+?) \| ([^|]+?) \|$", readme.split(head)[1].split("###")[0], re.M)[1:]
    if len(rows) != len(defs): problems.append(f"{fname}: {len(rows)} settings in the table, the app has {len(defs)}")
    for (k, sid, fmt, dflt), (name, d) in zip(defs, rows):
        val = props[k]; val = "1" if val == "true" else "0" if val == "false" else val
        if not name.startswith(S[sid]): problems.append(f"{fname}: setting '{name}' should start with '{S[sid]}'")
        if d.strip() != shown(val, fmt, S): problems.append(f"{fname}: default of '{S[sid]}' is '{d}', the app uses '{shown(val, fmt, S)}'")
    if lang == "pl" and "README.md" not in readme or lang == "en" and "README.pl.md" not in readme: problems.append(f"{fname}: no link to the other language version")
    if "509bdea7-eaee-40ac-9df0-c5d15f6ef865" not in readme: problems.append(f"{fname}: no link to the Connect IQ Store")
# stale wording anywhere in the documents
stale = [r"[Kk]ontrast(?!App)", r"[Cc]ontrast", r"Statystyki sezonu", r"Season stats", r"DOTYCHCZAS", r"ORGANIZM", r"„Organizm”", r"“Body” screen", r"\bSO FAR\b", r"Limit:", r"Limit tętna", r"Plunge time limit", r"Sauna time limit", r"Sauna HR limit", r"Forerunner do morsowania"]
docs = {"README.md": load(B + "README.md"), "README.pl.md": load(B + "README.pl.md"), "INSTALACJA.md": load(B + "INSTALACJA.md"), "INSTALL.md": load(B + "INSTALL.md"), "manual.py": load(E + "manual.py"), "install_doc.py": load(E + "install_doc.py")}
for name, text in docs.items():
    for pat in stale:
        for m in re.finditer(pat, text):
            line = text[:m.start()].count("\n") + 1; ctx = text.split("\n")[line - 1].strip()[:90]
            if "ActContrast" in ctx or "M_CONTRAST" in ctx or "ready_contrast" in ctx or "ModeContrast" in ctx: continue
            problems.append(f"{name}:{line}: stale wording '{m.group(0)}' – {ctx}")
# constants and files named in the READMEs must exist
import os, glob
src_all = "".join(load(f) for f in glob.glob(B + "source/*.mc"))
for name in ("README.md", "README.pl.md"):
    for m in re.finditer(r"`([A-Z][A-Z0-9]*_[A-Z0-9_]+)\b[^`]*`", docs[name]):
        if m.group(1) not in src_all: problems.append(f"{name}: names the constant {m.group(1)}, which is not in the code")
    for m in re.finditer(r"`(source/\w+\.mc)`", docs[name]):
        if not os.path.exists(B + m.group(1)): problems.append(f"{name}: names the file {m.group(1)}, which does not exist")
# device count and version
n = len(re.findall(r'<iq:product id=', load(B + "manifest.xml")))
for name in ("install_doc.py", "README.md", "README.pl.md"):
    if not re.search(rf"\b{n} (urządze|devices|zegark)", docs[name]): problems.append(f"{name}: does not state the {n} devices in manifest.xml")
for name in ("ZMIANY.md", "CHANGELOG.md"):
    if not re.search(rf"\b{n} (zegark|five-button|watches|devices)", load(B + name)): problems.append(f"{name}: does not state the {n} devices in manifest.xml")
ver = load(B + "VERSION").strip()
if f'const APP_VERSION = "{ver}"' not in load(B + "source/Util.mc"): problems.append("Util.mc: APP_VERSION differs from VERSION")
for p in problems: print("DOCS:", p)
print(f"docs check: {len(problems)} problem(s)")
sys.exit(1 if problems else 0)
