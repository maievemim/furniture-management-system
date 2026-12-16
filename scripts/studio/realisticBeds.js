// เตียงแบบสมจริงสำหรับสินค้าตัวอย่างชุดมินิมอล (Poly Haven ไม่มีเตียงมินิมอล จึงปั้นเองด้วย three.js)
// ใช้กับ scripts/generate-minimal-products.mjs (รันในเบราว์เซอร์ผ่าน Vite) ไม่ได้ใช้ในหน้าเว็บ
// หน่วยเมตร, ก้นโมเดลอยู่ที่ y = 0, กึ่งกลาง x = z = 0, หัวเตียงอยู่ด้าน -Z (ด้านหน้า/ปลายเตียงหัน +Z)
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// สุ่มแบบกำหนด seed ให้ได้รูปเดิมทุกครั้ง
export function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
}

// noise เรียบ ๆ จากผลรวมคลื่น sin ใช้ทำรอยยับของผ้า
export function wrinkle(x, z, seed = 1) {
  const r = rng(seed * 97 + 13)
  let v = 0
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2
    const f = 4 + r() * 14
    const ph = r() * 10
    v += Math.sin((x * Math.cos(a) + z * Math.sin(a)) * f + ph) / (f * 0.35)
  }
  return v
}

// ลายทอผ้า/ลายไม้บน canvas → texture (GLTFExporter ส่งออกเป็นรูปในไฟล์ .glb)
const texCache = {}
export function fabricTexture(hex, seed = 3, strength = 0.07) {
  if (texCache[hex]) return texCache[hex]
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = hex
  g.fillRect(0, 0, 512, 512)
  const r = rng(seed)
  const img = g.getImageData(0, 0, 256, 256)
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const weave = ((x % 4 < 2) ^ (y % 4 < 2) ? 1 : -1) * 0.5 + (r() - 0.5) * 1.6
      const k = 1 + weave * strength
      const i = (y * 256 + x) * 4
      img.data[i] = Math.min(255, img.data[i] * k)
      img.data[i + 1] = Math.min(255, img.data[i + 1] * k)
      img.data[i + 2] = Math.min(255, img.data[i + 2] * k)
    }
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(6, 6)
  texCache[hex] = t
  return t
}

export function woodTexture(hex, seed = 7, vertical = false) {
  const key = 'wood' + hex + (vertical ? 'v' : '')
  if (texCache[key]) return texCache[key]
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  g.fillStyle = hex
  g.fillRect(0, 0, 512, 512)
  const r = rng(seed)
  if (vertical) { g.translate(512, 0); g.rotate(Math.PI / 2) }
  for (let i = 0; i < 160; i++) {
    const y = r() * 512
    g.strokeStyle = r() < 0.6 ? `rgba(60,35,15,${0.05 + r() * 0.1})` : `rgba(255,240,220,${0.04 + r() * 0.06})`
    g.lineWidth = 0.5 + r() * 2.5
    g.beginPath()
    g.moveTo(0, y)
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin((x / 512) * Math.PI * (1 + r() * 2) + i) * 4)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  texCache[key] = t
  return t
}

export const fabric = (hex, seed, rough = 0.95) =>
  new THREE.MeshStandardMaterial({ name: 'ผ้า', color: 0xffffff, map: fabricTexture(hex, seed), roughness: rough })
export const wood = (hex, vertical = false, rough = 0.55) =>
  new THREE.MeshStandardMaterial({ name: 'ไม้', color: 0xffffff, map: woodTexture(hex, 7, vertical), roughness: rough })

export function mesh(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  return m
}

// กล่องมุมมนที่ "พอง" ตรงกลางด้านบน (เบาะ/หมอน)
export function puffy(w, h, d, radius, puff, mat, seed = 1) {
  const geo = new RoundedBoxGeometry(w, h, d, 4, radius)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const fx = 1 - (2 * x / w) ** 2, fz = 1 - (2 * z / d) ** 2
    const bulge = Math.max(0, fx) * Math.max(0, fz)
    p.setY(i, y + Math.sign(y) * puff * bulge + wrinkle(x, z, seed) * 0.002)
  }
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, mat)
}

// ผ้านวม: แผ่นหนาคลุมที่นอน มีรอยยับ และห้อยลงสองข้าง + ปลายเตียง
export function duvet(W, L, top, drop, mat, seed) {
  const seg = 48 // ละเอียดพอให้เห็นรอยยับ แต่ไฟล์ .usdz (AR บน iPhone) ไม่เกิน 5 MB
  const geo = new THREE.PlaneGeometry(W + drop * 2, L + drop, seg, seg)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i) // -(L+drop)/2 .. +(L+drop)/2 · ปลายเตียงที่ +z
    const nz0 = z + drop / 2 // หัวผ้าอยู่ที่ -L/2 ส่วนปลายยาวเกินไปอีก drop เพื่อห้อยลง
    const R = 0.035 // รัศมีขอบที่พับลง
    const arc = (R * Math.PI) / 2
    // พับลงแบบโค้งมน: ระยะที่เกินขอบ (o) → ระยะยื่นออกด้านข้าง และระยะที่ลดลง
    const bend = (o) => (o <= 0 ? [o, 0] : o < arc ? [R * Math.sin(o / R), R * (1 - Math.cos(o / R))] : [R, R + (o - arc)])
    const ox = Math.abs(x) - W / 2
    const oz = nz0 - L / 2
    const [sx, dyx] = bend(ox)
    const [sz, dyz] = bend(oz)
    let nx = ox > 0 ? Math.sign(x) * (W / 2 + sx) : x
    let nz = oz > 0 ? L / 2 + sz : nz0
    // รอยยับและความพองเฉพาะผิวด้านบน ค่อย ๆ หายไปใกล้ขอบ ส่วนที่ห้อยลงมีรอยยับเล็กน้อยในแนวนอน
    const edge = Math.min(1, Math.max(0, Math.min(-ox, -oz) / 0.12))
    const w = wrinkle(x, z, seed)
    let y = top - dyx - dyz + (w * 0.014 + 0.02) * edge
    const sway = 0.004 + Math.max(-1, Math.min(1, w)) * 0.003
    if (ox > arc) nx += Math.sign(x) * sway
    if (oz > arc) nz += sway
    p.setXYZ(i, nx, y, nz)
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, mat)
  m.material.side = THREE.DoubleSide
  return m
}

