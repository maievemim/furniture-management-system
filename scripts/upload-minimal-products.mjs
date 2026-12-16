// อัปโหลดสินค้าชุดมินิมอล (scripts/minimal-products.mjs) ขึ้น bucket "models" แล้วเพิ่ม/อัปเดตในตาราง products
// ต้องสร้างไฟล์ก่อน: generate-minimal-products.mjs → render-studio-thumbs.mjs --dir assets/minimal
// วิธีรัน:  node --env-file=.env.local scripts/upload-minimal-products.mjs
// ต้องมีใน .env.local: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
// ข้อมูล AI ค้นหาด้วยรูป (embedding) จะถูกล้าง ให้เปิดหน้าจัดการสินค้าในแอดมินเพื่อสร้างใหม่
import { readFileSync, statSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { MINIMAL_PRODUCTS } from './minimal-products.mjs'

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

async function upload(localPath, storagePath, contentType) {
  const { error } = await supabase.storage
    .from('models')
    .upload(storagePath, readFileSync(localPath), { contentType, upsert: true })
  if (error) throw new Error(`อัปโหลด ${storagePath} ไม่สำเร็จ: ${error.message}`)
}

try {
  for (const { template, options, colors, ...p } of MINIMAL_PRODUCTS) {
    const key = p.sku.toLowerCase()
    const glb = `assets/minimal/${key}.glb`
    const size = statSync(glb).size
    if (size > MAX_GLB_BYTES) throw new Error(`${glb} ใหญ่เกิน 5 MB`)

    await upload(glb, `glb/${key}.glb`, 'model/gltf-binary')
    await upload(`assets/minimal/${key}.webp`, `thumbs/${key}-studio.webp`, 'image/webp')

    const { error } = await supabase
      .from('products')
      .upsert(
        { ...p, model_path: `glb/${key}.glb`, thumbnail_url: `thumbs/${key}-studio.webp`, embedding: null },
        { onConflict: 'sku' },
      )
    if (error) throw new Error(`บันทึก ${p.sku} ไม่สำเร็จ: ${error.message}`)
    console.log(`✓ ${p.sku} ${p.name} (${(size / 1024).toFixed(0)} KB)`)
  }
  console.log('เสร็จแล้ว')
} finally {
  await supabase.auth.signOut()
}
