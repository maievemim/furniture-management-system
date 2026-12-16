// เฟอร์นิเจอร์แบบสมจริงที่ทีมปั้นเองด้วย three.js สำหรับสินค้าที่ Poly Haven ไม่มี
// (เตียงเด็ก เตียงบ้าน เตียงสองชั้น เตียงเหล็ก ตู้เสื้อผ้า โต๊ะหินอ่อนขาทอง เก้าอี้สำนักงาน เก้าอี้บุผ้าขาทอง)
// ใช้กับ scripts/generate-minimal-products.mjs (รันในเบราว์เซอร์ผ่าน Vite) ไม่ได้ใช้ในหน้าเว็บ
// หน่วยเมตร · ก้นโมเดลอยู่ที่ y = 0 กึ่งกลาง x = z = 0 · ด้านหน้าหัน +Z (เตียง: หัวเตียงอยู่ด้าน -Z)
// ลายไม้ ลายผ้า ลายหินอ่อนสร้างด้วยโค้ดทั้งหมด ไม่มีไฟล์จากแหล่งภายนอก
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { addBedding, fabric, puffy, rng, wood } from './realisticBeds.js'

// ---------- วัสดุ ----------
const texCache = {}
function canvasTexture(key, size, draw, repeat = 1) {
  if (texCache[key]) return texCache[key]
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  texCache[key] = t
  return t
}

// หินอ่อน: พื้นเป็นปุยเมฆจาง ๆ + เส้นลายหลายชั้น (เส้นฟุ้งกว้าง + เส้นคมบาง)
function marbleTexture(base, vein, seed = 3) {
  return canvasTexture(`marble${base}${vein}${seed}`, 1024, (g, n) => {
    const r = rng(seed)
    g.fillStyle = base
    g.fillRect(0, 0, n, n)
    for (let i = 0; i < 60; i++) {
      const x = r() * n, y = r() * n, rad = 80 + r() * 260
      const grd = g.createRadialGradient(x, y, 0, x, y, rad)
      grd.addColorStop(0, `${vein}${r() < 0.5 ? '10' : '08'}`)
      grd.addColorStop(1, `${vein}00`)
      g.fillStyle = grd
      g.fillRect(0, 0, n, n)
    }
    const veinPath = (width, alpha, blur) => {
      g.filter = blur ? `blur(${blur}px)` : 'none'
      g.strokeStyle = vein + alpha
      g.lineWidth = width
      let x = r() * n, y = -20
      const dir = (r() - 0.5) * 1.2
      g.beginPath()
      g.moveTo(x, y)
      while (y < n + 20) {
        x += Math.sin(y / (40 + r() * 60)) * 6 + dir * 6 + (r() - 0.5) * 10
        y += 6 + r() * 6
        g.lineTo(x, y)
        // แตกกิ่งเล็ก ๆ
        if (r() < 0.02) {
          g.moveTo(x, y)
          g.lineTo(x + (r() - 0.5) * 120, y + 40 + r() * 80)
          g.moveTo(x, y)
        }
      }
      g.stroke()
    }
    for (let i = 0; i < 7; i++) veinPath(10 + r() * 18, '22', 8)
    for (let i = 0; i < 12; i++) veinPath(1 + r() * 2.5, '99', 0.6)
    for (let i = 0; i < 10; i++) veinPath(0.6, 'cc', 0)
    g.filter = 'none'
  })
}

// ผ้าลายจุด (ชุดเครื่องนอนเด็ก)
function dotsTexture(base, dot, seed = 5) {
  return canvasTexture(`dots${base}${dot}`, 256, (g, n) => {
    const r = rng(seed)
    g.fillStyle = base
    g.fillRect(0, 0, n, n)
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = r() < 0.5 ? dot : `${dot}99`
      g.beginPath()
      g.arc(x * 64 + 16 + (y % 2) * 32, y * 64 + 32, 7, 0, Math.PI * 2)
      g.fill()
    }
  }, 5)
}

