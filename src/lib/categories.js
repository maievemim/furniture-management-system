// ประเภทสินค้า: key เก็บในคอลัมน์ products.category (ต้องตรงกับ check ใน supabase/schema.sql)
// เรียงตามลำดับที่แสดงในหน้าแคตตาล็อก
export const CATEGORIES = [
  { key: 'table', label: 'โต๊ะ' },
  { key: 'chair', label: 'เก้าอี้และสตูล' },
  { key: 'sofa', label: 'โซฟา' },
  { key: 'bed', label: 'เตียง' },
  { key: 'storage', label: 'ตู้และชั้นวาง' },
  { key: 'other', label: 'อื่น ๆ' },
]

export const categoryLabel = (key) => CATEGORIES.find((c) => c.key === key)?.label ?? 'อื่น ๆ'

// เดาประเภทจากชื่อสินค้า (กติกาเดียวกับคำสั่ง update ใน schema.sql) ใช้เมื่อยังไม่ได้เลือกประเภท
// ตรวจตามลำดับ: "โต๊ะข้าง 2 ชั้น" ต้องเป็นโต๊ะ ไม่ใช่ชั้นวาง
const RULES = [
  ['bed', /เตียง/],
  ['table', /โต๊ะ/],
  ['sofa', /โซฟา/],
  ['chair', /เก้าอี้|สตูล|อาร์มแชร์|ออตโตมัน|ม้านั่ง/],
  ['storage', /ตู้|ชั้น|ลิ้นชัก/],
]
export function guessCategory(name = '') {
  return RULES.find(([, re]) => re.test(name))?.[0] ?? 'other'
}

// ประเภทของสินค้า 1 ชิ้น (ฐานข้อมูลที่ยังไม่มีคอลัมน์ category จะเดาจากชื่อ)
// โซฟาเคยอยู่หมวด 'chair' (ก่อนแยกหมวด 16 ธ.ค.) ถ้าฐานข้อมูลยังไม่ได้รัน schema.sql ล่าสุด ให้ย้ายตามชื่อ
export const categoryOf = (p) => {
  const c = p.category ?? guessCategory(p.name)
  return c === 'chair' && guessCategory(p.name) === 'sofa' ? 'sofa' : c
}

// ตัวเลือกการเรียงในหน้าแคตตาล็อก
export const SORTS = [
  { key: 'default', label: 'แนะนำ' },
  { key: 'price-asc', label: 'ราคา: ต่ำ → สูง' },
  { key: 'price-desc', label: 'ราคา: สูง → ต่ำ' },
  { key: 'name', label: 'ชื่อ ก → ฮ' },
]

export function sortProducts(list, sort) {
  const byName = (a, b) => a.name.localeCompare(b.name, 'th')
  const arr = [...list]
  if (sort === 'price-asc') return arr.sort((a, b) => a.price - b.price || byName(a, b))
  if (sort === 'price-desc') return arr.sort((a, b) => b.price - a.price || byName(a, b))
  if (sort === 'name') return arr.sort(byName)
  return arr // แนะนำ = ลำดับจากฐานข้อมูล
}
