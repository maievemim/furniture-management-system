// ตัดสินผลค้นหาด้วยรูป: รูปของลูกค้าเป็นเฟอร์นิเจอร์ประเภทไหน แล้วเลือกสินค้าที่คล้ายที่สุดในประเภทนั้นชิ้นเดียว
// (ไม่เรียกฐานข้อมูล จึงทดสอบได้โดยตรง) ใช้ 2 อย่างรวมกัน:
//  1) zero-shot: เทียบรูปกับข้อความบรรยายประเภท ("a photo of a chair" ฯลฯ) ใน categoryEmbeddings.json
//  2) เพื่อนบ้านใกล้สุด: รูปคล้ายสินค้าในร้านประเภทไหนที่สุด
// ทดสอบกับสินค้า 23 ชิ้นแบบตัดชิ้นนั้นออก (จำลองของที่ร้านไม่มี) ถูก 20/23 · ถ้าเป็นของที่ร้านมีอยู่จริง แม่นกว่านี้มาก
import { categoryOf } from './categories.js'

export const FURNITURE_KEYS = ['table', 'chair', 'sofa', 'bed', 'storage']
const ZERO_SHOT_WEIGHT = 0.5
const ZERO_SHOT_SCALE = 100 // logit scale ของ CLIP
const NEIGHBOR_SCALE = 50

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
function softmax(entries, scale) {
  const m = Math.max(...entries.map(([, v]) => v))
  const ex = entries.map(([k, v]) => [k, Math.exp((v - m) * scale)])
  const z = ex.reduce((a, [, v]) => a + v, 0)
  return Object.fromEntries(ex.map(([k, v]) => [k, v / z]))
}

// vec: เวกเตอร์รูปของลูกค้า (normalize แล้ว) · products: [{ ...product, similarity }] ทุกชิ้นที่มีข้อมูล AI
// categoryEmbeddings: { table, chair, sofa, bed, storage, none }
// คืน { furniture: false } ถ้ารูปไม่ใช่เฟอร์นิเจอร์ หรือ { furniture: true, category, confidence, best }
export function decideMatch(vec, products, categoryEmbeddings) {
  const zs = softmax(Object.entries(categoryEmbeddings).map(([k, c]) => [k, dot(c, vec)]), ZERO_SHOT_SCALE)
  const top = Object.entries(zs).sort((a, b) => b[1] - a[1])[0][0]
  if (top === 'none') return { furniture: false }

  const bestSim = (key) => Math.max(-1, ...products.filter((p) => categoryOf(p) === key).map((p) => p.similarity))
  const nn = softmax(FURNITURE_KEYS.map((k) => [k, bestSim(k)]), NEIGHBOR_SCALE)
  const scored = FURNITURE_KEYS
    .filter((k) => products.some((p) => categoryOf(p) === k)) // ร้านต้องมีสินค้าประเภทนั้น
    .map((k) => [k, ZERO_SHOT_WEIGHT * (zs[k] ?? 0) + (1 - ZERO_SHOT_WEIGHT) * nn[k]])
    .sort((a, b) => b[1] - a[1])
  if (scored.length === 0) return { furniture: true, category: null, confidence: 0, best: null }
  const [category, confidence] = scored[0]
  const best = products
    .filter((p) => categoryOf(p) === category)
    .sort((a, b) => b.similarity - a.similarity)[0]
  return { furniture: true, category, confidence, best }
}