// ตาข่ายพนักพิงเก้าอี้สำนักงาน
function meshTexture(hex) {
  return canvasTexture(`mesh${hex}`, 256, (g, n) => {
    g.fillStyle = '#0c0c0c'
    g.fillRect(0, 0, n, n)
    g.strokeStyle = hex
    g.lineWidth = 2.2
    for (let i = -n; i < n * 2; i += 8) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + n, n); g.stroke()
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i - n, n); g.stroke()
    }
  }, 4)
}

const std = (name, o) => new THREE.MeshStandardMaterial({ name, ...o })
const marble = (base, vein, seed) => std('หินอ่อน', { color: 0xffffff, map: marbleTexture(base, vein, seed), roughness: 0.18 })
const gold = () => std('สแตนเลสสีทอง', { color: '#d6b46c', metalness: 1, roughness: 0.22 })
const chrome = () => std('โครเมียม', { color: '#e4e6e8', metalness: 1, roughness: 0.12 })
const steel = (hex, rough = 0.5) => std('เหล็กพ่นสี', { color: hex, metalness: 0.55, roughness: rough })
const plastic = (hex, rough = 0.45) => std('พลาสติก', { color: hex, roughness: rough })
const lacquer = (hex) => std('สีพ่น', { color: hex, roughness: 0.32 })
const dotted = (base, dot) => std('ผ้าลายจุด', { color: 0xffffff, map: dotsTexture(base, dot), roughness: 0.96 })
const velvet = (hex, seed) => fabric(hex, seed, 1)

// ---------- ชิ้นส่วน ----------
function box(w, h, d, mat, x, y, z, radius = 0.004) {
  const r = Math.min(radius, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.max(r, 1e-4)), mat)
  m.position.set(x, y, z)
  return m
}

// ท่อ/แท่งกลมระหว่างจุด a กับ b
function rod(a, b, radius, mat, radial = 16) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
  const len = A.distanceTo(B)
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, radial), mat)
  m.position.copy(A).add(B).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())
  return m
}

// ไม้แปรรูปสี่เหลี่ยมระหว่างจุด a กับ b (หน้าตัด w × d)
function beam(a, b, w, d, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
  const len = A.distanceTo(B)
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, len, d, 2, Math.min(w, d) * 0.25), mat)
  m.position.copy(A).add(B).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())
  return m
}

function finish(g) {
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  return g
}

