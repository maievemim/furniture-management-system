// สร้างไฟล์ .glb ของสินค้าชุดมินิมอล (scripts/minimal-products.mjs) ลง assets/minimal/<sku>.glb
// - โมเดลจาก Poly Haven: ดาวน์โหลด glTF 1k → บีบด้วย gltf-transform (texture JPEG) → หมุน/จัดกึ่งกลาง
// - เตียง/ชิ้นที่ Poly Haven ไม่มี: ปั้นด้วย three.js (scripts/studio/realisticBeds.js, realisticFurniture.js) → บีบด้วย gltf-transform
// แล้ววัดขนาดจริงของทุกโมเดลเก็บไว้ที่ assets/minimal/dims.json (upload ใช้ค่านี้ เพื่อให้ขนาดในฐานข้อมูลเท่าโมเดล)
// ต่อด้วย: node scripts/render-studio-thumbs.mjs --dir assets/minimal
// วิธีรัน:  node scripts/generate-minimal-products.mjs   (ต้องต่ออินเทอร์เน็ต)
//          node scripts/generate-minimal-products.mjs --only BD-101,BD-102   (สร้างเฉพาะบาง SKU)
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
import { MINIMAL_PRODUCTS } from './minimal-products.mjs'

const MAX_GLB_BYTES = 5 * 1024 * 1024
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'assets/minimal')
await mkdir(outDir, { recursive: true })
const work = await mkdtemp(path.join(os.tmpdir(), 'minimal-'))

// gltf-transform ให้ไฟล์เปิดใน AR บนมือถือได้ (ดู docs/model-credits.md):
// - ไม่ใช้ meshopt (model-viewer อ่านไม่ได้) และไม่ใช้ GPU instancing (AR บางแอปวาดชิ้นที่ซ้ำแค่ชิ้นเดียว)
// - texture เป็น JPEG เท่านั้น เพราะ Scene Viewer บน Android อ่าน WebP ไม่ได้ (กล้องเปิดแต่ไม่มีโมเดล)
const gltf = (...args) => execFileSync('npx', ['-y', '@gltf-transform/cli@4', ...args], { stdio: 'ignore', shell: true })
function optimize(input, output, textureSize = 1024) {
  gltf('optimize', input, output, '--compress', 'false', '--instance', 'false',
    '--texture-compress', 'false', '--texture-size', String(textureSize))
  gltf('jpeg', output, output, '--formats', '"*"', '--quality', '85')
}

async function downloadPolyHaven(id, dir) {
  const res = await fetch(`https://api.polyhaven.com/files/${id}`, { headers: { 'User-Agent': 'furniture-demo' } })
  if (!res.ok) throw new Error(`ดึงข้อมูล ${id} จาก Poly Haven ไม่สำเร็จ (${res.status})`)
  const g = (await res.json()).gltf['1k'].gltf
  const files = [[path.basename(g.url), g.url], ...Object.entries(g.include).map(([k, v]) => [k, v.url])]
  for (const [rel, url] of files) {
    const dest = path.join(dir, rel)
    await mkdir(path.dirname(dest), { recursive: true })
    await writeFile(dest, Buffer.from(await (await fetch(url)).arrayBuffer()))
  }
  return path.join(dir, path.basename(g.url))
}

const vite = await createServer({ root, logLevel: 'error', server: { port: 0 } })
await vite.listen()
const base = vite.resolvedUrls.local[0]
const browser = await chromium.launch()
const onlyArg = process.argv.indexOf('--only')
const only = onlyArg > 0 ? new Set(process.argv[onlyArg + 1].split(',')) : null
// --only: เก็บขนาดของชิ้นอื่นไว้เหมือนเดิม
const dims = only ? JSON.parse(await readFile(path.join(outDir, 'dims.json'), 'utf8').catch(() => '{}')) : {}
try {
  const page = await browser.newPage()
  await page.goto(base)
  const call = (fn, ...args) =>
    page.evaluate(async ([fn, args]) => (await import('/scripts/studio/pipeline.js'))[fn](...args), [fn, args])

  for (const p of MINIMAL_PRODUCTS) {
    if (only && !only.has(p.sku)) continue
    const key = p.sku.toLowerCase()
    const out = path.join(outDir, `${key}.glb`)
    const raw = path.join(work, `${key}.raw.glb`)
    if (p.source.polyhaven) {
      const gltf = await downloadPolyHaven(p.source.polyhaven, path.join(work, p.source.polyhaven))
      optimize(gltf, out)
      // หมุน/จัดกึ่งกลาง แล้วบีบอีกรอบ (exporter ของ three.js เขียน texture เป็น PNG)
      const b64 = await call('normalizeGlb', `/assets/minimal/${key}.glb?v=${Date.now()}`, p.source.rotateY ?? 0)
      await writeFile(raw, Buffer.from(b64, 'base64'))
      optimize(raw, out)
    } else {
      const b64 = p.source.bed ? await call('bedGlb', p.source.bed) : await call('furnitureGlb', p.source.build)
      await writeFile(raw, Buffer.from(b64, 'base64'))
      optimize(raw, out, 512)
    }
    const size = (await stat(out)).size
    if (size > MAX_GLB_BYTES) throw new Error(`${p.sku} ใหญ่เกิน 5 MB (${(size / 1048576).toFixed(1)} MB)`)
    dims[p.sku] = await call('measureGlb', `/assets/minimal/${key}.glb?v=${Date.now()}`)
    const d = dims[p.sku]
    console.log(`✓ ${p.sku} ${p.name} ${d.width_cm}×${d.depth_cm}×${d.height_cm} ซม. (${(size / 1024).toFixed(0)} KB)`)
  }
  await writeFile(path.join(outDir, 'dims.json'), JSON.stringify(dims, null, 2) + '\n')
} finally {
  await browser.close()
  await vite.close()
  await rm(work, { recursive: true, force: true })
}
