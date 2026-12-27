"""Builds the app's own bitmap fonts (BMFont .fnt + .png) from Outfit (SIL Open Font License)
for every screen size the app supports. Digits of the number fonts get one common
width, so a running timer does not wobble."""
import os, json
from PIL import Image, ImageDraw, ImageFont
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
PRJ = "/home/claude/Brrn/"
TEXT = [chr(c) for c in range(32, 127)] + list("ąćęłńóśźżĄĆĘŁŃÓŚŹŻ°~±…·×–„”“’→‹›")
NUM = list("0123456789:+-./ ")
# id, file stem, TTF, size at 260 px, charset
MONO_TEXT = [c for c in TEXT if c not in "→‹›"]        # the arrow is only used in table rows (Outfit)
ROLES = [("FXt", "kx-xt", "DMMono-Regular.ttf", 12, MONO_TEXT), ("FRow", "kx-row", "Outfit-Regular.ttf", 13, TEXT), ("FTiny", "kx-tiny", "Outfit-Regular.ttf", 19, TEXT), ("FSmall", "kx-small", "Outfit-Bold.ttf", 21, TEXT),
         ("FMed", "kx-med", "Outfit-Regular.ttf", 26, TEXT), ("FNumS", "kx-num-s", "Outfit-Bold.ttf", 32, NUM), ("FNumM", "kx-num-m", "Outfit-Bold.ttf", 46, NUM), ("FNumL", "kx-num-l", "Outfit-Bold.ttf", 62, NUM)]
# The same text fonts one step larger, for the setting "large text". The number fonts have no
# larger twin: the timer already fills the width the progress ring leaves.
BIG = {"FXt": 15, "FRow": 16, "FTiny": 22, "FSmall": 25, "FMed": 30}
ROLES += [(fid + "B", stem + "-b", ttf, BIG[fid], chars) for fid, stem, ttf, base, chars in ROLES if fid in BIG]
SIZES = {260: "resources", 466: "resources-round-466x466", 280: "resources-round-280x280", 218: "resources-round-218x218", 240: "resources-round-240x240", 360: "resources-round-360x360", 390: "resources-round-390x390", 416: "resources-round-416x416", 454: "resources-round-454x454"}

from fontTools.ttLib import TTFont as _TT
_cmaps = {}
def covered(ttf, chars):
    if ttf not in _cmaps: _cmaps[ttf] = _TT(FD + ttf).getBestCmap()
    missing = [c for c in chars if ord(c) not in _cmaps[ttf]]
    assert not missing, f"{ttf} has no glyph for {missing}"

def build(ttf, px, chars, path_stem, tabular):
    covered(ttf, chars)
    font = ImageFont.truetype(FD + ttf, px); asc, desc = font.getmetrics(); line = asc + desc
    digw = max(round(font.getlength(d)) for d in "0123456789") if tabular else None
    glyphs = []
    for ch in chars:
        l, t, r, b = font.getbbox(ch); adv = round(font.getlength(ch)); w = max(r - l, 0); h = max(b - t, 0); xo = l
        if tabular and ch.isdigit(): xo = l + (digw - adv) // 2; adv = digw
        glyphs.append([ch, w, h, xo, t, adv, l, t])
    # Tight shelf packing: glyphs sorted by height, the page is exactly as large as
    # it needs to be (no power-of-two padding). Custom fonts live in the app's
    # memory on the watch, so every unused pixel of the page is wasted heap.
    order = sorted(range(len(glyphs)), key=lambda i: -glyphs[i][2])
    best = None
    for width in range(48, 1025, 4):
        x = y = 1; rowh = 0; pos = {}
        fits = True
        for i in order:
            g = glyphs[i]
            if g[1] + 2 > width: fits = False; break
            if x + g[1] + 1 > width: x = 1; y += rowh + 1; rowh = 0
            pos[i] = (x, y); x += g[1] + 1; rowh = max(rowh, g[2])
        if not fits: continue
        height = y + rowh + 1
        if best is None or width * height < best[0]: best = (width * height, width, height, pos)
    _, sideW, sideH, posd = best
    pos = [posd[i] for i in range(len(glyphs))]
    img = Image.new("RGB", (sideW, sideH), (0, 0, 0)); d = ImageDraw.Draw(img)
    lines = [f'info face="{"DM Mono" if "DMMono" in ttf else "Outfit"}" size=-{px} bold={1 if "Bold" in ttf else 0} italic=0 charset="" unicode=1 stretchH=100 smooth=1 aa=1 padding=0,0,0,0 spacing=1,1 outline=0',
             f'common lineHeight={line} base={asc} scaleW={sideW} scaleH={sideH} pages=1 packed=0 alphaChnl=0 redChnl=0 greenChnl=0 blueChnl=0',
             f'page id=0 file="{os.path.basename(path_stem)}.png"', f'chars count={len(glyphs)}']
    for g, (x, y) in zip(glyphs, pos):
        ch, w, h, xo, yo, adv, l, t = g
        if w and h: d.text((x - l, y - t), ch, font=font, fill=(255, 255, 255))
        lines.append(f'char id={ord(ch):<5} x={x:<5} y={y:<5} width={w:<5} height={h:<5} xoffset={xo:<5} yoffset={yo:<5} xadvance={adv:<5} page=0  chnl=15')
    open(path_stem + ".fnt", "w", encoding="ascii").write("\r\n".join(lines) + "\r\n"); img.save(path_stem + ".png", optimize=True)
    return os.path.getsize(path_stem + ".png")

