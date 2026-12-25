# Takes the outlines of letters out of the site's own fonts, because pictures inside <img> cannot load fonts.
# Only needed when a letter is missing. Run in the project folder: python3 scripts/art/letters.py
import json
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

FONTS = {
    "sign": ("public/fonts/oswald-latin-700-normal.woff2", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,:;!?'\"-+=/%&#()<>*"),
    "code": ("public/fonts/jetbrains-mono-latin-500-normal.woff2", "".join(chr(c) for c in range(32, 127))),
}
UNITS = 200  # units for one em: enough for letters up to half a sticker


def outline(glyphs, name, k):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    rings, here, body = [], (0, 0), ""
    at = lambda p: (round(p[0] * k), round(-p[1] * k))

    def rel(cmd, points):
        nonlocal here, body
        nums = "".join(f"{v:+d}".replace("+", " ") for p in points for v in (p[0] - here[0], p[1] - here[1]))
        body += cmd + nums.strip()
        here = points[-1]

    for op, args in pen.value:
        if op == "moveTo":
            here, body = at(args[0]), ""
            start = here
        elif op == "lineTo":
            if at(args[0]) != here:
                rel("l", [at(args[0])])
        elif op == "qCurveTo":
            for ctrl, end in decomposeQuadraticSegment(args):
                rel("q", [at(ctrl), at(end)])
        elif op == "curveTo":
            rel("c", [at(p) for p in args])
        elif op == "closePath":
            rings.append([*start, body + "z"])
    return rings


out = {}
for key, (path, chars) in FONTS.items():
    font = TTFont(path)
    glyphs, cmap, k = font.getGlyphSet(), font.getBestCmap(), UNITS / font["head"].unitsPerEm
    out[key] = {c: [round(glyphs[cmap[ord(c)]].width * k), outline(glyphs, cmap[ord(c)], k)] for c in chars}
    out[key]["height"] = round(font["OS/2"].sCapHeight * k)
with open("scripts/art/letters.json", "w") as f:
    f.write("{\n" + ",\n".join(f'"{font}": {{\n' + ",\n".join(f"{json.dumps(c)}: {json.dumps(v, separators=(',', ':'))}" for c, v in table.items()) + "\n}" for font, table in out.items()) + "\n}\n")