// ---------- เตียงเด็กไม้ซี่ (มีล้อ) ----------
// spec: { W (ยาว แกน X), D, H, wood, sheet, dot, blanket, seed }
function crib(s) {
  const { W = 1.26, D = 0.68, H = 1.0, seed = 1 } = s
  const g = new THREE.Group()
  const w = wood(s.wood, true, 0.5)
  const wh = 0.07 // ความสูงล้อ
  const post = 0.048
  const deck = 0.34, top = H - 0.06
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (W / 2 - post / 2), z = sz * (D / 2 - post / 2)
    g.add(box(post, H - wh - 0.035, post, w, x, wh + (H - wh - 0.035) / 2, z, 0.008))
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.028, 24, 16), w)
    ball.position.set(x, H - 0.028, z)
    g.add(ball)
    // ล้อ
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 24), plastic('#e9e6e1', 0.35))
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(x, 0.03, z)
    g.add(wheel)
    g.add(box(0.03, 0.02, 0.03, steel('#bfc3c7', 0.3), x, wh - 0.01, z, 0.004))
  }
  // ราวบน/ล่าง 4 ด้าน
  for (const y of [deck, top]) {
    for (const sz of [-1, 1]) g.add(box(W - post * 2, 0.04, 0.034, w, 0, y, sz * (D / 2 - post / 2), 0.008))
    for (const sx of [-1, 1]) g.add(box(0.034, 0.04, D - post * 2, w, sx * (W / 2 - post / 2), y, 0, 0.008))
  }
  // ซี่ไม้
  const slat = (x, z) => g.add(rod([x, deck + 0.02, z], [x, top - 0.02, z], 0.011, w, 12))
  const nx = Math.floor((W - post * 2) / 0.068)
  for (let i = 1; i < nx; i++) for (const sz of [-1, 1]) slat(-W / 2 + post + ((W - post * 2) * i) / nx, sz * (D / 2 - post / 2))
  const nz = Math.floor((D - post * 2) / 0.068)
  for (let i = 1; i < nz; i++) for (const sx of [-1, 1]) slat(sx * (W / 2 - post / 2), -D / 2 + post + ((D - post * 2) * i) / nz)
  // แผ่นรองที่นอน + ที่นอนลายจุด
  const iw = W - post * 2, id = D - post * 2
  g.add(box(iw, 0.018, id, w, 0, deck + 0.03, 0))
  const mattress = puffy(iw - 0.01, 0.1, id - 0.01, 0.035, 0.006, dotted(s.sheet, s.dot), seed)
  mattress.position.set(0, deck + 0.09, 0)
  g.add(mattress)
  // กันชนรอบด้านหลังและหัวท้าย (ด้านหน้าเปิดให้เห็นซี่ไม้)
  const bumperMat = dotted(s.sheet, s.dot)
  const by = deck + 0.14 + 0.11
  const back = puffy(iw - 0.02, 0.22, 0.035, 0.015, 0.012, bumperMat, seed + 2)
  back.position.set(0, by, -id / 2 + 0.02)
  g.add(back)
  for (const sx of [-1, 1]) {
    const end = puffy(0.035, 0.22, id - 0.06, 0.015, 0.012, bumperMat, seed + 3)
    end.position.set(sx * (iw / 2 - 0.02), by, 0.01)
    g.add(end)
  }
  // หมอนเด็ก + ผ้าห่มพับ
  const pillow = puffy(0.32, 0.06, 0.22, 0.03, 0.02, fabric('#fbf9f5', seed + 5, 0.98), seed)
  pillow.position.set(-iw / 2 + 0.24, deck + 0.17, -0.06)
  g.add(pillow)
  const blanket = puffy(0.4, 0.05, 0.36, 0.02, 0.01, fabric(s.blanket, seed + 6, 0.98), seed + 7)
  blanket.position.set(iw / 2 - 0.3, deck + 0.165, 0.05)
  blanket.rotation.y = 0.12
  g.add(blanket)
  return finish(g)
}

// ---------- เตียงบ้านไม้ (Montessori ตั้งพื้น) ----------
// spec: { W, L, H (ยอดหลังคา), wallH, wood, duvet, throwColor, seed }
function houseBed(s) {
  const { W = 1.04, L = 2.06, H = 1.72, wallH = 1.3, seed = 1 } = s
  const g = new THREE.Group()
  const w = wood(s.wood, true, 0.55)
  const p = 0.05
  const xs = W / 2 - p / 2, zs = L / 2 - p / 2
  // เสามุม + คานบนตามยาว
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(p, wallH, p, w, sx * xs, wallH / 2, sz * zs, 0.008))
  for (const sx of [-1, 1]) g.add(box(p, p, L, w, sx * xs, wallH - p / 2, 0, 0.008))
  // หลังคาจั่ว: จันทันหัว/ท้าย + อกไก่
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) g.add(beam([sx * xs, wallH - 0.01, sz * zs], [0, H - p / 2, sz * zs], p, p, w))
  }
  g.add(box(p, p, L, w, 0, H - p / 2, 0, 0.008))
  // กรอบฐานเตี้ย ๆ รอบที่นอน
  const baseH = 0.2
  for (const sz of [-1, 1]) g.add(box(W - p * 2, baseH - 0.03, 0.03, w, 0, 0.03 + (baseH - 0.03) / 2, sz * (L / 2 - 0.015), 0.006))
  for (const sx of [-1, 1]) g.add(box(0.03, baseH - 0.03, L - p * 2, w, sx * (W / 2 - 0.015), 0.03 + (baseH - 0.03) / 2, 0, 0.006))
  // ราวกันตก: ด้าน -X ยาวตลอด ด้าน +X เว้นช่องกลางให้ขึ้นลง
  const ry = 0.42
  g.add(box(0.04, 0.05, L - p * 2, w, -xs, ry, 0, 0.008))
  for (const sz of [-1, 1]) g.add(box(0.04, 0.05, 0.5, w, xs, ry, sz * (L / 2 - p - 0.25), 0.008))
  // ราวหัว/ท้ายเตียง
  for (const sz of [-1, 1]) g.add(box(W - p * 2, 0.05, 0.04, w, 0, ry, sz * zs, 0.008))
  // แผ่นรอง + เครื่องนอน
  g.add(box(W - 0.06, 0.02, L - 0.06, w, 0, 0.05, 0))
  addBedding(g, { W: W - 0.06, L: L - 0.06, baseTop: 0.06, headT: 0.02, mattressT: 0.16, drop: 0.1,
    duvet: s.duvet, throwColor: s.throwColor, pillows: 1, seed })
  return finish(g)
}

