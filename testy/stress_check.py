# Layout check of the stress walk (stress.js): the same rules as render_real.py
# (text inside the round screen / ring, no text over text, no text over graphics).
import json, sys, re, collections, math
sys.argv = sys.argv[:1] + [a for a in sys.argv[1:]]
import render_real as R
path = sys.argv[1] if len(sys.argv) > 1 else "/tmp/stress.json"
data = json.load(open(path)); total = 0; screens = 0; by = collections.OrderedDict(); per = {}
def tight(sh, lim=1.5):
    """Texts that almost touch the text or the graphic above / below them (gap under lim px on a 260 px screen)."""
    w = sh["w"]; k = w / 260; c = w / 2; boxes = R.text_boxes(sh); out = []
    items = [(o["text"], bx, str(o["font"])) for o, bx in boxes]
    for o in sh["ops"]:
        if o["op"] == "disc": items.append(("a graphic", (o["x"] - o["r"], o["y"] - o["r"], o["x"] + o["r"], o["y"] + o["r"]), ""))
        elif o["op"] == "rect": items.append(("a graphic", (o["x"], o["y"], o["x"] + o["w"], o["y"] + o["h"]), ""))
        elif o["op"] == "poly":
            xs = [q[0] for q in o["pts"]]; ys = [q[1] for q in o["pts"]]
            if min(math.hypot(x - c, y - c) for x, y in o["pts"]) < 0.4 * w: items.append(("a graphic", (min(xs), min(ys), max(xs), max(ys)), ""))
        elif o["op"] == "line":
            x1, y1, x2, y2 = o["p"]; items.append(("a graphic", (min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2)), ""))
    for i in range(len(boxes)):
        t1, a, f1 = items[i]
        for j in range(len(items)):
            if j == i or (j < len(boxes) and j < i): continue
            t2, b, f2 = items[j]
            if f1.startswith("FIco") and f2.startswith("FIco"): continue
            if min(a[2], b[2]) - max(a[0], b[0]) <= 2: continue
            gap = max(a[1] - b[3], b[1] - a[3])
            if 0 <= gap < lim * k: out.append(f"text \"{t1}\" is only {gap / k:.1f} px from {'text ' + chr(34) + t2 + chr(34) if j < len(boxes) else t2}")
    return out

for key, lst in data.items():
    n = 0
    for sh in lst:
        screens += 1
        for p in R.check(sh) + tight(sh):
            n += 1; sig = re.sub(r"[\d.]+ px", "N px", re.sub(r"by \d+ x \d+", "by N", p))
            by.setdefault((sh["label"], sig), []).append((key, p))
    per[key] = (len(lst), n); total += n
for key, (m, n) in per.items():
    if n or "-v" in sys.argv: print(f"{key:>28}: {m} screens, {n} problems")
for (label, sig), hits in by.items():
    nb = [h[0] for h in hits if "large" not in h[0]]; lg = [h[0] for h in hits if "large" in h[0]]
    print(f"  [{label}] {hits[0][1]}\n        normal {len(nb)}: {', '.join(nb[:8])}{' ...' if len(nb) > 8 else ''} | large {len(lg)}: {', '.join(x.replace(' large', '') for x in lg[:8])}{' ...' if len(lg) > 8 else ''}")
print(f"stress layout check: {len(data)} configurations, {screens} screens, {total} problems")
json.dump({"configs": len(data), "screens": screens, "problems": total, "per": per}, open(R.EMU + "stress_report.json", "w"))
sys.exit(1 if total else 0)
