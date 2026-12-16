// สร้างรูปสินค้าแบบภาพถ่ายสตูดิโอ (แสงสตูดิโอ เงาบนพื้น ฉากหลังเบจ) จากไฟล์ .glb ทุกไฟล์ในโฟลเดอร์
// แล้วเขียน <ชื่อไฟล์>.webp (800×600) ไว้ข้างกัน · ใช้ Chromium ของ Playwright เรนเดอร์ด้วย three.js
// วิธีรัน:  node scripts/render-studio-thumbs.mjs                     (assets/samples → แล้วรัน upload-samples.mjs)
//          node scripts/render-studio-thumbs.mjs --dir assets/minimal (→ แล้วรัน upload-minimal-products.mjs)
import http from 'node:http'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dirArg = process.argv.indexOf('--dir')
const dir = path.resolve(root, dirArg > 0 ? process.argv[dirArg + 1] : 'assets/samples')
// มุมกล้องของแต่ละชิ้น [x, y, z] (ทิศจากสินค้าไปหากล้อง) ชิ้นที่ไม่ได้ระบุใช้ DEFAULT_VIEW
const DEFAULT_VIEW = [0.8, 0.45, 1]
const views = { 'sh-101': [0.4, 0.3, 1], 'sf-001': [0.7, 0.35, 1], 'tb-001': [0.8, 0.55, 1], 'bd-001': [0.9, 0.5, 1], 'sh-001': [0.6, 0.3, 1], 'ch-001': [0.8, 0.35, 1] }
const types = { '.js': 'text/javascript', '.html': 'text/html', '.glb': 'model/gltf-binary' }

const server = http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0])
  const file = url.startsWith('/three/') ? path.join(root, 'node_modules', url)
    : url.startsWith('/glb/') ? path.join(dir, path.basename(url))
    : path.join(root, 'scripts/studio', path.basename(url))
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((ok) => server.listen(0, ok))
const base = `http://localhost:${server.address().port}`

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.goto(`${base}/render.html`)
  await page.waitForFunction('window.ready')
  const keys = (await readdir(dir)).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4))
  for (const key of keys) {
    const view = views[key] ?? DEFAULT_VIEW
    const dataUrl = await page.evaluate(([glb, v]) => window.render(glb, v), [`/glb/${key}.glb`, view])
    const out = path.join(dir, `${key}.webp`)
    await writeFile(out, Buffer.from(dataUrl.split(',')[1], 'base64'))
    console.log(`✓ ${key}.webp`)
  }
} finally {
  await browser.close()
  server.close()
}
