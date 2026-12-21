import json, sys
D = '/tmp/claude-0/s/539233116462/scratchpad/film/svg/'
g = open(D + 'glyphs.json').read()
js = open(D + 'engine.js').read()
html = '''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>THE REDZ COMMUNICATION \u2014 MAKE YOUR MARK.</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
html,body{margin:0;height:100%;background:#141414;overflow:hidden}
#stage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100vh * 16 / 9));aspect-ratio:16/9;overflow:hidden;background:#E9E7E2}
#film{position:absolute;left:0;top:0;width:100%;height:100%;display:block;cursor:pointer}
#grain{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
</style></head><body>
<div id="stage"><svg id="film" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-label="THE REDZ COMMUNICATION. Make your mark."><defs id="static"></defs><g id="frame"></g></svg><canvas id="grain"></canvas></div>
<script>window.__GLYPHS=''' + g + ''';</script>
<script>
''' + js + '''
</script>
</body></html>
'''
open(sys.argv[1], 'w').write(html)
print(len(html))
