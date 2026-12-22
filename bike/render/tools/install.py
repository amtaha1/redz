import re, sys, hashlib, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from darken import darken
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')) + '/'
s = open(R + 'docs/index.html').read()
fr = re.search(r'data-frames="([^"]*)"', s).group(1).split(',')[:120]
hi = [e.split() for e in re.search(r'data-hi="([^"]*)"', s).group(1).split(';')]
def put(src, master, asset, q=86):
    return _put((src, master, asset, q))
def _put(a):
    src, master, asset, q = a
    im = Image.open(src).convert('RGBA'); im.load()
    os.makedirs(os.path.dirname(R + master), exist_ok=True)
    im.save(R + master, 'WEBP', quality=q, method=4)
    darken(im, 0.18).save(R + 'docs/' + asset, 'WEBP', quality=q, method=4)
jobs = []
for i, a in enumerate(fr):
    jobs.append((R + 'bike/render/out/full/f%03d.png' % i, 'bike/frames/f%03d.webp' % i, a, 86))
for a, f, x, y in hi:
    jobs.append((R + 'bike/render/out/hi10/f%03d.png' % int(f), 'bike/closeups/f%03d-10x.webp' % int(f), a, 86))
# the full turn: 60 more frames, appended to the frame list as 120-179
spin = []
for k in range(60):
    jobs.append((R + 'bike/render/out/spin/s%03d.png' % k, 'bike/frames/spin/s%03d.webp' % k, 'assets/_spin%03d.webp' % k, 86))
from multiprocessing import Pool
with Pool(4) as pool: pool.map(_put, jobs)
for k in range(60):
    tmp = R + 'docs/assets/_spin%03d.webp' % k
    h = hashlib.md5(open(tmp, 'rb').read()).hexdigest(); os.replace(tmp, R + 'docs/assets/%s.webp' % h); spin.append(h)
for f, fmt in [('docs/index.html', 'assets/%s.webp'), ('site/Main.dc.html', '/_blob/%s')]:
    t = open(R + f).read(); m = re.search(r'data-frames="([^"]*)"', t); L = m.group(1).split(',')[:120] + [fmt % h for h in spin]
    t = t[:m.start(1)] + ','.join(L) + t[m.end(1):]; open(R + f, 'w').write(t)
print('installed', len(fr), len(hi), len(spin))
