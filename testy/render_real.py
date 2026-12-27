"""Draws the screens from the draw commands issued by the REAL app code
(captured by showcase.js) and measures layout problems on every screen size."""
import json, math, sys
from PIL import Image, ImageDraw, ImageFont

FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
OUT = "/mnt/user-data/outputs/"
EMU = "/home/claude/emu/"
shots = json.load(open(EMU + "shots.json"))
S = 3
_fc = {}
def font(fid, h, scale=S):
    k = (fid >= 5, h, scale)
    if k not in _fc:
        _fc[k] = ImageFont.truetype(FD + ("Outfit-Bold.ttf" if fid >= 5 else "Outfit-Regular.ttf"), max(6, round(h * 0.82 * scale)))
    return _fc[k]
_bf = {}
_atl = {}
def bfont(px, bold, scale, face="Outfit"):
    k = (px, bold, scale, face)
    if k not in _bf: _bf[k] = ImageFont.truetype(FD + ("DMMono-Regular.ttf" if face == "DM Mono" else "Outfit-Bold.ttf" if bold else "Outfit-Regular.ttf"), px * scale)
    return _bf[k]
def fr_origin(o):
    """Top-left of the text line for an op drawn with one of the app's bitmap fonts."""
    h = o["just"] & 3; x0 = o["x"] - (o["w"] if h == 0 else o["w"] / 2 if h == 1 else 0)
    y0 = o["y"] - (o["fr"]["line"] / 2 if o["just"] & 4 else 0)
    return x0, y0
def draw_fr(d, o, scale):
    """Draws glyph by glyph at the positions taken from the .fnt metrics (same as the watch)."""
    x0, y0 = fr_origin(o)
    if "atlas" in o["fr"]:
        # icon font: take the glyph straight from the font image the watch will use
        at = _atl.setdefault(o["fr"]["atlas"], Image.open(o["fr"]["atlas"]).convert("L"))
        for ch, cur, xo, yo, w, h, ax, ay in o["fr"]["glyphs"]:
            g = at.crop((ax, ay, ax + w, ay + h)).resize((w * scale, h * scale), Image.BICUBIC)
            d._image.paste(Image.new("RGB", g.size, rgb(o["color"])), (round((x0 + cur + xo) * scale), round((y0 + yo) * scale)), g)
        return
    f = bfont(o["fr"]["px"], o["fr"]["bold"], scale, o["fr"].get("face", "Outfit"))
    for ch, cur, xo, yo, w, h, *_ in o["fr"]["glyphs"]:
        if w and h:
            l = f.getbbox(ch)[0] / scale
            d.text(((x0 + cur + xo - l) * scale, y0 * scale), ch, font=f, fill=rgb(o["color"]), anchor="la")
def rgb(c): return ((c >> 16) & 255, (c >> 8) & 255, c & 255)
def anchor(just):
    return ("r", "m", "l")[just & 3] + ("m" if just & 4 else "a")

def draw_ops(shot):
    w = shot["w"]; im = Image.new("RGB", (w * S, w * S), (0, 0, 0)); d = ImageDraw.Draw(im)
    for o in shot["ops"]:
        t = o["op"]
        if t == "clear": d.rectangle([0, 0, w * S, w * S], fill=(0, 0, 0))
        elif t == "text":
            if "fr" in o: draw_fr(d, o, S)
            else: d.text((o["x"] * S, o["y"] * S), o["text"], font=font(o["font"], o["h"]), fill=rgb(o["color"]), anchor=anchor(o["just"]))
        elif t == "line": d.line([v * S for v in o["p"]], fill=rgb(o["color"]), width=max(1, round(o["pen"] * S)))
        elif t == "circle":
            ro = (o["r"] + o["pen"] / 2) * S; d.ellipse([o["x"] * S - ro, o["y"] * S - ro, o["x"] * S + ro, o["y"] * S + ro], outline=rgb(o["color"]), width=max(1, round(o["pen"] * S)))
        elif t == "disc":
            r = o["r"] * S; d.ellipse([o["x"] * S - r, o["y"] * S - r, o["x"] * S + r, o["y"] * S + r], fill=rgb(o["color"]))
        elif t == "arc":
            ro = (o["r"] + o["pen"] / 2) * S; box = [o["x"] * S - ro, o["y"] * S - ro, o["x"] * S + ro, o["y"] * S + ro]
            # Garmin: degrees counter-clockwise from 3 o'clock.  PIL: clockwise from 3 o'clock.
            a, b = ((360 - o["s"]) % 360, (360 - o["e"]) % 360) if o["dir"] == 1 else ((360 - o["e"]) % 360, (360 - o["s"]) % 360)
            if b <= a: b += 360
            d.arc(box, a, b, fill=rgb(o["color"]), width=max(1, round(o["pen"] * S)))
        elif t == "poly": d.polygon([(x * S, y * S) for x, y in o["pts"]], fill=rgb(o["color"]))
        elif t == "rect":
            box = [o["x"] * S, o["y"] * S, (o["x"] + o["w"]) * S, (o["y"] + o["h"]) * S]
            if o["r"] > 0 and o["w"] > 1 and o["h"] > 1: d.rounded_rectangle(box, radius=min(o["r"] * S, (box[2] - box[0]) / 2, (box[3] - box[1]) / 2), fill=rgb(o["color"]))
            else: d.rectangle(box, fill=rgb(o["color"]))
    return im

