# Builds colab_render.ipynb: a Google Colab notebook that renders the bike frames on Colab's free GPU.
# The notebook carries render.py inside it, so it works from the public repo without anything else pushed.
#   python3 bike/render/blender/make_colab.py
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
render_src = open(os.path.join(HERE, 'render.py')).read()


def md(text):
    return {'cell_type': 'markdown', 'metadata': {}, 'source': text.strip('\n').splitlines(True)}


def code(text):
    return {'cell_type': 'code', 'metadata': {}, 'execution_count': None, 'outputs': [], 'source': text.strip('\n').splitlines(True)}


cells = [
    md('''
# Redz bike frames: Blender render on Colab's GPU

Renders the website's motorcycle frames with the same Blender scene as on the Mac: fixed studio light, real headlight
spot lights, the dark asphalt road, satin paint and the tank logo.

**Before you start:** Runtime → Change runtime type → **T4 GPU** (or any GPU), then Runtime → Run all.

- Frames are saved to your Google Drive in `MyDrive/redz_frames/` as they finish. Free Colab sessions can disconnect;
  just run all again and it skips every frame that is already there.
- At the end, the last cell zips the frames for download. Put the PNGs in `bike/render/out/` (full, spin, hi10) and run
  `python3 bike/render/tools/install.py` from the repo root.
'''),
    code('''
#@title 1 · Settings
REPO = "https://github.com/amtaha1/redz.git"
BRANCH = "claude/tender-mccarthy-sd5r58"
JOBS = ["job_full.json", "job_spin.json", "job_hi10.json"]   # which frame lists to render
SAMPLES = 128            # 128 matches the approved test frames
ONLY = ""                # e.g. "f025,s020" to render just those; empty = everything in JOBS
SAVE_TO_DRIVE = True     # keep the frames in Google Drive so a disconnect loses nothing
'''),
    code('''
#@title 2 · GPU check
!nvidia-smi --query-gpu=name,memory.total --format=csv || echo "No GPU: Runtime > Change runtime type > T4 GPU"
'''),
    code('''
#@title 3 · Google Drive (output folder)
import os
OUT_ROOT = "/content/redz_frames"
if SAVE_TO_DRIVE:
    from google.colab import drive
    drive.mount("/content/drive")
    OUT_ROOT = "/content/drive/MyDrive/redz_frames"
os.makedirs(OUT_ROOT, exist_ok=True)
print("frames go to", OUT_ROOT)
'''),
    code('''
#@title 4 · Install Blender 4.5 LTS (same version as the Mac)
import os, re, urllib.request
if not os.path.exists("/content/blender/blender"):
    idx = urllib.request.urlopen("https://download.blender.org/release/Blender4.5/").read().decode()
    files = sorted(set(re.findall(r'blender-4\\.5\\.(\\d+)-linux-x64\\.tar\\.xz', idx)), key=int)
    ver = files[-1]
    url = f"https://download.blender.org/release/Blender4.5/blender-4.5.{ver}-linux-x64.tar.xz"
    print("downloading", url)
    !apt-get -qq install -y libxi6 libxkbcommon0 libsm6 libgl1 libxrender1 libxxf86vm1 libxfixes3 > /dev/null
    !wget -q -O /content/blender.tar.xz "$url"
    !mkdir -p /content/blender && tar -xf /content/blender.tar.xz -C /content/blender --strip-components=1 && rm /content/blender.tar.xz
!/content/blender/blender --version | head -1
'''),
    code('''
#@title 5 · Get the bike model and frame lists from the repo
import os
if not os.path.exists("/content/redz"):
    !git clone -q --depth 1 -b "$BRANCH" "$REPO" /content/redz
else:
    !cd /content/redz && git pull -q
!mkdir -p /content/redz/bike/render/blender
!ls /content/redz/bike/render/*.json
'''),
    code('%%writefile /content/redz/bike/render/blender/render.py\n' + render_src),
    code('''
#@title 6 · Render (skips frames already in the output folder)
import json, os, subprocess, time
B = "/content/blender/blender"
R = "/content/redz/bike/render"
for job in JOBS:
    j = json.load(open(f"{R}/{job}"))
    sub = os.path.basename(j["out"])                    # full, spin or hi10
    out = f"{OUT_ROOT}/{sub}"; os.makedirs(out, exist_ok=True)
    names = [f["name"] for f in j["frames"]]
    if ONLY:
        names = [n for n in names if n in ONLY.split(",")]
    todo = [n for n in names if not os.path.exists(f"{out}/{n}.png")]
    print(f"{job}: {len(names) - len(todo)} done, {len(todo)} to render")
    for k in range(0, len(todo), 10):                  # 10 frames per Blender run: the scene loads once per batch
        batch = ",".join(todo[k:k + 10]); t0 = time.time()
        p = subprocess.run([B, "-b", "-P", f"{R}/blender/render.py", "--", f"{R}/{job}", "--only", batch,
                            "--samples", str(SAMPLES), "--device", "GPU", "--out", out],
                           capture_output=True, text=True)
        for line in p.stdout.splitlines():
            if line.startswith(("FRAME", "RENDER DEVICE", "DEVICES")) or "Error" in line:
                print(line)
        if p.returncode:
            print(p.stdout[-3000:], p.stderr[-3000:]); raise SystemExit("render failed")
        print(f"  batch done in {time.time() - t0:.0f} s")
print("all done")
'''),
    code('''
#@title 7 · Zip the frames for download
!cd "$OUT_ROOT" && rm -f /content/redz_frames.zip && zip -qr /content/redz_frames.zip full spin hi10 -x "*/_alpha/*"
from google.colab import files
files.download("/content/redz_frames.zip")
'''),
]

nb = {'cells': cells, 'metadata': {'accelerator': 'GPU', 'colab': {'provenance': [], 'gpuType': 'T4'},
                                   'kernelspec': {'name': 'python3', 'display_name': 'Python 3'},
                                   'language_info': {'name': 'python'}},
      'nbformat': 4, 'nbformat_minor': 0}
path = os.path.join(HERE, 'colab_render.ipynb')
json.dump(nb, open(path, 'w'), indent=1)
print('wrote', path)
