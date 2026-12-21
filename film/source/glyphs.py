import json, sys, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
D = '/tmp/claude-0/s/539233116462/scratchpad/film/pkgs/geist-1.10.0/package/dist/fonts/geist-sans/'
CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789. '
out = {}
for w, f in [(500, 'Geist-Medium.ttf'), (700, 'Geist-Bold.ttf'), (900, 'Geist-Black.ttf')]:
    font = TTFont(D + f); gs = font.getGlyphSet(); cmap = font.getBestCmap(); hmtx = font['hmtx']
    data = open(D + f, 'rb').read(); face = hb.Face(data); hbf = hb.Font(face)
    G = {}
    for ch in CHARS:
        gn = cmap[ord(ch)]
        pen = SVGPathPen(gs, lambda v: str(round(v))); gs[gn].draw(pen)
        bp = BoundsPen(gs); gs[gn].draw(bp)
        G[ch] = {'d': pen.getCommands(), 'adv': hmtx[gn][0], 'b': [round(v) for v in bp.bounds] if bp.bounds else None}
    K = {}
    for a in CHARS:
        for b in CHARS:
            buf = hb.Buffer(); buf.add_str(a + b); buf.guess_segment_properties()
            hb.shape(hbf, buf, {'kern': True})
            pos = buf.glyph_positions
            k = pos[0].x_advance - G[a]['adv']
            if k: K[a + b] = k
    os2 = font['OS/2']
    out[w] = {'upm': font['head'].unitsPerEm, 'cap': os2.sCapHeight, 'g': G, 'k': K}
    print(w, f, 'upm', font['head'].unitsPerEm, 'cap', os2.sCapHeight, 'kerns', len(K), file=sys.stderr)
json.dump(out, open('/tmp/claude-0/s/539233116462/scratchpad/film/svg/glyphs.json', 'w'), separators=(',', ':'))