def draw_menu(shot, fonts):
    """Approximation of the system Menu2 (drawn by the watch, not by the app)."""
    w = shot["w"]; im = Image.new("RGB", (w * S, w * S), (0, 0, 0)); d = ImageDraw.Draw(im); k = w / 260
    d.text((w * S / 2, 0.13 * w * S), shot["title"] or "", font=font(0, fonts[0]), fill=(170, 170, 170), anchor="mm")
    items = shot["items"]; f = shot["focus"]; rows = [(-1, 0.33), (0, 0.5), (1, 0.67), (2, 0.82)]
    d.line([0.1 * w * S, 0.24 * w * S, 0.9 * w * S, 0.24 * w * S], fill=(60, 60, 60), width=S)
    for off, y in rows:
        i = f + off
        if i < 0 or i >= len(items): continue
        it = items[i]; cur = off == 0
        if cur: d.rounded_rectangle([0.08 * w * S, (y - 0.085) * w * S, 0.92 * w * S, (y + 0.085) * w * S], radius=0.085 * w * S, fill=(40, 42, 46))
        yy = y * w * S - (8 * k * S if it["sub"] else 0)
        d.text((w * S / 2, yy), it["label"], font=font(0, fonts[2 if cur else 1]), fill=(255, 255, 255) if cur else (150, 150, 150), anchor="mm")
        if it["sub"]: d.text((w * S / 2, yy + 20 * k * S), it["sub"], font=font(0, fonts[0]), fill=(170, 170, 170) if cur else (110, 110, 110), anchor="mm")
    return im

def watch(screen, w, bg=(248, 248, 246)):
    """Puts a rendered screen into a simple watch body."""
    big = screen.size[0]; pad = round(big * 0.27); W_ = big + 2 * pad
    body = Image.new("RGB", (W_, W_), bg); d = ImageDraw.Draw(body); c = W_ // 2; rb = big // 2 + round(big * 0.13)
    d.rounded_rectangle([c - big * 0.27, 0.015 * W_, c + big * 0.27, W_ * 0.985], radius=big * 0.1, fill=(40, 42, 46))
    for ang, ln in ((150, 1), (180, 1), (210, 1), (30, 1.4), (330, 1)):
        a = math.radians(ang); d.line([c + math.cos(a) * (rb - 4), c - math.sin(a) * (rb - 4), c + math.cos(a) * (rb + big * 0.04 * ln), c - math.sin(a) * (rb + big * 0.04 * ln)], fill=(70, 74, 80), width=round(big * 0.054))
    d.ellipse([c - rb, c - rb, c + rb, c + rb], fill=(22, 24, 27)); r2 = rb - big * 0.023; d.ellipse([c - r2, c - r2, c + r2, c + r2], fill=(52, 56, 62)); r3 = rb - big * 0.054; d.ellipse([c - r3, c - r3, c + r3, c + r3], fill=(22, 24, 27))
    m = Image.new("L", (big, big), 0); ImageDraw.Draw(m).ellipse([0, 0, big - 1, big - 1], fill=255); body.paste(screen, (pad, pad), m)
    return body

FONTS = {466: {0: 35, 1: 43, 2: 49}, 280: {0: 22, 1: 28, 2: 31}, 218: {0: 18, 1: 22, 2: 25}, 240: {0: 19, 1: 24, 2: 27}, 260: {0: 20, 1: 26, 2: 29}, 360: {0: 27, 1: 33, 2: 38}, 390: {0: 30, 1: 36, 2: 41}, 416: {0: 32, 1: 38, 2: 44}, 454: {0: 34, 1: 42, 2: 48}}

# ------------------------------------------------------------------ checks
def text_boxes(shot):
    d = ImageDraw.Draw(Image.new("RGB", (4, 4))); out = []
    for o in shot["ops"]:
        if o["op"] != "text" or not o["text"].strip(): continue
        if "fr" in o:
            x0, y0 = fr_origin(o); g = [q for q in o["fr"]["glyphs"] if q[4] and q[5]]
            if g: out.append((o, (min(x0 + q[1] + q[2] for q in g), min(y0 + q[3] for q in g), max(x0 + q[1] + q[2] + q[4] for q in g), max(y0 + q[3] + q[5] for q in g))))
            continue
        l, t, r, b = d.textbbox((o["x"] * 4, o["y"] * 4), o["text"], font=font(o["font"], o["h"], 4), anchor=anchor(o["just"]))
        out.append((o, (l / 4, t / 4, r / 4, b / 4)))
    return out

