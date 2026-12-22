"""Install the Blender hero frames (hero/frames/hNNN.png, however many there are) into both pages.

Run from anywhere: python3 hero/tools/install.py  (needs Pillow)
Each frame is scaled to 1600 px and saved as WebP in docs/assets/<md5>.webp; the list goes
into data-frames on the hero canvas (docs: assets/<md5>.webp, canvas copy: /_blob/<md5>,
which has to be uploaded to the canvas separately).
"""
import os, re, hashlib
from multiprocessing import Pool
from PIL import Image

R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')) + '/'
import glob
N, SIZE = len(glob.glob(R + "hero/frames/h[0-9][0-9][0-9].png")), 1600


def put(i):
    im = Image.open(R + 'hero/frames/h%03d.png' % i).convert('RGBA')
    im = im.resize((SIZE, SIZE), Image.LANCZOS)
    tmp = R + 'docs/assets/_h%03d.webp' % i
    im.save(tmp, 'WEBP', quality=86, method=4)
    h = hashlib.md5(open(tmp, 'rb').read()).hexdigest()
    os.replace(tmp, R + 'docs/assets/%s.webp' % h)
    return h


if __name__ == '__main__':
    with Pool(4) as pool:
        hs = pool.map(put, range(N))
    for f, fmt in [('docs/index.html', 'assets/%s.webp'), ('site/Main.dc.html', '/_blob/%s')]:
        t = open(R + f).read()
        t, k = re.subn(r'(<canvas data-hcv="1" data-frames=")[^"]*(")', lambda m: m.group(1) + ','.join(fmt % h for h in hs) + m.group(2), t)
        assert k == 1, f
        open(R + f, 'w').write(t)
    print('installed', len(hs), 'hero frames')
