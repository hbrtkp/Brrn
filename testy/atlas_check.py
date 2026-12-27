"""Every glyph of every font must lie inside its page, contain pixels and not overlap
another glyph - this is how the Garmin resource compiler reads the .fnt/.png pairs."""
import re, glob, sys
from PIL import Image
bad = 0; n = 0
for fnt in glob.glob("/home/claude/Brrn/resources*/fonts/*.fnt"):
    s = open(fnt, encoding="ascii", errors="ignore").read()
    sw = int(re.search(r"scaleW=(\d+)", s).group(1)); sh = int(re.search(r"scaleH=(\d+)", s).group(1))
    img = Image.open(fnt[:-4] + ".png").convert("L")
    if img.size != (sw, sh): print("ATLAS size mismatch", fnt); bad += 1
    boxes = []
    for m in re.finditer(r"char id=\s*(\d+)\s+x=\s*(\d+)\s+y=\s*(\d+)\s+width=\s*(\d+)\s+height=\s*(\d+)", s):
        cid, x, y, w, h = map(int, m.groups()); n += 1
        if x + w > sw or y + h > sh: print("ATLAS out of page", fnt, chr(cid)); bad += 1; continue
        if w and h:
            if img.crop((x, y, x + w, y + h)).getbbox() is None: print("ATLAS empty glyph", fnt, repr(chr(cid))); bad += 1
            if any(x < bx + bw and bx < x + w and y < by + bh and by < y + h for bx, by, bw, bh in boxes): print("ATLAS overlap", fnt, chr(cid)); bad += 1
            boxes.append((x, y, w, h))
print(f"atlas check: {n} glyphs, {bad} problem(s)")
sys.exit(1 if bad else 0)
