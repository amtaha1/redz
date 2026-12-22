"""Make the small 'motion' frame sets from the full frame sheets in docs/index.html.

Each canvas with data-frames gets a data-lo list: every frame shrunk to a small width and packed 16 to a file.
The page keeps all of these decoded while its section is on screen, so a scroll always has the exact frame ready;
the full-size frame takes over when the scroll slows or stops. Run after the frames change:
    python3 tools/build/lowres.py
"""
import re, io, hashlib, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PER = 16
SETS = [  # (name, the canvas attribute that marks it, small width)
    ('hero', 'data-hcv="1"', 512),
    ('bike', 'data-bkc="1"', 480),
]

def frames(page, mark):
    m = re.search(r'<canvas ' + re.escape(mark) + r'[^>]*?data-frames="([^"]*)"', page)
    if not m: sys.exit('no frames for ' + mark)
    out = []
    for e in m.group(1).split(','):
        u, k = (e.split('*') + ['1'])[:2]
        im = Image.open(ROOT / 'docs' / u).convert('RGBA'); k = int(k); fh = im.height // k
        out += [im.crop((0, j * fh, im.width, (j + 1) * fh)) for j in range(k)]
    return out

def build(page, mark, w):
    fr = frames(page, mark)
    h = round(w * fr[0].height / fr[0].width)
    names = []
    for i in range(0, len(fr), PER):
        part = fr[i:i + PER]
        sheet = Image.new('RGBA', (w, h * len(part)), (0, 0, 0, 0))
        for j, f in enumerate(part): sheet.paste(f.resize((w, h), Image.LANCZOS), (0, j * h))
        buf = io.BytesIO(); sheet.save(buf, 'WEBP', quality=82, alpha_quality=90, method=6); b = buf.getvalue()
        md = hashlib.md5(b).hexdigest(); (ROOT / 'docs/assets' / (md + '.webp')).write_bytes(b)
        names.append((md, len(part)))
    return names

def install(path, mark, names, prefix):
    p = ROOT / path; t = p.read_text()
    lo = ','.join(prefix + md + ('.webp' if prefix == 'assets/' else '') + '*' + str(k) for md, k in names)
    pat = re.compile(r'(<canvas ' + re.escape(mark) + r')( data-lo="[^"]*")?')
    t, n = pat.subn(lambda m: m.group(1) + ' data-lo="' + lo + '"', t, count=1)
    assert n == 1, (path, mark)
    p.write_text(t)

page = (ROOT / 'docs/index.html').read_text()
for name, mark, w in SETS:
    names = build(page, mark, w)
    install('docs/index.html', mark, names, 'assets/')
    install('site/Main.dc.html', mark, names, '/_blob/')
    print(name, len(names), 'files at', w, 'px')
