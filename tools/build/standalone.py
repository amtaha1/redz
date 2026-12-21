#!/usr/bin/env python3
"""Build a stand-alone website from the Design canvas page.

    python3 tools/build/standalone.py <uploads folder> [out folder]

<uploads folder> holds the canvas uploads named by their id (the part after /_blob/).
The result goes to `docs/` by default, ready for GitHub Pages.

What it does:
- keeps the page's styles and markup, and expands the one repeated block (<sc-for>);
- fills in the canvas placeholders with the page's defaults (dark mode, 10% grain);
- copies every /_blob/ upload into assets/ with a proper file extension and points the page at it;
- runs the page script with a small stand-in for the canvas runtime (props, state, setState).
"""
import html, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'site', 'Main.dc.html')
UPLOADS = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'docs')

page = open(SRC, encoding='utf-8').read()


def between(s, a, b):
    i = s.index(a) + len(a)
    return s[i:s.index(b, i)]


head_extra = between(page, '<helmet>', '</helmet>')
body = between(page, '</helmet>', '<script type="text/x-dc"')
script_tag = re.search(r'<script type="text/x-dc"[^>]*>', page).group(0)
script = between(page, script_tag, '</script>')
props_spec = json.loads(html.unescape(re.search(r'data-props="([^"]*)"', script_tag).group(1)))
props = {k: v['default'] for k, v in props_spec.items() if isinstance(v, dict) and 'default' in v}

# the one repeated block: the 40 hero tiles, built the same way renderVals builds them
L = ['rz-r', 'rz-e', 'rz-d', 'rz-z']
solidA = {2: '', 11: 'rz-cf', 20: '', 29: 'rz-cm', 38: ''}
solidB = {5: 'rz-cm', 14: '', 23: 'rz-cf', 32: ''}
m = re.search(r'<sc-for list="\{\{tiles\}\}" as="t"[^>]*>(.*?)</sc-for>', body, re.S)
tpl, tiles = m.group(1), []
for i in range(40):
    c = i % 8
    r = (i - c) // 8
    t = {'i': str(i), 'x': str((c - 4) * 160 + 5), 'y': str((r - 2.5) * 160 + 5).rstrip('0').rstrip('.'),
         'a': solidA[i] if i in solidA else L[(c + r * 3) % 4],
         'b': solidB[i] if i in solidB else L[(c * 3 + r + 2) % 4] + (' rz-cf' if (c + r) % 3 else '')}
    tiles.append(re.sub(r'\{\{t\.(\w)\}\}', lambda mm: t[mm.group(1)], tpl))
body = body[:m.start()] + ''.join(tiles) + body[m.end():]

dark = props.get('mode', 'light') == 'dark'
vals = {
    'theme': 'dark' if dark else 'light',
    'modeLabel': 'Light' if dark else 'Dark',
    'modeAria': 'Switch to light mode' if dark else 'Switch to dark mode',
    'grainO': str(max(0, min(100, props.get('grain', 28))) / 100),
}
body = body.replace(' ref="{{setRoot}}"', '').replace('onClick="{{toggle}}"', 'data-toggle="1"')
body = body.replace('<span>{{modeLabel}}</span>', '<span data-mode-label="1">{{modeLabel}}</span>')
for k, v in vals.items():
    body = body.replace('{{' + k + '}}', v)
left = re.findall(r'\{\{[^}]*\}\}', body)
assert not left, left

# uploads -> assets/<id>.<ext>
os.makedirs(os.path.join(OUT, 'assets'), exist_ok=True)


def ext(data):
    if data[:4] == b'RIFF' and data[8:12] == b'WEBP': return 'webp'
    if data[:8] == b'\x89PNG\r\n\x1a\n': return 'png'
    if data[:3] == b'\xff\xd8\xff': return 'jpg'
    if data[:4] == b'wOF2': return 'woff2'
    if data[:4] == b'wOFF': return 'woff'
    if data.lstrip()[:4] in (b'<svg', b'<?xm'): return 'svg'
    if data[:4] == b'glTF': return 'glb'
    raise SystemExit('unknown upload type')


names = {}
all_text = head_extra + body + script
for bid in sorted(set(re.findall(r'/_blob/([0-9a-f]{32})', all_text))):
    data = open(os.path.join(UPLOADS, bid), 'rb').read()
    names[bid] = 'assets/%s.%s' % (bid, ext(data))
    shutil.copyfile(os.path.join(UPLOADS, bid), os.path.join(OUT, names[bid]))
fix = lambda s: re.sub(r'/_blob/([0-9a-f]{32})', lambda mm: names[mm.group(1)], s)
head_extra, body, script = fix(head_extra), fix(body), fix(script)

runtime = """
class DCLogic { constructor(props) { this.props = props; this.state = {}; } setState(o) { Object.assign(this.state, o); window.__rzApply && window.__rzApply(); } }
"""
boot = """
(function () {
  const props = %s;
  const c = new Component(props);
  const root = document.querySelector('[data-rz-root]');
  const btn = document.querySelector('[data-toggle]');
  const label = document.querySelector('[data-mode-label]');
  const apply = () => {
    const v = c.renderVals();
    root.setAttribute('data-theme', v.theme);
    root.style.setProperty('--rz-go', v.grainO);
    if (btn) btn.setAttribute('aria-label', v.modeAria);
    if (label) label.textContent = v.modeLabel;
    if (c.componentDidUpdate && c._on) c.componentDidUpdate();
  };
  window.__rzApply = apply;
  c.renderVals(); c._root = root;
  if (btn) btn.addEventListener('click', () => c.renderVals().toggle());
  apply();
  c.componentDidMount();
})();
""" % json.dumps(props)

doc = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Redz Communications</title>
<meta name="description" content="The Redz Communications, Fifth Settlement, Cairo.">
%s
</head>
<body>
%s
<script>
%s
%s
%s
</script>
</body>
</html>
""" % (head_extra.strip(), body.strip(), runtime.strip(), script.strip(), boot.strip())
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(doc)
open(os.path.join(OUT, '.nojekyll'), 'w').close()
print('wrote', os.path.join(OUT, 'index.html'), len(names), 'assets')
