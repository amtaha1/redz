"""Install Blender bike renders into both pages.

Run from anywhere: python3 bike/render/tools/install.py
Needs Pillow. Reads bike/render/out/... and rewrites the bike canvas in
docs/index.html and site/Main.dc.html.

Two layouts:
- out/full2 (239 frames g000-g238) + out/spin2 (180 frames t000-t179): the
  finer render, 1.5 degree turn steps and a 2 degree spin. Used when out/full2 exists.
- out/full (120 frames f000-f119) + out/spin (60 frames s000-s059): the old one.
Close-ups come from out/hi10/fNNN.png (NNN = 025, 060, 110) in both cases.

Frames are written as they come from Blender, in the identity red: no darkening.
The site copies go to docs/assets/<md5>.webp; the canvas copy (Main.dc.html)
refers to /_blob/<md5>, which has to be uploaded to the canvas separately.
"""
import re, sys, hashlib, os
from multiprocessing import Pool
from PIL import Image

R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')) + '/'
O = R + 'bike/render/out/'
fine = os.path.isdir(O + 'full2')
if fine:
    full = [(O + 'full2/g%03d.png' % i, 'bike/frames2/g%03d.webp' % i) for i in range(239)]
    spin = [(O + 'spin2/t%03d.png' % k, 'bike/frames2/spin/t%03d.webp' % k) for k in range(180)]
else:
    full = [(O + 'full/f%03d.png' % i, 'bike/frames/f%03d.webp' % i) for i in range(120)]
    spin = [(O + 'spin/s%03d.png' % k, 'bike/frames/spin/s%03d.webp' % k) for k in range(60)]
scale = 2 if fine else 1   # close-up frame numbers in the new numbering: 25, 60, 110 -> 50, 120, 220

s = open(R + 'docs/index.html').read()
hi = [e.split() for e in re.search(r'data-hi="([^"]*)"', s).group(1).split(';')]
orig = lambda f: int(f) if int(f) in (25, 60, 110) else int(f) // 2   # the close-ups' own 120-frame numbers
hi_src = [(O + 'hi10/f%03d.png' % orig(f), 'bike/closeups/f%03d-10x.webp' % orig(f)) for _, f, _, _ in hi]


def put(job):
    src, master = job
    im = Image.open(src).convert('RGBA'); im.load()
    os.makedirs(os.path.dirname(R + master), exist_ok=True)
    im.save(R + master, 'WEBP', quality=86, method=4)
    data = open(R + master, 'rb').read()
    h = hashlib.md5(data).hexdigest()
    open(R + 'docs/assets/%s.webp' % h, 'wb').write(data)
    return h


if __name__ == '__main__':
    with Pool(4) as pool:
        hf = pool.map(put, full + spin)
        hh = pool.map(put, hi_src)
    hi_new = [(h, str(orig(f) * scale), x, y) for h, (_, f, x, y) in zip(hh, hi)]
    for f, fmt in [('docs/index.html', 'assets/%s.webp'), ('site/Main.dc.html', '/_blob/%s')]:
        t = open(R + f).read()
        t = re.sub(r'data-frames="[^"]*"', 'data-frames="%s"' % ','.join(fmt % h for h in hf), t, count=1)
        t = re.sub(r'data-hi="[^"]*"', 'data-hi="%s"' % ';'.join(' '.join([fmt % h, n, x, y]) for h, n, x, y in hi_new), t, count=1)
        t = re.sub(r' data-full="\d+"', '', t)
        t = t.replace('<canvas data-bkc="1"', '<canvas data-bkc="1" data-full="%d"' % len(full), 1)
        open(R + f, 'w').write(t)
    print('installed', len(full), 'turn frames,', len(spin), 'spin frames,', len(hi), 'close-ups')
