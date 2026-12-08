import { chromium } from "playwright"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const root = process.cwd()
const outDir = join(tmpdir(), "trackora-brand")
await mkdir(outDir, { recursive: true })

const browser = await chromium.launch()

const mark = `
<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
  <path d="M3.8 14.8 7.9 10.2l3.1 2.1 5.2-6.6" stroke="white" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="3.8" cy="14.8" r="1.35" fill="white"/>
  <circle cx="16.2" cy="5.7" r="1.35" fill="white"/>
</svg>`

async function icon(size, path) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; width: ${size}px; height: ${size}px; background: transparent; }
      .mark {
        width: 100%; height: 100%; display: grid; place-items: center;
        border-radius: ${Math.round(size * 0.24)}px;
        background: linear-gradient(145deg, #6d65ef 0%, #574fdd 55%, #453dbb 100%);
        box-shadow: inset 0 1px 0 rgba(255,255,255,.28);
        position: relative; overflow: hidden;
      }
      .mark::after {
        content: ""; position: absolute; inset: 0;
        background: radial-gradient(circle at 24% 12%, rgba(255,255,255,.32), transparent 58%);
      }
      svg { width: ${Math.round(size * 0.58)}px; height: ${Math.round(size * 0.58)}px; position: relative; }
    </style>
    <div class="mark">${mark}</div>
  `)
  await page.screenshot({ path, omitBackground: true })
  await page.close()
}

async function og(path) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.setContent(`
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; width: 1200px; height: 630px; }
      body {
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #f5f7fb; color: #101828; overflow: hidden;
      }
      .canvas {
        position: relative; width: 100%; height: 100%; padding: 64px 72px;
        display: flex; flex-direction: column; justify-content: space-between;
        background:
          radial-gradient(700px 420px at 78% -8%, rgba(87,79,221,.22), transparent 70%),
          radial-gradient(520px 360px at 6% 108%, rgba(8,145,178,.10), transparent 70%),
          #f5f7fb;
      }
      .grid {
        position: absolute; inset: 0; pointer-events: none; opacity: .55;
        background-image:
          linear-gradient(to right, rgba(228,232,240,.9) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(228,232,240,.9) 1px, transparent 1px);
        background-size: 36px 36px;
        mask-image: linear-gradient(135deg, black, transparent 72%);
      }
      .top { display: flex; align-items: center; justify-content: space-between; position: relative; }
      .brand { display: flex; align-items: center; gap: 18px; }
      .mark {
        width: 64px; height: 64px; display: grid; place-items: center; border-radius: 16px;
        background: linear-gradient(145deg, #6d65ef 0%, #574fdd 55%, #453dbb 100%);
        box-shadow: 0 10px 30px rgba(87,79,221,.28), inset 0 1px 0 rgba(255,255,255,.3);
        position: relative; overflow: hidden;
      }
      .mark::after {
        content: ""; position: absolute; inset: 0;
        background: radial-gradient(circle at 24% 12%, rgba(255,255,255,.32), transparent 58%);
      }
      .mark svg { width: 38px; height: 38px; position: relative; }
      .brand-name { font-size: 32px; font-weight: 700; letter-spacing: -0.03em; line-height: 1; }
      .brand-tag { margin-top: 7px; font-size: 17px; color: #5f6b7a; font-weight: 500; }
      .badge {
        display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px;
        border: 1px solid rgba(87,79,221,.18); border-radius: 999px;
        background: rgba(255,255,255,.72); color: #3f38b8;
        font-size: 15px; font-weight: 600;
      }
      .dot { width: 8px; height: 8px; border-radius: 999px; background: #574fdd; }
      .hero { position: relative; max-width: 880px; }
      h1 {
        margin: 0; font-size: 68px; line-height: 1.03; letter-spacing: -0.045em; font-weight: 700;
      }
      h1 span { color: #574fdd; }
      p { margin: 22px 0 0; max-width: 760px; font-size: 23px; line-height: 1.45; color: #475467; }
      .features {
        position: relative; display: flex; gap: 12px; flex-wrap: wrap;
      }
      .feature {
        display: inline-flex; align-items: center; gap: 9px; padding: 10px 14px;
        border-radius: 10px; background: rgba(255,255,255,.8); border: 1px solid #e4e8f0;
        font-size: 15px; font-weight: 500; color: #344054;
      }
      .feature b { color: #574fdd; font-weight: 700; }
    </style>
    <div class="canvas">
      <div class="grid"></div>
      <div class="top">
        <div class="brand">
          <div class="mark">${mark}</div>
          <div>
            <div class="brand-name">Trackora</div>
            <div class="brand-tag">Your career, in control.</div>
          </div>
        </div>
        <div class="badge"><span class="dot"></span>Local-first · Private by default</div>
      </div>
      <div class="hero">
        <h1>A calmer way to run<br/>your <span>job search</span>.</h1>
        <p>Applications, interviews, pipeline, and honest analytics in one private workspace. No account, no backend, no network sync.</p>
      </div>
      <div class="features">
        <span class="feature"><b>01</b> Track every role</span>
        <span class="feature"><b>02</b> Move the pipeline</span>
        <span class="feature"><b>03</b> See what works</span>
        <span class="feature"><b>04</b> Export anytime</span>
      </div>
    </div>
  `, { waitUntil: "load" })
  await page.screenshot({ path })
  await page.close()
}

await icon(512, join(root, "src/app/icon.png"))
await icon(180, join(root, "src/app/apple-icon.png"))
await icon(64, join(outDir, "favicon-64.png"))
await og(join(root, "public/og.png"))

const png = await readFile(join(outDir, "favicon-64.png"))
const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
const entry = Buffer.alloc(16)
entry.writeUInt8(64, 0)
entry.writeUInt8(64, 1)
entry.writeUInt8(0, 2)
entry.writeUInt8(0, 3)
entry.writeUInt16LE(1, 4)
entry.writeUInt16LE(32, 6)
entry.writeUInt32LE(png.length, 8)
entry.writeUInt32LE(22, 12)
await writeFile(join(root, "src/app/favicon.ico"), Buffer.concat([header, entry, png]))

await browser.close()
console.log("Brand assets written")
