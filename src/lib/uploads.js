import { supabase } from './supabase.js'

export const MAX_GLB_BYTES = 5 * 1024 * 1024
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1)

// ส่วนขยายที่แอป AR ของมือถือเปิดไม่ได้ (Scene Viewer บน Android อ่าน texture ได้แค่ PNG/JPEG)
// ถ้าไฟล์ "ต้องใช้" ส่วนขยายเหล่านี้ กล้อง AR จะเปิดแต่ไม่มีโมเดล
const AR_UNSUPPORTED = {
  EXT_texture_webp: 'texture แบบ WebP',
  EXT_texture_avif: 'texture แบบ AVIF',
  KHR_texture_basisu: 'texture แบบ KTX2',
  EXT_meshopt_compression: 'การบีบแบบ meshopt',
}

// ตรวจไฟล์โมเดลก่อนอัปโหลด: นามสกุล .glb, ขนาดไม่เกิน 5 MB, 4 ไบต์แรกต้องเป็น "glTF"
// และต้องไม่ใช้ส่วนขยายที่ AR บนมือถือเปิดไม่ได้
export async function validateGlb(file) {
  if (!file) return null
  if (!/\.glb$/i.test(file.name)) return 'ไฟล์โมเดลต้องเป็นนามสกุล .glb เท่านั้น'
  if (file.size > MAX_GLB_BYTES) return `ไฟล์โมเดลใหญ่เกิน 5 MB (ไฟล์นี้ ${mb(file.size)} MB) กรุณาบีบไฟล์ด้วย gltf-transform ก่อน`
  const head = new DataView(await file.slice(0, 20).arrayBuffer())
  if (head.byteLength < 20) return 'ไฟล์นี้ไม่ใช่ไฟล์ .glb ที่ถูกต้อง'
  const magic = String.fromCharCode(...new Uint8Array(head.buffer, 0, 4))
  if (magic !== 'glTF') return 'ไฟล์นี้ไม่ใช่ไฟล์ .glb ที่ถูกต้อง'
  try {
    const jsonLength = head.getUint32(12, true)
    const json = JSON.parse(await file.slice(20, 20 + jsonLength).text())
    const bad = (json.extensionsRequired ?? []).filter((e) => AR_UNSUPPORTED[e])
    if (bad.length) {
      return `ไฟล์นี้ใช้${bad.map((e) => AR_UNSUPPORTED[e]).join(' และ ')} ซึ่งดู AR บนมือถือไม่ได้ ` +
        'กรุณาบีบไฟล์ใหม่ด้วยคำสั่ง gltf-transform jpeg (ดู docs/model-credits.md)'
    }
  } catch {
    return 'ไฟล์นี้ไม่ใช่ไฟล์ .glb ที่ถูกต้อง'
  }
  return null
}

export function validateImage(file) {
  if (!file) return null
  if (!IMAGE_TYPES.includes(file.type)) return 'รูปสินค้าต้องเป็น .jpg, .png หรือ .webp'
  if (file.size > MAX_IMAGE_BYTES) return `รูปสินค้าใหญ่เกิน 2 MB (ไฟล์นี้ ${mb(file.size)} MB)`
  return null
}

// อัปโหลดขึ้น bucket models โดยตั้งชื่อไฟล์ใหม่ทุกครั้ง (กัน browser แคชไฟล์เก่า)
export async function uploadToModels(folder, sku, file) {
  const ext = file.name.split('.').pop().toLowerCase()
  const path = `${folder}/${sku.toLowerCase().replace(/[^a-z0-9-]/g, '-')}-${Date.now()}.${ext}`
  const contentType = ext === 'glb' ? 'model/gltf-binary' : file.type
  const { error } = await supabase.storage.from('models').upload(path, file, { contentType, upsert: false })
  if (error) {
    console.error(error)
    throw new Error('อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
  return path
}

// อัปโหลดไปที่ path ที่กำหนดเอง (เช่น usdz/<ชื่อเดียวกับ .glb>.usdz)
export async function uploadAt(path, blob, contentType) {
  const { error } = await supabase.storage.from('models').upload(path, blob, { contentType, upsert: true })
  if (error) {
    console.error(error)
    throw new Error('อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
  return path
}

// ลบไฟล์เก่าแบบไม่บังคับ (ถ้าลบไม่ได้ก็ไม่ทำให้การบันทึกล้มเหลว)
export async function removeFromModels(paths) {
  const list = paths.filter((p) => p && !/^https?:\/\//.test(p))
  if (list.length === 0) return
  const { error } = await supabase.storage.from('models').remove(list)
  if (error) console.warn('ลบไฟล์เก่าไม่สำเร็จ', error)
}