# ---- phase icons as a tiny font: "m" = snowflake (cold plunge), "s" = heat waves (sauna) ----
import math
ICONS = [("FIcoL", "kx-ico-l", 8.0), ("FIcoM", "kx-ico-m", 10.0), ("FIcoS", "kx-ico-s", 14.0), ("FIcoXS", "kx-ico-xs", 19.0)]   # glyph size = screen width / divisor
def icon_snow(n, K=8):
    im = Image.new("L", (n * K, n * K), 0); d = ImageDraw.Draw(im); c = n / 2; r = n * 0.44; w = max(n * 0.075, 1.25)
    def L(p, q): d.line([p[0] * K, p[1] * K, q[0] * K, q[1] * K], fill=255, width=max(1, round(w * K)))
    def cap(p): rr = w * K / 2; d.ellipse([p[0] * K - rr, p[1] * K - rr, p[0] * K + rr, p[1] * K + rr], fill=255)
    for k in range(6):
        a = math.radians(k * 60 - 90); e = (c + r * math.cos(a), c + r * math.sin(a)); L((c, c), e); cap(e)
        b = (c + r * 0.58 * math.cos(a), c + r * 0.58 * math.sin(a))
        for da in (-42, 42):
            a2 = a + math.radians(da); q = (b[0] + r * 0.3 * math.cos(a2), b[1] + r * 0.3 * math.sin(a2)); L(b, q); cap(q)
    return im.resize((n, n), Image.LANCZOS)
def icon_heat(n, K=8):
    im = Image.new("L", (n * K, n * K), 0); d = ImageDraw.Draw(im); c = n / 2; w = max(n * 0.09, 1.4)
    for dx in (-0.25, 0, 0.25):
        pts = [(c + n * dx + n * 0.075 * math.sin(t / 40 * math.pi * 2), n * 0.9 + (n * 0.1 - n * 0.9) * t / 40) for t in range(41)]
        d.line([(x * K, y * K) for x, y in pts], fill=255, width=max(1, round(w * K)), joint="curve")
        for p in (pts[0], pts[-1]): rr = w * K / 2; d.ellipse([p[0] * K - rr, p[1] * K - rr, p[0] * K + rr, p[1] * K + rr], fill=255)
    return im.resize((n, n), Image.LANCZOS)
def build_icons(n, path_stem):
    sideW = 2 * n + 3; sideH = n + 2
    img = Image.new("RGB", (sideW, sideH), (0, 0, 0)); lines = [f'info face="BrrnIcons" size=-{n} bold=0 italic=0 charset="" unicode=1 stretchH=100 smooth=1 aa=1 padding=0,0,0,0 spacing=1,1 outline=0',
        f'common lineHeight={n} base={n} scaleW={sideW} scaleH={sideH} pages=1 packed=0 alphaChnl=0 redChnl=0 greenChnl=0 blueChnl=0', f'page id=0 file="{os.path.basename(path_stem)}.png"', 'chars count=2']
    for i, (ch, fn) in enumerate((("m", icon_snow), ("s", icon_heat))):
        g = fn(n); x = 1 + i * (n + 1); img.paste(Image.merge("RGB", (g, g, g)), (x, 1))
        lines.append(f'char id={ord(ch):<5} x={x:<5} y={1:<5} width={n:<5} height={n:<5} xoffset={0:<5} yoffset={0:<5} xadvance={n:<5} page=0  chnl=15')
    open(path_stem + ".fnt", "w", encoding="ascii").write("\r\n".join(lines) + "\r\n"); img.save(path_stem + ".png", optimize=True)
    return os.path.getsize(path_stem + ".png")

total = 0
for width, folder in SIZES.items():
    fdir = PRJ + folder + "/fonts/"; os.makedirs(fdir, exist_ok=True)
    xml = ['<resources>', '    <!-- Outfit (SIL Open Font License) rendered for a %d px screen. Generated by testy/make_fonts.py -->' % width, '    <fonts>']
    for fid, stem, ttf, base, chars in ROLES:
        total += build(ttf, max(8, round(base * width / 260)), chars, fdir + stem, chars is NUM)
        xml.append(f'        <font id="{fid}" filename="{stem}.fnt" antialias="true" />')
    for fid, stem, div in ICONS:
        total += build_icons(max(8, round(width / div)), fdir + stem)
        xml.append(f'        <font id="{fid}" filename="{stem}.fnt" antialias="true" />')
    xml += ['    </fonts>', '</resources>', '']
    open(fdir + "fonts.xml", "w").write("\n".join(xml))
print("fonts for", len(SIZES), "screen sizes,", total // 1024, "kB of PNG in total")