// ---------- เตียงเหล็กสองชั้น ----------
// spec: { W, L, H, metal, duvet, duvet2, seed }
function bunkBed(s) {
  const { W = 1.0, L = 2.0, H = 1.62, seed = 1 } = s
  const g = new THREE.Group()
  const m = steel(s.metal, 0.42)
  const r = 0.022
  const xs = W / 2 - r, zs = L / 2 - r
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(rod([sx * xs, 0.015, sz * zs], [sx * xs, H - 0.01, sz * zs], r, m, 20))
    // ฝาครอบปลายเสา
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.015, 20), plastic('#1d1d1d'))
    cap.position.set(sx * xs, H - 0.0075, sz * zs)
    g.add(cap)
    const foot = cap.clone()
    foot.position.y = 0.0075
    g.add(foot)
  }
  const decks = [0.28, 1.12]
  for (const y of decks) {
    // กรอบเตียง (ท่อเหลี่ยม) + แผ่นรอง
    for (const sx of [-1, 1]) g.add(box(0.03, 0.06, L - r * 2, m, sx * xs, y, 0, 0.004))
    for (const sz of [-1, 1]) g.add(box(W - r * 2, 0.06, 0.03, m, 0, y, sz * zs, 0.004))
    for (let i = 0; i < 9; i++) g.add(box(W - r * 2, 0.02, 0.05, m, 0, y + 0.02, -L / 2 + 0.2 + (i * (L - 0.4)) / 8, 0.004))
  }
  // หัว/ท้ายเตียง: ราวนอน + ซี่ตั้ง
  for (const sz of [-1, 1]) {
    for (const y of [0.6, H - 0.05]) g.add(rod([-xs, y, sz * zs], [xs, y, sz * zs], 0.014, m))
    for (const [y0, y1] of [[decks[0], 0.6], [decks[1], H - 0.05]]) {
      for (let i = 1; i < 6; i++) {
        const x = -xs + (2 * xs * i) / 6
        g.add(rod([x, y0, sz * zs], [x, y1, sz * zs], 0.008, m, 10))
      }
    }
  }
  // ราวกันตกชั้นบน: ด้าน -X ยาวตลอด ด้าน +X เว้นช่องบันไดที่ปลายเตียง
  const gy = decks[1] + 0.32
  g.add(rod([-xs, gy, -zs], [-xs, gy, zs], 0.014, m))
  g.add(rod([xs, gy, -zs], [xs, gy, zs - 0.52], 0.014, m))
  g.add(rod([xs, decks[1], zs - 0.52], [xs, gy, zs - 0.52], 0.012, m))
  // บันได
  const lx = xs + 0.03
  const z0 = zs - 0.5, z1 = zs - 0.1
  for (const z of [z0, z1]) g.add(rod([lx, 0.015, z], [lx, gy, z], 0.016, m))
  for (let y = 0.3; y < gy - 0.1; y += 0.27) g.add(box(0.05, 0.022, z1 - z0, m, lx, y, (z0 + z1) / 2, 0.004))
  // เครื่องนอนทั้งสองชั้น
  addBedding(g, { W: W - 0.06, L: L - 0.06, baseTop: decks[0] + 0.03, headT: 0.02, mattressT: 0.14, drop: 0.05,
    duvet: s.duvet, pillows: 1, seed })
  addBedding(g, { W: W - 0.06, L: L - 0.06, baseTop: decks[1] + 0.03, headT: 0.02, mattressT: 0.14, drop: 0.05,
    duvet: s.duvet2 ?? s.duvet, pillows: 1, seed: seed + 20 })
  return finish(g)
}

