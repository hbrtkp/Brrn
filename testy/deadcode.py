"""Dead-code and unused-resource scan of the Brrn project (regex based)."""
import re, os, glob, sys
SRC = "/home/claude/Brrn/source"; RES = "/home/claude/Brrn"
files = {os.path.basename(f): open(f, encoding="utf8").read() for f in sorted(glob.glob(SRC + "/*.mc"))}
def strip(s):
    s = re.sub(r"//[^\n]*", "", s)
    return re.sub(r'"(?:\\.|[^"\\])*"', '""', s)
code = {f: strip(s) for f, s in files.items()}
allcode = "\n".join(code.values())
bad = 0
def report(msg):
    global bad; bad += 1; print(msg)
SYSTEM = set("initialize onStart onStop onSettingsChanged getInitialView onShow onHide onUpdate onLayout onKey onKeyPressed onKeyReleased onTap onSwipe onHold onRelease onDrag onFlick getApp onComplete onError".split())
# 1. functions
for f, s in code.items():
    for m in re.finditer(r"\bfunction\s+(\w+)\s*\(", s):
        n = m.group(1)
        if n in SYSTEM: continue
        uses = len(re.findall(r"(?<!function )\b%s\b" % re.escape(n), allcode)) 
        if uses == 0: report(f"{f}: function {n} is never used")
# 2. constants and module/global/class variables
for f, s in code.items():
    for m in re.finditer(r"^\s*(const|var)\s+(\w+)", s, re.M):
        kind, n = m.groups()
        line = s[:m.start()].count("\n") + 1
        # only top-level / class-level: indentation of at most 4 spaces
        indent = len(re.match(r"\s*", s[m.start():].split("\n")[0] if not s[m.start()] == "\n" else s[m.start()+1:].split("\n")[0]).group(0))
        raw = s[m.start():].lstrip("\n")
        indent = len(raw) - len(raw.lstrip(" "))
        if indent > 4: continue
        uses = len(re.findall(r"\b%s\b" % re.escape(n), allcode))
        if uses <= 1: report(f"{f}:{line}: {kind} {n} is never used")
        elif kind == "var":
            # written but never read?
            reads = 0
            for mm in re.finditer(r"\b%s\b" % re.escape(n), allcode):
                after = allcode[mm.end():mm.end() + 4]
                before = allcode[max(0, mm.start() - 5):mm.start()]
                if re.match(r"\s*=(?!=)", after) and not re.match(r"\s*==", after): continue   # plain assignment
                if before.endswith("var "): continue
                reads += 1
            if reads == 0: report(f"{f}:{line}: var {n} is written but never read")
# 3. imports
for f, s in code.items():
    for m in re.finditer(r"^using\s+([\w.]+)(?:\s+as\s+(\w+))?;", s, re.M):
        alias = m.group(2) or m.group(1).split(".")[-1]
        if len(re.findall(r"\b%s\b" % alias, s)) <= 1: report(f"{f}: import {m.group(1)} ({alias}) is never used")
# 4. string ids
def ids(path, tag="string"):
    return re.findall(r'<%s\s+id="(\w+)"' % tag, open(path, encoding="utf8").read())
base = ids(RES + "/resources/strings/strings.xml"); pol = ids(RES + "/resources-pol/strings/strings.xml")
xmls = "\n".join(open(p, encoding="utf8").read() for p in glob.glob(RES + "/resources*/**/*.xml", recursive=True)) + open(RES + "/manifest.xml", encoding="utf8").read()
for i in base:
    if not re.search(r"Rez\.Strings\.%s\b" % i, allcode) and not re.search(r"@Strings\.%s\b" % i, xmls): report(f"string {i} is never used")
for i in set(base) ^ set(pol): report(f"string {i} is not in both languages")
for lst, name in ((base, "eng"), (pol, "pol")):
    for i in set(lst):
        if lst.count(i) > 1: report(f"string {i} defined twice ({name})")
for m in set(re.findall(r"Rez\.Strings\.(\w+)", allcode)):
    if m not in base: report(f"code uses missing string {m}")
# 5. other Rez ids
for kind, tag in (("Fonts", "font"), ("Drawables", "bitmap"), ("JsonData", "jsonData")):
    defined = set(re.findall(r'<%s\s+id="(\w+)"' % tag, xmls))
    used = set(re.findall(r"Rez\.%s\.(\w+)" % kind, allcode)) | set(re.findall(r"@%s\.(\w+)" % kind, xmls))
    for i in defined - used: report(f"{kind}.{i} is defined but never used")
    for i in used - defined: report(f"{kind}.{i} is used but not defined")
# 6. properties
props = set(re.findall(r'<property\s+id="(\w+)"', xmls)); sets = set(re.findall(r'propertyKey="@Properties\.(\w+)"', xmls))
keys = set(re.findall(r'Cfg\.get\("(\w+)"', "\n".join(files.values()))) | set(re.findall(r'^\s*\["(\w+)", Rez\.Strings', "\n".join(files.values()), re.M))
for i in props - keys: report(f"property {i} is defined but the code never reads it")
for i in keys - props: report(f"code reads property {i} that is not defined")
for i in props ^ sets: report(f"property {i}: properties and phone settings differ")
# 7. FIT fields
fit = dict(re.findall(r'<fitField\s+id="(\d+)"[^>]*dataLabel="@Strings\.(\w+)"', xmls))
consts = dict((v, k) for k, v in re.findall(r"const (FIELD_\w+) = (\d+);", allcode))
for i in set(fit) ^ set(consts): report(f"FIT field {i}: resource and code differ ({fit.get(i)} / {consts.get(i)})")
# 8. files nobody refers to
for d in glob.glob(RES + "/resources*/fonts"):
    x = open(d + "/fonts.xml", encoding="utf8").read(); fnts = set(re.findall(r'filename="([^"]+)"', x))
    for fn in os.listdir(d):
        if fn.endswith(".fnt") and fn not in fnts: report(f"{d}/{fn}: font file not listed in fonts.xml")
        if fn.endswith(".png"):
            if not any(re.search(r'file="?%s"?' % re.escape(fn), open(os.path.join(d, g), encoding="latin1").read()) for g in os.listdir(d) if g.endswith(".fnt")): report(f"{d}/{fn}: image not used by any font")
    for fn in fnts:
        if not os.path.exists(d + "/" + fn): report(f"{d}: fonts.xml lists a missing file {fn}")
print("dead-code scan:", bad, "finding(s)")
sys.exit(1 if bad else 0)
