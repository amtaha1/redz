import sys, glob
from PIL import Image, ImageDraw
files = sorted(glob.glob(sys.argv[1] + '/t*.png')); cols = int(sys.argv[3]); w = int(sys.argv[4])
h = w * 9 // 16; rows = (len(files) + cols - 1) // cols
S = Image.new('RGB', (cols * (w + 8) + 8, rows * (h + 30) + 8), (20, 20, 20)); d = ImageDraw.Draw(S)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS)
    x, y = 8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 30)
    S.paste(im, (x, y)); d.text((x, y + h + 6), f.split('/')[-1][1:-4] + ' s', fill=(233, 231, 226))
S.save(sys.argv[2])