// spec: { W, L, H, frame, frameWood, headboard, duvet, throwColor, pillows, seed }
export function buildRealisticBed(spec) {
  const { W, L, H, seed = 1 } = spec
  const g = new THREE.Group()
  const legH = 0.12
  const baseTop = 0.36
  const headT = 0.09
  const frameMat = spec.frameWood ? wood(spec.frame) : fabric(spec.frame, seed + 1, 0.9)
  const legMat = wood(spec.legColor ?? '#6e4b33')

  // ขาไม้เรียว 4 ขา
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = mesh(new THREE.CylinderGeometry(0.022, 0.016, legH, 24), legMat, sx * (W / 2 - 0.08), legH / 2, sz * (L / 2 - 0.08))
    g.add(leg)
  }
  // ฐานเตียง (บุผ้าหรือไม้) มุมมน
  g.add(mesh(new RoundedBoxGeometry(W, baseTop - legH, L - headT, 3, 0.02), frameMat, 0, (legH + baseTop) / 2, headT / 2))

  // หัวเตียงบุผ้าแบบร่องแนวตั้ง
  const headMat = fabric(spec.headboard, seed + 2, 0.9)
  const ribs = Math.max(6, Math.round(W / 0.17))
  const rw = W / ribs
  for (let i = 0; i < ribs; i++) {
    const rib = new RoundedBoxGeometry(rw - 0.004, H - legH, headT, 3, Math.min(0.035, rw / 2.2))
    g.add(mesh(rib, headMat, -W / 2 + rw * (i + 0.5), legH + (H - legH) / 2, -L / 2 + headT / 2))
  }

  addBedding(g, { W, L, baseTop, headT, duvet: spec.duvet, throwColor: spec.throwColor, pillows: spec.pillows, seed })

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  return g
}

// ที่นอน + ผ้านวม + ผ้าคลุม + หมอน วางบนฐานเตียงที่สูง baseTop · หัวเตียงหนา headT อยู่ด้าน -Z
// ใช้ร่วมกับเตียงแบบอื่นใน realisticFurniture.js
export function addBedding(g, { W, L, baseTop, headT, mattressT = 0.22, drop = 0.2, duvet: duvetColor, throwColor, pillows, seed = 1 }) {
  const spec = { duvet: duvetColor, throwColor, pillows }
  // ที่นอน
  const matTop = baseTop + mattressT
  const mattress = puffy(W - 0.04, mattressT, L - headT - 0.04, 0.06, 0.008, fabric('#f3f0ea', seed + 3, 0.98), seed)
  mattress.position.set(0, baseTop + mattressT / 2, headT / 2)
  g.add(mattress)

  // ผ้านวม คลุมตั้งแต่ใต้หมอนถึงปลายเตียง
  const dl = (L - headT) * 0.74
  const dv = duvet(W - 0.04, dl, matTop + 0.03, drop, fabric(spec.duvet, seed + 4, 0.97), seed)
  dv.position.z = L / 2 - 0.02 - dl / 2
  g.add(dv)
  // ขอบผ้านวมพับตรงหัว (ม้วนนุ่ม ๆ)
  const fold = puffy(W + 0.02, 0.07, 0.16, 0.035, 0.01, fabric(spec.duvet, seed + 5, 0.97), seed + 9)
  fold.position.set(0, matTop + 0.055, L / 2 - 0.02 - dl)
  g.add(fold)

  // ผ้าคลุมปลายเตียง
  if (spec.throwColor) {
    const th = duvet(W + 0.05, 0.45, matTop + 0.075, drop + 0.02, fabric(spec.throwColor, seed + 6, 0.98), seed + 3)
    th.position.z = L / 2 - 0.01 - 0.225
    g.add(th)
  }

  // หมอน
  const n = spec.pillows ?? (W >= 1.2 ? 2 : 1)
  const pw = Math.min(0.7, (W - 0.12) / n - 0.04)
  for (let i = 0; i < n; i++) {
    const cx = n === 1 ? 0 : (i - (n - 1) / 2) * (pw + 0.05)
    const pillow = puffy(pw, 0.1, 0.42, 0.05, 0.035, fabric('#fbf9f5', seed + 7 + i, 0.98), seed + i * 5)
    pillow.position.set(cx, matTop + 0.09, -L / 2 + headT + 0.26)
    pillow.rotation.x = -0.32
    g.add(pillow)
  }
  // หมอนอิงสีเดียวกับผ้าคลุม
  if (spec.throwColor) {
    const cushion = puffy(0.45, 0.1, 0.36, 0.05, 0.05, fabric(spec.throwColor, seed + 11, 0.98), seed + 4)
    cushion.position.set(0, matTop + 0.16, -L / 2 + headT + 0.46)
    cushion.rotation.x = -0.6
    g.add(cushion)
  }

}
