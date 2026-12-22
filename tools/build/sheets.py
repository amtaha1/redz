"""Pack frames into vertical sprite sheets: K frames per WebP, named by md5.

usage: python3 tools/build/sheets.py OUTDIR WIDTH K frame1.png frame2.png ...
  WIDTH 0 keeps the frames' own size (the hero uses 1600, the bike 0: 1600x1068).
prints the data-frames list: assets/<md5>.webp*k,...

The page reads "name.webp*4" as four frames stacked top to bottom (see _sheets, _fbm
and _draw in the page script). The live hero (300 frames) and bike (239 ride + 180
turn) lists are packed 4 per file this way, to keep the claude.ai artifact under its
512-file limit. hero/tools/install.py and bike/render/tools/install.py still write
one file per frame: running them would undo the packing.
Needs Pillow."""
import sys, hashlib, os
from multiprocessing import Pool
from PIL import Image

out, W, K = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
src = sys.argv[4:]

def one(group):
    ims = []
    for p in group:
        im = Image.open(p).convert('RGBA'); im.load()
        if W and im.size[0] != W:
            im = im.resize((W, round(im.size[1] * W / im.size[0])), Image.LANCZOS)
        ims.append(im)
    w, h = ims[0].size
    sh = Image.new('RGBA', (w, h * len(ims)))
    for j, im in enumerate(ims): sh.paste(im, (0, j * h))
    tmp = os.path.join(out, 'tmp_%d.webp' % os.getpid())
    sh.save(tmp, 'WEBP', quality=86, method=4)
    d = open(tmp, 'rb').read(); m = hashlib.md5(d).hexdigest()
    os.replace(tmp, os.path.join(out, m + '.webp'))
    return 'assets/%s.webp*%d' % (m, len(ims)), len(d), (w, h)

if __name__ == '__main__':
    groups = [src[i:i + K] for i in range(0, len(src), K)]
    with Pool(6) as pool: r = pool.map(one, groups)
    print(','.join(x[0] for x in r))
    sys.stderr.write('%d sheets, %.1f MB, frame %s\n' % (len(r), sum(x[1] for x in r) / 1e6, r[0][2]))
