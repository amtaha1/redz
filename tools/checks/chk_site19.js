const [COMMAND, SHELL_DIR, RUNTIME_DIR, WORK_DIR] = ["/usr/local/bin/frame-emulator", "/opt/frame-emulator/cache/shell/from-fad1c211dce9b5a8/f8881b3ce191a390f3b9738e680ba7c7a32f3cb7", "/opt/frame-emulator/cache/runtime-checked-8c27e07157be02c7", "/opt/frame-emulator/run"];
const PLAYWRIGHT = "/opt/node-tools/node_modules/playwright-core";
let SOURCE = "", EXTRA = ["--contract", "0.2.47", "--caps-from-meta", "--uploads", "/opt/frame-emulator/run/uploads/5f15a434-2ac5-4095-9a98-7bac96f61578"];
const TYPE_FILES = "/opt/frame-emulator/run/type-o8spbkdb", PROJECT = "/opt/frame-emulator/run/proj7-boW4";
const RM = process.env.RM === "1";
const SIZES = [[1440,820,"m"],[390,844,"j"],[768,1024,"g"]], STEPS = [0.04, 0.35, 0.65, 0.97], MIXES = ["dark","light"];
const { spawn } = require("node:child_process"), { once } = require("node:events");
const fs = require("node:fs"), path = require("node:path"), readline = require("node:readline");
process.env.NO_PROXY ??= "127.0.0.1,localhost";
delete process.env.NODE_OPTIONS;
[SOURCE, EXTRA] = [TYPE_FILES, [...EXTRA, "--project", PROJECT]];
const Module = require("node:module"), lookIn = Module._resolveLookupPaths;
const inside = (dir) => (dir + "/").startsWith(PLAYWRIGHT + "/");
Module._resolveLookupPaths = (...asked) => lookIn(...asked)?.filter(inside) ?? null;
process.env.WS_NO_BUFFER_UTIL = process.env.WS_NO_UTF_8_VALIDATE = "1";
const { chromium } = require(PLAYWRIGHT + "/index.js");
const out = fs.mkdtempSync(path.join(WORK_DIR, "look-"));
(async () => {
  const serve = spawn(COMMAND, ["serve", path.resolve(SOURCE), "--shell-dir", SHELL_DIR, "--runtime-dir", RUNTIME_DIR, ...EXTRA], { stdio: ["ignore", "pipe", "ignore"] });
  const ended = once(serve, "exit");
  const errors = [];
  try {
    const first = once(readline.createInterface({ input: serve.stdout }), "line");
    const [line] = await Promise.race([first, ended.then(() => [""])]);
    if (!line) throw "serve did not start";
    const ready = JSON.parse(line);
    const browser = await chromium.connectOverCDP(ready.cdp);
    const page = await browser.contexts()[0].newPage();
    await page.setViewportSize({ width: 1960, height: 1120 });
    if (RM) await page.emulateMedia({ reducedMotion: "reduce" });
    page.on("pageerror", (e) => errors.push("uncaught: " + String(e.stack || e).slice(0, 400)));
    page.on("console", (m) => m.type() === "error" && !/404|Content-Security/.test(m.text()) && errors.push(m.text().slice(0, 300)));
    await page.goto(ready.shellUrl);
    try { await page.waitForFunction(() => (window.__frameEmulator?.diag()?.marks ?? []).some((m) => m.ev === "ready"), null, { timeout: 15000 }); } catch {}
    const artifact = page.frames().find((f) => f.url().startsWith(ready.contentOrigin + "/_f/"));
    try { await artifact.waitForFunction(() => !document.body.innerText.includes("Loading…"), null, { timeout: 10000 }); } catch {}
    await page.waitForTimeout(1500);
    const bb = await (await artifact.frameElement()).boundingBox();
    for (const [VW, VH, tag] of SIZES) {
      await artifact.evaluate(async ([w, h]) => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        for (let i = 0; i < 80 && !document.querySelector("[data-mega-frame] iframe"); i++) await sleep(100);
        const frame = document.querySelector("[data-mega-frame] iframe");
        if (!frame.matches(":popover-open")) { frame.popover = "manual"; frame.showPopover(); }
        frame.style.cssText = `position:fixed; inset:0 auto auto 0; margin:0; padding:0; border:0; max-width:none; width:${w}px; height:${h}px; transform:none`;
        await sleep(1200);
      }, [VW, VH]);
      for (const mix of MIXES) {
        if (mix === "light") await artifact.evaluate(() => document.querySelector("[data-mega-frame] iframe").contentDocument.querySelector("header[data-nav] button").click());
        if (false) for (const [i, p] of STEPS.entries()) {
          await artifact.evaluate(async ([p]) => {
            const frame = document.querySelector("[data-mega-frame] iframe"), win = frame.contentWindow, d = frame.contentDocument, s = d.getElementById("ride");
            const top = s.getBoundingClientRect().top + win.scrollY, run = s.offsetHeight - win.innerHeight;
            win.scrollTo(0, Math.round(top + p * run));
            await new Promise((r) => setTimeout(r, 1300));
          }, [p]);
          await page.screenshot({ path: `${out}/${tag}-${mix[0]}-${i}.png`, clip: { x: bb.x, y: bb.y, width: VW, height: VH } });
        }
        for (const [i, pp] of [[0, 0.06], [1, 0.12], [2, 0.2], [3, 0.3], [4, 0.44], [5, 0.68], [6, 0.97]]) {
          await artifact.evaluate(async ([pp]) => {
            const frame = document.querySelector("[data-mega-frame] iframe"), win = frame.contentWindow, d = frame.contentDocument, s = d.getElementById("ride");
            const top = s.getBoundingClientRect().top + win.scrollY, run = s.offsetHeight - win.innerHeight;
            win.scrollTo(0, Math.round(top + pp * run)); await new Promise((r) => setTimeout(r, 1500));
          }, [pp]);
          await page.screenshot({ path: `${out}/${tag}-${mix[0]}-c${i}.png`, clip: { x: bb.x, y: bb.y, width: VW, height: VH } });
        }
        if (mix === "light") await artifact.evaluate(() => document.querySelector("[data-mega-frame] iframe").contentDocument.querySelector("header[data-nav] button").click());
      }
    }
    console.log(JSON.stringify({ out, errors }));
  } catch (e) { console.log("failed: " + String(e?.stack ?? e).slice(0, 1500)); }
  finally { serve.kill("SIGTERM"); await Promise.race([ended, new Promise((r) => setTimeout(r, 10000))]); }
  process.exit(0);
})();