def check(shot):
    """Returns a list of layout problems for one rendered screen."""
    if shot.get("menu"): return []
    w = shot["w"]; c = w / 2; probs = []
    limit = w / 2 - 1; ring = False
    for o in shot["ops"]:
        if o["op"] in ("circle", "arc") and o["r"] > 0.4 * w and abs(o["x"] - c) < 2 and abs(o["y"] - c) < 2:
            limit = min(limit, o["r"] - o["pen"] / 2 - 1); ring = True
    boxes = text_boxes(shot)
    for o, (l, t, r, b) in boxes:
        far = max(math.hypot(x - c, y - c) for x in (l, r) for y in (t, b))
        if far > limit: probs.append(f"text \"{o['text']}\" reaches {far - limit:.1f} px beyond the {'ring' if ring else 'screen edge'}")
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            (o1, a), (o2, b2) = boxes[i], boxes[j]
            ox = min(a[2], b2[2]) - max(a[0], b2[0]); oy = min(a[3], b2[3]) - max(a[1], b2[1])
            if str(o1["font"]).startswith("FIco") and str(o2["font"]).startswith("FIco"): continue   # the double symbol of a session (drop over flame) overlaps on purpose
            if ox > 1 and oy > 1: probs.append(f"texts \"{o1['text']}\" and \"{o2['text']}\" overlap by {ox:.0f} x {oy:.0f} px")
    # graphics (heart, drop, strip, thermometer, dots) must not sit under text
    shapes = []
    for o in shot["ops"]:
        if o["op"] == "disc": shapes.append((o["x"] - o["r"], o["y"] - o["r"], o["x"] + o["r"], o["y"] + o["r"]))
        elif o["op"] == "rect": shapes.append((o["x"], o["y"], o["x"] + o["w"], o["y"] + o["h"]))
        elif o["op"] == "poly":
            xs = [p[0] for p in o["pts"]]; ys = [p[1] for p in o["pts"]]
            if min(math.hypot(x - c, y - c) for x, y in o["pts"]) < 0.4 * w: shapes.append((min(xs), min(ys), max(xs), max(ys)))
        elif o["op"] == "line":
            x1, y1, x2, y2 = o["p"]; shapes.append((min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2)))
    for o, a in boxes:
        for s in shapes:
            ox = min(a[2], s[2]) - max(a[0], s[0]); oy = min(a[3], s[3]) - max(a[1], s[1])
            if s[0] <= a[0] and s[1] <= a[1] and s[2] >= a[2] and s[3] >= a[3]: continue   # a background band behind the text (menu highlight)
            if ox > 1 and oy > 1: probs.append(f"text \"{o['text']}\" overlaps a graphic by {ox:.0f} x {oy:.0f} px"); break
    for s in shapes:
        far = max(math.hypot(x - c, y - c) for x in (s[0], s[2]) for y in (s[1], s[3]))
        if far > limit + 0.5: probs.append(f"a graphic reaches {far - limit:.1f} px beyond the {'ring' if ring else 'screen edge'}")
    return probs

def consistency(set260):
    """Cross-screen rules: same hint line, same title line, one palette, hint font."""
    notes = []; w = 260; hints = {}; titles = {}; colors = set(); fonts_used = {}
    HINT = ("START", "BACK", "UP /", "UP/", "zapisywanie", "saving")
    for sh in set260:
        if sh.get("menu"): continue
        tx = [o for o in sh["ops"] if o["op"] == "text"]
        for o in sh["ops"]:
            if "color" in o: colors.add(o["color"])
        for o in tx:
            fonts_used.setdefault(o["font"], set()).add(sh["view"])
            if o["text"].startswith(HINT) and "ponownie: koniec" not in o["text"] and "again: finish" not in o["text"]:
                hints.setdefault(round(o["y"] / w, 3), []).append((sh["label"], o["text"]))
                if o["font"] not in (0, "FXt", "FRow"): notes.append(f"hint \"{o['text']}\" on \"{sh['label']}\" is not in the small font")
        top = min(tx, key=lambda o: o["y"])
        if top["font"] in (0, "FXt") and sh["view"] != "SessionView" or (sh["view"] == "SessionView" and top["text"].isupper() and ":" not in top["text"]):
            titles.setdefault(round(top["y"] / w, 3), []).append(sh["label"])
    return hints, titles, sorted(colors), {k: sorted(v) for k, v in fonts_used.items()}, notes