// ---------- เตียงเหล็กหัวเตียงซี่ ----------
// spec: { W, L, H, metal, duvet, throwColor, seed }
function metalBed(s) {
  const { W = 1.6, L = 2.08, H = 1.05, seed = 1 } = s
  const g = new THREE.Group()
  const m = steel(s.metal, 0.38)
  const r = 0.022
  const xs = W / 2, hz = -L / 2 + r, fz = L / 2 - r
  const ends = [[hz, H, 0.42], [fz, 0.62, 0.42]]
  for (const [z, top, low] of ends) {
    for (const sx of [-1, 1]) {
      g.add(rod([sx * xs, 0, z], [sx * xs, top - 0.03, z], r, m, 20))
      const ball = new THREE.Mesh(new THREE.SphereGeometry(r * 1.35, 20, 14), m)
      ball.position.set(sx * xs, top - 0.02, z)
      g.add(ball)
    }
    // ราวบนโค้งเล็กน้อย + ราวล่าง + ซี่ตั้ง
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-xs, top - 0.07, z), new THREE.Vector3(0, top - 0.03, z), new THREE.Vector3(xs, top - 0.07, z)])
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.016, 12), m))
    g.add(rod([-xs, low, z], [xs, low, z], 0.016, m))
    const n = Math.round(W / 0.11)
    for (let i = 1; i < n; i++) {
      const x = -xs + (2 * xs * i) / n
      const yTop = curve.getPoint(i / n).y
      g.add(rod([x, low, z], [x, yTop, z], 0.008, m, 10))
    }
  }
  // โครงข้าง + แผ่นรองที่นอน
  for (const sx of [-1, 1]) g.add(box(0.03, 0.09, L - r * 2, m, sx * (xs - 0.01), 0.3, 0, 0.005))
  g.add(box(W - 0.04, 0.03, L - r * 4, m, 0, 0.33, 0, 0.004))
  addBedding(g, { W: W - 0.04, L: L - 0.06, baseTop: 0.345, headT: 0.03, mattressT: 0.22, drop: 0.2,
    duvet: s.duvet, throwColor: s.throwColor, seed })
  return finish(g)
}

