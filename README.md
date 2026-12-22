# redz

Working files for The Redz Communications website and its motion identity film.

The live home page is a Design canvas on claude.ai:
https://claude.ai/artifact/Ck1Dcjf9jvQ72oJDFVz13V
`site/` holds the copy of its files at the last update (21 Dec 2026).

## Folders

| Folder | What it holds |
| --- | --- |
| `site/` | `Main.dc.html` and `canvas.json`: the home page as it is on the canvas. Images it loads are uploads on that canvas (`/_blob/...` addresses). |
| `film/` | The "Make your mark" identity film as an SVG animation (`redz-make-your-mark.html`), its storyboard, contact sheet, hero frames and the option sheets. |
| `film/source/` | The film's engine (`engine.js`), page and glyph data, and the scripts used to build and check it. |
| `ride-section/` | A stand-alone page with the earlier bike section. |
| `bike/frames/` | The 120 bike frames used by the page (1600 x 1068 webp, camera sweep from rear three-quarter to front). |
| `bike/closeups/` | The three 10x close-ups for the RIDE, BUILD and LEAD zooms (420 x 320 frame units each). |
| `bike/render/` | The three.js renderer (`bike.html`), the motorcycle model, `drive.js` and the render jobs. |
| `tools/` | Scripts that built and checked page versions. They point at paths in the old session and need adjusting before reuse. |
| `assets/gpt/` | Generated visuals made earlier for the site. |

## Rendering bike frames

```
cd bike/render
npm install three@0.170.0 playwright
node drive.js job_hi10.json        # writes PNGs to bike/render/out/
```

Each job lists camera frames; a frame with `crop` renders only that part of the frame at `s` times size.

## Credits

Motorcycle model: "Harley-Davidson Police" by Comrade1280 on Sketchfab (CC BY 4.0, `bike/render/police/license.txt`), credited in the site footer. Keep the credit. The renderer hides its police lettering, beacon and floor plate, paints the body red and turns the chrome black (see `look` in `bike/render/job_full.json`).

## Website (GitHub Pages)

`docs/` is a stand-alone copy of the site that runs without claude.ai, served by GitHub Pages from `main` / `docs`.
After changing `site/Main.dc.html`, rebuild it with the canvas uploads folder:

```
python3 tools/build/standalone.py <uploads folder>
```
