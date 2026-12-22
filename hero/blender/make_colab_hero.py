# Builds colab_hero.ipynb: renders the hero mark frames (hero/blender/render_hero.py) on Colab's GPU.
# The script is self-contained (the letter shapes are inside it), so the notebook needs nothing from the repo.
#   python3 hero/blender/make_colab_hero.py
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'render_hero.py')).read()


def md(t): return {'cell_type': 'markdown', 'metadata': {}, 'source': t.strip('\n').splitlines(True)}
def code(t): return {'cell_type': 'code', 'metadata': {}, 'execution_count': None, 'outputs': [], 'source': t.strip('\n').splitlines(True)}


cells = [
    md('''
# Redz hero mark: Blender render on Colab's GPU

150 frames (h000–h149) of the four R-E-D-Z blocks flying in and locking into the mark, 2000 × 2000, transparent.
Runtime → Change runtime type → a GPU, then Runtime → Run all. The last cell downloads `redz_hero_frames.zip`.
'''),
    code('''
#@title 1 · Settings
SAMPLES = 128
ONLY = ""        # e.g. "h000,h075,h149"; empty = all 150
OUT = "/content/hero_frames"
'''),
    code('''
#@title 2 · GPU check
!nvidia-smi --query-gpu=name,memory.total --format=csv || echo "No GPU: Runtime > Change runtime type"
'''),
    code('''
#@title 3 · Install Blender 4.5 LTS (same version as the Mac)
import os, re, urllib.request
if not os.path.exists("/content/blender/blender"):
    idx = urllib.request.urlopen("https://download.blender.org/release/Blender4.5/").read().decode()
    ver = sorted(set(re.findall(r'blender-4\\.5\\.(\\d+)-linux-x64\\.tar\\.xz', idx)), key=int)[-1]
    url = f"https://download.blender.org/release/Blender4.5/blender-4.5.{ver}-linux-x64.tar.xz"
    print("downloading", url)
    !apt-get -qq install -y libxi6 libxkbcommon0 libsm6 libgl1 libxrender1 libxxf86vm1 libxfixes3 > /dev/null
    !wget -q -O /content/blender.tar.xz "$url"
    !mkdir -p /content/blender && tar -xf /content/blender.tar.xz -C /content/blender --strip-components=1 && rm /content/blender.tar.xz
!/content/blender/blender --version | head -1
'''),
    code('%%writefile /content/render_hero.py\n' + src),
    code('''
#@title 5 · Render (skips frames already done; 10 per Blender run)
import os, subprocess, time
os.makedirs(OUT, exist_ok=True)
names = ["h%03d" % i for i in range(150)]
if ONLY: names = [n for n in names if n in ONLY.split(",")]
todo = [n for n in names if not os.path.exists(f"{OUT}/{n}.png")]
print(len(names) - len(todo), "done,", len(todo), "to render")
for k in range(0, len(todo), 10):
    t0 = time.time()
    p = subprocess.run(["/content/blender/blender", "-b", "-P", "/content/render_hero.py", "--", "--only", ",".join(todo[k:k + 10]),
                        "--samples", str(SAMPLES), "--device", "GPU", "--out", OUT], capture_output=True, text=True)
    for line in p.stdout.splitlines():
        if line.startswith(("FRAME", "RENDER DEVICE")) or "Error" in line: print(line)
    if p.returncode: print(p.stdout[-3000:], p.stderr[-3000:]); raise SystemExit("render failed")
    print(f"  batch done in {time.time() - t0:.0f} s")
print("all done")
'''),
    code('''
#@title 6 · Zip the frames for download
!cd "$OUT" && rm -f /content/redz_hero_frames.zip && zip -qr /content/redz_hero_frames.zip .
from google.colab import files
files.download("/content/redz_hero_frames.zip")
'''),
]
nb = {'cells': cells, 'metadata': {'accelerator': 'GPU', 'colab': {'provenance': [], 'gpuType': 'A100'},
                                   'kernelspec': {'name': 'python3', 'display_name': 'Python 3'}, 'language_info': {'name': 'python'}},
      'nbformat': 4, 'nbformat_minor': 0}
path = os.path.join(HERE, 'colab_hero.ipynb')
json.dump(nb, open(path, 'w'), indent=1)
print('wrote', path)
