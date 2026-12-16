// สร้างรูปสินค้าแบบภาพถ่ายสตูดิโอ (แสงสตูดิโอ เงาบนพื้น ฉากหลังเบจ) จากโมเดลใน assets/samples/
// แล้วเขียนทับ assets/samples/<sku>.webp (800×600) · ใช้ Chromium ของ Playwright เรนเดอร์ด้วย three.js
// วิธีรัน:  node scripts/render-studio-thumbs.mjs   แล้วรัน upload-samples.mjs เพื่ออัปโหลดขึ้น Storage
import http from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// มุมกล้องของแต่ละชิ้น [x, y, z] (ทิศจากสินค้าไปหากล้อง)
const views = { 'sf-001': [0.7, 0.35, 1], 'tb-001': [0.8, 0.55, 1], 'bd-001': [0.9, 0.5, 1], 'sh-001': [0.6, 0.3, 1], 'ch-001': [0.8, 0.35, 1] }
const types = { '.js': 'text/javascript', '.html': 'text/html', '.glb': 'model/gltf-binary' }

const server = http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0])
  const file = url.startsWith('/three/') ? path.join(root, 'node_modules', url)
    : url.startsWith('/glb/') ? path.join(root, 'assets/samples', path.basename(url))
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
  for (const [key, view] of Object.entries(views)) {
    const dataUrl = await page.evaluate(([glb, v]) => window.render(glb, v), [`/glb/${key}.glb`, view])
    const out = path.join(root, 'assets/samples', `${key}.webp`)
    await writeFile(out, Buffer.from(dataUrl.split(',')[1], 'base64'))
    console.log(`✓ ${key}.webp`)
  }
} finally {
  await browser.close()
  server.close()
}
