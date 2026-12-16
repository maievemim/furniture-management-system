// สร้างไฟล์ .usdz (AR บน iPhone) ให้สินค้าทุกชิ้นที่มีโมเดล แล้วอัปโหลดไว้ที่ usdz/<ชื่อเดียวกับ .glb>.usdz
// ใช้โค้ดเดียวกับหน้าแอดมิน (src/lib/usdz.js) รันในเบราว์เซอร์ผ่าน Vite + Playwright
// วิธีรัน:  node --env-file=.env.local scripts/generate-usdz.mjs          (ข้ามชิ้นที่มี .usdz แล้ว)
//          node --env-file=.env.local scripts/generate-usdz.mjs --all    (สร้างใหม่ทุกชิ้น)
//          เพิ่ม --dry-run เพื่อแปลงและดูขนาดไฟล์โดยไม่อัปโหลด
// bucket ต้องรับ MIME model/vnd.usdz+zip (รัน supabase/schema.sql รุ่นล่าสุดก่อน)
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { USDZ_CONTENT_TYPE, usdzPathFor } from '../src/lib/usdz.js'

const MAX_BYTES = 5 * 1024 * 1024
const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
if (!VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('ขาดค่าใน .env.local: ต้องมี VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_EMAIL, ADMIN_PASSWORD')
  process.exit(1)
}
const all = process.argv.includes('--all')
const dryRun = process.argv.includes('--dry-run')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const supabase = createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
const { error: loginError } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
if (loginError) {
  console.error('ล็อกอินแอดมินไม่สำเร็จ:', loginError.message)
  process.exit(1)
}

const { data: products, error } = await supabase.from('products').select('sku, model_path').not('model_path', 'is', null).order('sku')
if (error) throw error
const { data: existing } = await supabase.storage.from('models').list('usdz', { limit: 1000 })
const have = new Set((existing ?? []).map((f) => `usdz/${f.name}`))

const vite = await createServer({ root, logLevel: 'error', server: { port: 0 } })
await vite.listen()
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(vite.resolvedUrls.local[0])
  for (const p of products) {
    const target = usdzPathFor(p.model_path)
    if (!target || (!all && have.has(target))) continue
    const url = supabase.storage.from('models').getPublicUrl(p.model_path).data.publicUrl
    const convert = (maxTextureSize) =>
      page.evaluate(async ([url, maxTextureSize]) => {
        const { glbToUsdz } = await import('/src/lib/usdz.js')
        const bytes = await glbToUsdz(url, { maxTextureSize })
        let s = ''
        for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        return btoa(s)
      }, [url, maxTextureSize])
    let b64
    for (let attempt = 1; ; attempt++) {
      try {
        b64 = await convert(512)
        // ใหญ่เกิน 5 MB (USDZ เก็บ texture แบบไม่บีบ) → ลด texture เหลือ 256px
        if (b64.length * 0.75 > MAX_BYTES) b64 = await convert(256)
        break
      } catch (err) {
        // ครั้งแรก Vite อาจเตรียม dependency ใหม่แล้วโหลดหน้าใหม่ → รอแล้วลองอีกครั้ง
        if (attempt >= 3 || !/context was destroyed|navigation/i.test(err.message)) throw err
        await page.waitForLoadState('load')
      }
    }
    const buf = Buffer.from(b64, 'base64')
    if (buf.length > MAX_BYTES) {
      console.warn(`✗ ${p.sku} ไฟล์ .usdz ใหญ่เกิน 5 MB (${(buf.length / 1048576).toFixed(1)} MB) ข้าม`)
      continue
    }
    if (dryRun) {
      console.log(`· ${p.sku} → ${target} (${(buf.length / 1024).toFixed(0)} KB) ไม่ได้อัปโหลด (--dry-run)`)
      continue
    }
    const { error: upErr } = await supabase.storage
      .from('models')
      .upload(target, buf, { contentType: USDZ_CONTENT_TYPE, upsert: true })
    if (upErr) throw new Error(`อัปโหลด ${target} ไม่สำเร็จ: ${upErr.message}`)
    console.log(`✓ ${p.sku} → ${target} (${(buf.length / 1024).toFixed(0)} KB)`)
  }
  // ลบ .usdz ที่ไม่มี .glb คู่แล้ว (โมเดลถูกเปลี่ยนหรือลบ)
  const wanted = new Set(products.map((p) => usdzPathFor(p.model_path)))
  const orphans = [...have].filter((f) => !wanted.has(f))
  if (orphans.length && !dryRun) {
    await supabase.storage.from('models').remove(orphans)
    console.log(`ลบไฟล์ .usdz ที่ไม่ใช้แล้ว ${orphans.length} ไฟล์`)
  }
  console.log('เสร็จแล้ว')
} finally {
  await browser.close()
  await vite.close()
  await supabase.auth.signOut()
}
