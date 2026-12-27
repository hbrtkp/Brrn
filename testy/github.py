"""Builds the package for the public GitHub repository: only the files meant to be public,
split into folders of at most MAX files each, because the GitHub website accepts up to
100 files per upload. Each folder holds paths relative to the repository root, so its
contents are dragged onto the "Upload files" page as they are. Run by pack.sh --docs."""
import os, shutil, sys, zipfile, re
B = "/home/claude/Brrn/"; OUT = "/mnt/user-data/outputs/Brrn-github.zip"; TMP = "/tmp/Brrn-github/"; MAX = 90
SKIP_DIRS = ("promo", "testy")                       # working materials, not public
ver = open(B + "VERSION").read().strip()
files = []
for root, dirs, fs in os.walk(B):
    rel = os.path.relpath(root, B); top = rel.split(os.sep)[0]
    if top in SKIP_DIRS: continue
    for f in fs: files.append(os.path.normpath(os.path.join(rel, f)).replace(os.sep, "/"))
files.sort()
# nothing that must stay private
bad = [f for f in files if re.search(r"developer_key|\.(prg|iq|der|pem|fit)$", f, re.I)]
if bad: print("GITHUB: private or build files in the project:", bad); sys.exit(1)
# every relative link and picture in the READMEs must point to a file in the package
for name in ("README.md", "README.pl.md"):
    text = open(B + name, encoding="utf-8").read()
    for target in re.findall(r"\]\(([^)#]+)\)", text) + re.findall(r'src="([^"]+)"', text):
        if not target.startswith("http") and target not in files: print(f"GITHUB: {name} links to a missing file: {target}"); sys.exit(1)
big = [f for f in files if os.path.getsize(B + f) > 25 * 1024 * 1024]
if big: print("GITHUB: files over 25 MB cannot be uploaded in the browser:", big); sys.exit(1)
# batches: main files, then the folders of single watch models, then the screen-size folders
def top(f): return f.split("/")[0] if "/" in f else ""
def group(f):
    t = top(f)
    if t.startswith("resources-round-"): return t
    if t.startswith("resources-") and t != "resources-pol": return "watch"
    return ""
groups = {}
for f in files: groups.setdefault(group(f), []).append(f)
batches = [("pliki-glowne", groups.pop(""))]
watch = groups.pop("watch", [])
for i in range(0, len(watch), MAX): batches.append(("zegarki" if len(watch) <= MAX else f"zegarki-{i // MAX + 1}", watch[i:i + MAX]))
cur = []; names = []
for g in sorted(groups, key=lambda s: int(re.search(r"(\d+)x", s).group(1))):
    if cur and len(cur) + len(groups[g]) > MAX: batches.append(("ekrany-" + "-".join(names), cur)); cur = []; names = []
    cur += groups[g]; names.append(re.search(r"(\d+)x", g).group(1))
if cur: batches.append(("ekrany-" + "-".join(names), cur))
for name, lst in batches:
    if len(lst) > 100: print(f"GITHUB: batch {name} has {len(lst)} files (limit 100)"); sys.exit(1)
shutil.rmtree(TMP, ignore_errors=True)
lines = [f"Brrn {ver} - paczka do wgrania na GitHub", "", "Wgrywaj foldery po kolei. W kazdym: otworz folder, zaznacz wszystko (Ctrl+A),",
         "przeciagnij na strone 'Upload files' repozytorium, poczekaj na liste plikow i kliknij 'Commit changes'.", ""]
for i, (name, lst) in enumerate(batches, 1):
    d = f"{TMP}{i}-{name}/"
    for f in lst:
        os.makedirs(os.path.dirname(d + f), exist_ok=True); shutil.copy2(B + f, d + f)
    lines.append(f"{i}-{name}: {len(lst)} plikow")
lines += ["", f"Razem: {len(files)} plikow.", "Do repozytorium nie trafiaja: promo/, testy/, klucz dewelopera, pliki .prg i .iq."]
open(TMP + "CZYTAJ.txt", "w", encoding="utf-8").write("\n".join(lines) + "\n")
if os.path.exists(OUT): os.remove(OUT)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for root, dirs, fs in os.walk(TMP):
        for f in fs:
            p = os.path.join(root, f); z.write(p, "Brrn-github/" + os.path.relpath(p, TMP))
print("github package:", "; ".join(f"{i}-{n}: {len(l)}" for i, (n, l) in enumerate(batches, 1)), f"= {len(files)} files")