if __name__ == "__main__":
    report = {"sizes": {}, "problems": 0}
    for key, lst in shots.items():
        n = 0; items = []
        for sh in lst:
            p = check(sh)
            if p: n += len(p); items.append({"screen": sh["label"], "problems": p})
        report["sizes"][key] = {"screens": len(lst), "problems": n, "items": items}; report["problems"] += n
        print(f"{key:>4}: {len(lst)} screens, {n} layout problems")
        for it in items:
            for p in it["problems"]: print(f"       [{it['screen']}] {p}")
    hints, titles, colors, fonts_used, notes = consistency(shots["260"])
    print("hint line positions (fraction of height):", {k: len(v) for k, v in sorted(hints.items())})
    print("title line positions:", {k: v for k, v in sorted(titles.items())})
    print("palette:", ["#%06X" % c for c in colors])
    for nt in notes: print("NOTE:", nt)
    report["hints"] = {str(k): v for k, v in hints.items()}; report["titles"] = {str(k): v for k, v in titles.items()}; report["palette"] = ["#%06X" % c for c in colors]; report["notes"] = notes
    json.dump(report, open(EMU + "layout_report.json", "w"), ensure_ascii=False, indent=1)

    # ---- sheets of all screens (260 px): Polish and English ----
    import os
    def sheet(lst, title, sub, path):
        cell = 250; cols = 7; rows = (len(lst) + cols - 1) // cols
        im = Image.new("RGB", (cols * cell + 60, rows * (cell + 44) + 110), (248, 248, 246)); d = ImageDraw.Draw(im)
        d.text((30, 22), title, font=ImageFont.truetype(FD + "Outfit-Bold.ttf", 28), fill=(30, 32, 36))
        d.text((30, 60), sub, font=ImageFont.truetype(FD + "DMMono-Regular.ttf", 13), fill=(120, 124, 130))
        lf = ImageFont.truetype(FD + "DMMono-Regular.ttf", 12); nf = ImageFont.truetype(FD + "Outfit-Bold.ttf", 14)
        for i, sh in enumerate(lst):
            scr = draw_menu(sh, FONTS[260]) if sh.get("menu") else draw_ops(sh)
            img = watch(scr, 260).resize((cell - 16, cell - 16), Image.LANCZOS); x = 30 + (i % cols) * cell; y = 92 + (i // cols) * (cell + 44)
            im.paste(img, (x + 8, y)); d.text((x + cell // 2, y + cell - 8), str(i + 1), font=nf, fill=(60, 64, 70), anchor="mm"); d.text((x + cell // 2, y + cell + 10), sh["label"], font=lf, fill=(100, 104, 110), anchor="mm")
        im.save(path)
    sheet(shots["260"], "Brrn · wszystkie ekrany, wyrenderowane z kodu aplikacji", "Forerunner 955 (260 px) · układ i krój pisma takie, jakich używa aplikacja na zegarku", OUT + "brrn_wszystkie_ekrany.png")
    sheet(shots["eng"], "Brrn · all screens, rendered from the app code", "Forerunner 955 (260 px) · layout and typeface as the app uses them on the watch", OUT + "brrn_all_screens_en.png")
    # single screens for the manuals
    for lang, key in (("pl", "260"), ("en", "eng")):
        os.makedirs(EMU + f"shots_png/{lang}", exist_ok=True)
        for sh in shots[key]:
            scr = draw_menu(sh, FONTS[260]) if sh.get("menu") else draw_ops(sh)
            watch(scr, 260).resize((600, 600), Image.LANCZOS).save(EMU + f"shots_png/{lang}/{sh['key']}.png")
    lf = ImageFont.truetype(FD + "DMMono-Regular.ttf", 12)

    # ---- the same screen on the smallest and the largest display ----
    pick = ["W wodzie", "Sesja: runda", "Strona 3: sesja", "Podsumowanie: już zapisane"]
    cmp_ = Image.new("RGB", (len(pick) * 300 + 60, 3 * 330 + 80), (248, 248, 246)); d = ImageDraw.Draw(cmp_)
    d.text((30, 20), "Ten sam kod na trzech rozmiarach ekranu", font=ImageFont.truetype(FD + "Outfit-Bold.ttf", 26), fill=(30, 32, 36))
    for r, key in enumerate(("218", "260", "454")):
        for cidx, lab in enumerate(pick):
            sh = next(s for s in shots[key] if s["label"] == lab); img = watch(draw_ops(sh), sh["w"]).resize((270, 270), Image.LANCZOS)
            cmp_.paste(img, (30 + cidx * 300 + 15, 70 + r * 330)); d.text((30 + cidx * 300 + 150, 70 + r * 330 + 285), f"{lab} · {key} px", font=lf, fill=(100, 104, 110), anchor="mm")
    cmp_.save(OUT + "brrn_rozmiary_ekranu.png")
    sys.exit(1 if report["problems"] else 0)