// ---------- ตู้เสื้อผ้า ----------
// spec: { W, D, H, style: 'hinged' | 'slats' | 'sliding', doors, drawers, body, bodyWood, doorA, doorAWood, doorB, doorBWood, handle, seed }
function wardrobe(s) {
  const { W, D = 0.58, H = 1.95, doors = 2, drawers = 0 } = s
  const g = new THREE.Group()
  const mat = (hex, isWood) => (isWood ? wood(hex, true, 0.5) : lacquer(hex))
  const body = mat(s.body, s.bodyWood)
  const plinth = 0.07
  const t = 0.02 // ความหนาบาน
  const handleMat = s.handle === 'gold' ? gold() : s.handle === 'black' ? steel('#1b1b1b', 0.35) : steel('#c9ccd0', 0.25)
  // ตัวตู้ + ฐาน + บัวบน
  g.add(box(W, H - plinth, D - t, body, 0, plinth + (H - plinth) / 2, -t / 2, 0.006))
  g.add(box(W - 0.04, plinth, D - t - 0.05, steel('#2a2a2a', 0.6), 0, plinth / 2, -t / 2, 0.004))
  const front = D / 2 - t / 2
  const gap = 0.004
  const inner = W - 0.012
  const x0 = -inner / 2

  if (s.style === 'sliding') {
    // บานเลื่อน 2 บานซ้อนกัน บนรางอะลูมิเนียม
    const dw = inner / 2 + 0.03
    const hDoor = H - plinth - 0.05
    const yc = plinth + 0.02 + hDoor / 2
    const doorMats = [mat(s.doorA, s.doorAWood), mat(s.doorB, s.doorBWood)]
    ;[[-1, 0], [1, 1]].forEach(([sx, i]) => {
      const z = front + (i ? 0.024 : 0)
      g.add(box(dw, hDoor, t, doorMats[i], sx * (inner / 2 - dw / 2), yc, z, 0.004))
      // มือจับฝังแนวตั้ง
      g.add(box(0.016, 0.42, 0.012, handleMat, sx * (inner / 2 - dw + 0.04), yc, z + t / 2 + 0.003, 0.003))
    })
    g.add(box(W, 0.025, 0.06, steel('#b9bcc0', 0.3), 0, H - 0.0125, front + 0.012, 0.003))
    g.add(box(W, 0.015, 0.06, steel('#b9bcc0', 0.3), 0, plinth + 0.0075, front + 0.012, 0.003))
    return finish(g)
  }

  // ลิ้นชักด้านล่าง
  const drawerH = 0.2
  const doorBottom = plinth + 0.01 + drawers * drawerH
  const drawerMat = mat(s.doorA, s.doorAWood)
  for (let i = 0; i < drawers; i++) {
    const y = plinth + 0.01 + drawerH * i + drawerH / 2
    g.add(box(inner, drawerH - gap, t, drawerMat, 0, y, front, 0.003))
    g.add(box(0.22, 0.016, 0.022, handleMat, 0, y + drawerH * 0.18, front + t / 2 + 0.01, 0.004))
  }
  // บานเปิด
  const hDoor = H - 0.01 - doorBottom
  const dw = inner / doors
  for (let i = 0; i < doors; i++) {
    const cx = x0 + dw * (i + 0.5)
    const y = doorBottom + hDoor / 2
    const doorMat = mat(i % 2 && s.doorB ? s.doorB : s.doorA, i % 2 && s.doorB ? s.doorBWood : s.doorAWood)
    g.add(box(dw - gap, hDoor - gap, t, doorMat, cx, y, front, 0.003))
    if (s.style === 'slats') {
      // ระแนงไม้ส่วนล่างของบาน
      const sh = hDoor * 0.36
      const n = Math.round(dw / 0.035)
      const slatMat = wood(s.slat ?? '#b88a5c', true, 0.5)
      for (let k = 0; k < n; k++) {
        g.add(box((dw - 0.02) / n - 0.008, sh, 0.012, slatMat, cx - (dw - 0.02) / 2 + ((dw - 0.02) / n) * (k + 0.5),
          doorBottom + 0.03 + sh / 2, front + t / 2 + 0.006, 0.003))
      }
    }
    // มือจับยาวแนวตั้ง อยู่ด้านที่ชิดบานคู่ (บานคี่สุดท้ายอยู่ด้านซ้าย)
    const pairLeft = doors % 2 === 1 && i === doors - 1 ? true : i % 2 === 1
    const hx = cx + (pairLeft ? -1 : 1) * (dw / 2 - 0.035)
    const hy = s.style === 'slats' ? doorBottom + hDoor * 0.62 : doorBottom + hDoor * 0.5
    g.add(box(0.014, s.handleLen ?? 0.34, 0.014, handleMat, hx, hy, front + t / 2 + 0.018, 0.005))
    for (const dy of [-1, 1]) g.add(box(0.01, 0.01, 0.018, handleMat, hx, hy + dy * ((s.handleLen ?? 0.34) / 2 - 0.02), front + t / 2 + 0.008, 0.002))
  }
  return finish(g)
}

// ---------- โต๊ะท็อปหินอ่อน ขาสแตนเลสสีทอง ----------
// spec: { shape: 'rect' | 'round', W, D, H, base: 'twist' | 'frame', marbleBase, vein, seed }
// ฐานเกลียว: ก้านกลมเรียงเป็นทรงนาฬิกาทราย (ไฮเพอร์โบลอยด์)
function twistBase(cx, h, rx, rz, n, twist, mat) {
  const g = new THREE.Group()
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const b = a + twist
    g.add(rod([cx + Math.cos(a) * rx, 0.02, Math.sin(a) * rz], [cx + Math.cos(b) * rx * 0.92, h, Math.sin(b) * rz * 0.92], 0.0065, mat, 10))
  }
  const ring = (y, k) => {
    const pts = []
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2
      pts.push(new THREE.Vector3(cx + Math.cos(a) * rx * k, y, Math.sin(a) * rz * k))
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.011, 10, true), mat))
  }
  ring(0.016, 1)
  ring(h, 0.92)
  return g
}

