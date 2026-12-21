import re
P='/tmp/claude-0/s/539233116462/scratchpad/'
s=open(P+'Main.live12.html').read()
paths=dict(re.findall(r'\.rz-(k[a-z]+)\{clip-path:path\(evenodd,"([^"]+)"\)\}',s))
print(sorted(paths))
a=s.index('<section id="top"'); b=s.index('</section>',a)
hero=s[a:b]
w0='<div class="rz-3d" data-world="1" style="transform: translate3d(20vw, -20px, 0) scale(.8) rotateX(-24deg) rotateY(-34deg)">'
assert hero.count(w0)==1
hero=hero.replace(w0,w0.replace('class="rz-3d"','class="rz-3d rz-wire"'))
def addsvg(m):
    k=m.group(1)
    return m.group(0)+'<svg class="rz-wl" viewBox="0 0 200 200" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
hero,n=re.subn(r'<div class="rz-p rz-(k[a-z]+)"[^>]*>',addsvg,hero)
print('faces',n)
s=s[:a]+hero+s[b:]
css='''.rz-wire{--wo:0}
.rz-wire .rz-p::before,.rz-wire .rz-w::before{content:"";position:absolute;inset:0;background:var(--rz-bg);opacity:var(--wo)}
.rz-wire .rz-w::before{box-shadow:inset 0 0 0 1.5px var(--rz-fg)}
.rz-wl{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;fill:none;stroke:var(--rz-fg);stroke-width:3;stroke-linejoin:miter;opacity:var(--wo);pointer-events:none}
'''
i=s.index('.rz-cube{'); s=s[:i]+css+s[i:]
# the hero: a line drawing while the mark turns; it fills red as the blocks close up and touch
a="    const sep = 1 + 0.14 * bell * (1 - b);\n"
assert s.count(a)==1
s=s.replace(a,a+"""    // the mark is a line drawing while it turns; as the blocks close up and touch, it fills with red
    const wo = (1 - ss(0.8, 0.845, p)).toFixed(3);
    if (S.world && S.world._wo !== wo) { S.world._wo = wo; S.world.style.setProperty('--wo', wo); }
""")
open(P+'Main.live13.html','w').write(s)
m=re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>',s,re.S)
open(P+'site13_script.js','w').write(m.group(1))
