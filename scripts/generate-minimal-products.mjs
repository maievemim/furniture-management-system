// สร้างไฟล์ .glb ของสินค้าชุดมินิมอล (scripts/minimal-products.mjs) จากแม่แบบใน src/lib/modelTemplates.js
// ใช้โค้ดเดียวกับปุ่ม "สร้างจากแม่แบบ" ในหน้าแอดมิน จึงได้โมเดลที่ขนาดตรงกับฐานข้อมูลพอดี
// ผลลัพธ์: assets/minimal/<sku>.glb แล้วรัน render-studio-thumbs.mjs --dir assets/minimal เพื่อสร้างรูปสินค้า
// วิธีรัน:  node scripts/generate-minimal-products.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
import { MINIMAL_PRODUCTS } from './minimal-products.mjs'

const MAX_GLB_BYTES = 5 * 1024 * 1024
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'assets/minimal')
await mkdir(outDir, { recursive: true })

// เปิด Vite ชั่วคราวเพื่อให้เบราว์เซอร์ import โมดูลของโปรเจกต์ได้ (ลายไม้ต้องใช้ canvas จึงสร้างใน Node ตรงๆ ไม่ได้)
const vite = await createServer({ root, logLevel: 'error', server: { port: 0 } })
await vite.listen()
const base = vite.resolvedUrls.local[0]
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(base)
  for (const p of MINIMAL_PRODUCTS) {
    const b64 = await page.evaluate(async (p) => {
      const { buildTemplate, exportGlb } = await import('/src/lib/modelTemplates.js')
      const group = buildTemplate(p.template, p, p.options ?? {}, p.colors)
      const file = await exportGlb(group)
      const bytes = new Uint8Array(await file.arrayBuffer())
      let s = ''
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      return btoa(s)
    }, p)
    const buf = Buffer.from(b64, 'base64')
    if (buf.length > MAX_GLB_BYTES) throw new Error(`${p.sku} ใหญ่เกิน 5 MB`)
    await writeFile(path.join(outDir, `${p.sku.toLowerCase()}.glb`), buf)
    console.log(`✓ ${p.sku} ${p.name} (${(buf.length / 1024).toFixed(0)} KB)`)
  }
} finally {
  await browser.close()
  await vite.close()
}
