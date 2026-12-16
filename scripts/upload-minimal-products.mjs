// อัปโหลดสินค้าชุดมินิมอล (scripts/minimal-products.mjs) ขึ้น bucket "models" แล้วเพิ่ม/อัปเดตในตาราง products
// ต้องสร้างไฟล์ก่อน: generate-minimal-products.mjs → render-studio-thumbs.mjs --dir assets/minimal
// ขนาดสินค้าใช้ค่าที่วัดจากโมเดลจริง (assets/minimal/dims.json) · SKU ใน REMOVED_SKUS จะถูกลบพร้อมไฟล์
// วิธีรัน:  node --env-file=.env.local scripts/upload-minimal-products.mjs
// ต้องมีใน .env.local: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
// ข้อมูล AI ค้นหาด้วยรูป (embedding) จะถูกล้าง ให้เปิดหน้าจัดการสินค้าในแอดมินเพื่อสร้างใหม่
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { MINIMAL_PRODUCTS, REMOVED_SKUS } from './minimal-products.mjs'

const dims = JSON.parse(readFileSync('assets/minimal/dims.json', 'utf8'))

const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
if (!VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('ขาดค่าใน .env.local: ต้องมี VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_EMAIL, ADMIN_PASSWORD')
  process.exit(1)
}

const MAX_GLB_BYTES = 5 * 1024 * 1024
const supabase = createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
const { error: loginError } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
if (loginError) {
  console.error('ล็อกอินแอดมินไม่สำเร็จ:', loginError.message)
  process.exit(1)
}

// ชื่อไฟล์ใน Storage มี hash ของเนื้อไฟล์ต่อท้าย: ไฟล์เปลี่ยน → ชื่อเปลี่ยน จึงไม่ติดแคชของเบราว์เซอร์/CDN
const hashed = (folder, key, localPath, ext) =>
  `${folder}/${key}-${createHash('sha1').update(readFileSync(localPath)).digest('hex').slice(0, 8)}.${ext}`

async function upload(localPath, storagePath, contentType) {
  const { error } = await supabase.storage
    .from('models')
    .upload(storagePath, readFileSync(localPath), { contentType, upsert: true })
  if (error) throw new Error(`อัปโหลด ${storagePath} ไม่สำเร็จ: ${error.message}`)
}

try {
  for (const { source, ...rest } of MINIMAL_PRODUCTS) {
    if (!dims[rest.sku]) throw new Error(`ไม่มีขนาดของ ${rest.sku} ใน dims.json ให้รัน generate-minimal-products.mjs ก่อน`)
    const p = { ...rest, ...dims[rest.sku] }
    const key = p.sku.toLowerCase()
    const glb = `assets/minimal/${key}.glb`
    const size = statSync(glb).size
    if (size > MAX_GLB_BYTES) throw new Error(`${glb} ใหญ่เกิน 5 MB`)

    const thumb = `assets/minimal/${key}.webp`
    const modelPath = hashed('glb', key, glb, 'glb')
    const thumbPath = hashed('thumbs', key, thumb, 'webp')
    const { data: old } = await supabase.from('products').select('model_path, thumbnail_url').eq('sku', p.sku).maybeSingle()
    await upload(glb, modelPath, 'model/gltf-binary')
    await upload(thumb, thumbPath, 'image/webp')

    const row = { ...p, model_path: modelPath, thumbnail_url: thumbPath, embedding: null }
    let { error } = await supabase.from('products').upsert(row, { onConflict: 'sku' })
    if (error?.code === 'PGRST204') {
      // ฐานข้อมูลยังไม่ได้รัน schema.sql รุ่นที่มีคอลัมน์ category
      const { category, ...rest } = row
      ;({ error } = await supabase.from('products').upsert(rest, { onConflict: 'sku' }))
    }
    if (error) throw new Error(`บันทึก ${p.sku} ไม่สำเร็จ: ${error.message}`)
    // ลบไฟล์รุ่นก่อนที่ไม่ใช้แล้ว
    const stale = [old?.model_path, old?.thumbnail_url].filter((x) => x && x !== modelPath && x !== thumbPath)
    if (stale.length) await supabase.storage.from('models').remove(stale)
    console.log(`✓ ${p.sku} ${p.name} (${(size / 1024).toFixed(0)} KB)`)
  }
  for (const sku of REMOVED_SKUS) {
    const { data, error } = await supabase.from('products').delete().eq('sku', sku).select('model_path, thumbnail_url')
    if (error) throw new Error(`ลบ ${sku} ไม่สำเร็จ (อาจถูกวางในห้องที่บันทึกไว้): ${error.message}`)
    for (const row of data) await supabase.storage.from('models').remove([row.model_path, row.thumbnail_url].filter(Boolean))
    if (data.length) console.log(`✗ ลบ ${sku}`)
  }
  console.log('เสร็จแล้ว')
} finally {
  await supabase.auth.signOut()
}