function marbleTable(s) {
  const { W, D, H = 0.76, seed = 3 } = s
  const g = new THREE.Group()
  const topT = 0.03
  const top = marble(s.marbleBase, s.vein, seed)
  const metal = gold()
  const baseH = H - topT
  if (s.shape === 'round') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2, topT, 96), top)
    m.position.y = H - topT / 2
    g.add(m)
    // ขอบทองบาง ๆ รอบท็อป
    const rim = new THREE.Mesh(new THREE.TorusGeometry(W / 2, 0.004, 8, 96), metal)
    rim.rotation.x = Math.PI / 2
    rim.position.y = H - topT
    g.add(rim)
    g.add(twistBase(0, baseH, W * 0.28, W * 0.28, 18, Math.PI * 0.75, metal))
  } else {
    g.add(box(W, topT, D, top, 0, H - topT / 2, 0, 0.01))
    if (s.base === 'twist') {
      for (const sx of [-1, 1]) g.add(twistBase(sx * W * 0.27, baseH, D * 0.16, D * 0.34, 16, Math.PI * 0.7, metal))
      // คานเชื่อมใต้ท็อป
      g.add(box(W * 0.54 + 0.05, 0.02, 0.05, metal, 0, baseH - 0.01, 0, 0.004))
    } else {
      // ขาเฟรมทรง U คว่ำ 2 ชุด + คานยาว
      for (const sx of [-1, 1]) {
        const x = sx * (W / 2 - 0.16)
        for (const sz of [-1, 1]) {
          const z = sz * (D / 2 - 0.12)
          g.add(beam([x, 0.03, z * 0.55], [x, baseH - 0.02, z], 0.05, 0.025, metal))
        }
        g.add(box(0.05, 0.03, D * 0.55 + 0.05, metal, x, 0.015, 0, 0.006))
        g.add(box(0.05, 0.025, D - 0.2, metal, x, baseH - 0.0125, 0, 0.006))
      }
      g.add(box(W - 0.32, 0.025, 0.05, metal, 0, baseH - 0.0125, 0, 0.006))
    }
  }
  return finish(g)
}

// ---------- เก้าอี้สำนักงานพนักพิงตาข่าย ----------
// spec: { seat, mesh, frame, seed }
function officeChair(s) {
  const { seed = 1 } = s
  const g = new THREE.Group()
  const base = plastic(s.frame ?? '#151515', 0.4)
  const cr = chrome()
  // ขาแฉก 5 แฉก + ล้อ
  const armL = 0.33
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2
    const ex = Math.cos(a) * armL, ez = Math.sin(a) * armL
    g.add(beam([0, 0.1, 0], [ex, 0.075, ez], 0.045, 0.03, cr))
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 24), base)
    wheel.rotation.z = Math.PI / 2
    wheel.rotation.y = a
    wheel.position.set(Math.cos(a) * (armL - 0.02), 0.03, Math.sin(a) * (armL - 0.02))
    g.add(wheel)
    g.add(rod([ex, 0.075, ez], [Math.cos(a) * (armL - 0.02), 0.045, Math.sin(a) * (armL - 0.02)], 0.008, base))
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 32), cr)
  hub.position.y = 0.1
  g.add(hub)
  // แกนโช้ค + กลไกใต้เบาะ
  g.add(rod([0, 0.12, 0], [0, 0.3, 0], 0.028, base, 24))
  g.add(rod([0, 0.3, 0], [0, 0.4, 0], 0.02, cr, 24))
  g.add(box(0.22, 0.05, 0.26, base, 0, 0.42, 0, 0.01))
  // เบาะนั่ง
  const seatMat = fabric(s.seat ?? '#1f1f1f', seed + 1, 0.95)
  const seat = puffy(0.5, 0.075, 0.48, 0.035, 0.018, seatMat, seed)
  seat.position.set(0, 0.48, 0.02)
  g.add(seat)
  // พนักพิงตาข่าย: กรอบโค้ง + แผ่นตาข่าย เอนไปข้างหลัง
  const back = new THREE.Group()
  const bw = 0.46, bh = 0.58
  const meshMat = std('ตาข่าย', { color: 0xffffff, map: meshTexture(s.mesh ?? '#3a3a3a'), roughness: 0.8 })
  const panelGeo = new THREE.PlaneGeometry(bw - 0.03, bh - 0.03, 20, 20)
  const pp = panelGeo.attributes.position
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i), y = pp.getY(i)
    pp.setZ(i, -1.1 * x * x + 0.05 * Math.exp(-((y + 0.12) ** 2) / 0.01)) // โค้งรับหลัง + ดันหลังส่วนล่าง
  }
  panelGeo.computeVertexNormals()
  const panel = new THREE.Mesh(panelGeo, meshMat)
  panel.material.side = THREE.DoubleSide
  back.add(panel)
  const framePts = []
  for (let i = 0; i <= 80; i++) {
    const t = (i / 80) * Math.PI * 2
    const x = (bw / 2) * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.35
    const y = (bh / 2) * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.35
    framePts.push(new THREE.Vector3(x, y, -1.1 * x * x))
  }
  back.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(framePts, true), 120, 0.014, 10, true), base))
  back.position.set(0, 0.86, -0.24)
  back.rotation.x = -0.14
  g.add(back)
  // ก้านเชื่อมพนักพิง
  g.add(beam([0, 0.42, -0.1], [0, 0.45, -0.27], 0.06, 0.02, base))
  g.add(beam([0, 0.45, -0.27], [0, 0.62, -0.25], 0.06, 0.02, base))
  // ที่พักแขน
  for (const sx of [-1, 1]) {
    g.add(beam([sx * 0.24, 0.44, -0.02], [sx * 0.26, 0.66, -0.02], 0.03, 0.05, base))
    const pad = puffy(0.07, 0.03, 0.24, 0.012, 0.004, fabric('#1a1a1a', seed + 9, 0.7), seed)
    pad.position.set(sx * 0.26, 0.675, 0.0)
    g.add(pad)
  }
  return finish(g)
}

// ---------- เก้าอี้ทานอาหารบุผ้ากำมะหยี่ ขาทอง ----------
// spec: { fabric, seed }
function velvetDiningChair(s) {
  const { seed = 1 } = s
  const g = new THREE.Group()
  const v = velvet(s.fabric, seed)
  const metal = gold()
  const seatY = 0.47
  // ขาเรียว กางออกเล็กน้อย
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(rod([sx * 0.2, seatY - 0.04, sz * 0.19], [sx * 0.235, 0, sz * (sz > 0 ? 0.23 : 0.25)], 0.012, metal, 14))
  }
  const seat = puffy(0.5, 0.1, 0.48, 0.045, 0.02, v, seed)
  seat.position.set(0, seatY, 0.01)
  g.add(seat)
  // พนักพิงโค้งโอบ (ดัดจากกล่องพอง)
  const back = puffy(0.5, 0.44, 0.06, 0.028, 0.01, v, seed + 2)
  const bp = back.geometry.attributes.position
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i)
    bp.setZ(i, bp.getZ(i) + 0.55 * x * x)
  }
  back.geometry.computeVertexNormals()
  back.position.set(0, seatY + 0.28, -0.24)
  back.rotation.x = -0.12
  g.add(back)
  // ขอบท่อทองด้านหลังพนักพิง
  g.add(rod([-0.16, seatY + 0.03, -0.21], [-0.16, seatY + 0.12, -0.24], 0.008, metal))
  g.add(rod([0.16, seatY + 0.03, -0.21], [0.16, seatY + 0.12, -0.24], 0.008, metal))
  return finish(g)
}

const BUILDERS = { crib, houseBed, bunkBed, metalBed, wardrobe, marbleTable, officeChair, velvetDiningChair }

export function buildFurniture(spec) {
  const fn = BUILDERS[spec.kind]
  if (!fn) throw new Error(`ไม่รู้จักชนิด ${spec.kind}`)
  return fn(spec)
}
