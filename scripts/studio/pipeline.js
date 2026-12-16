// ฟังก์ชันที่รันในเบราว์เซอร์ (ผ่าน Vite) ให้ scripts/generate-minimal-products.mjs เรียกใช้ ไม่ได้ใช้ในหน้าเว็บ
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { buildRealisticBed } from './realisticBeds.js'
import { buildFurniture } from './realisticFurniture.js'

async function toBase64(object) {
  const scene = new THREE.Scene()
  scene.add(object)
  const bytes = new Uint8Array(await new GLTFExporter().parseAsync(scene, { binary: true }))
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

// เตียงที่ปั้นเอง → .glb (base64)
export const bedGlb = (spec) => toBase64(buildRealisticBed(spec))

// เฟอร์นิเจอร์อื่นที่ปั้นเอง (scripts/studio/realisticFurniture.js) → .glb (base64)
// รวมตำแหน่ง/การหมุนของทุกชิ้นเข้าไปในตัวโมเดล (ไม่มี node ที่หมุนอยู่) เพราะหน้าจัดห้องวัดขนาดด้วย
// Box3.setFromObject แบบเร็ว ซึ่งจะได้กล่องใหญ่เกินจริงถ้าชิ้นส่วนหมุนอยู่ → โมเดลถูกย่อผิดขนาด
function bakeTransforms(object) {
  object.updateMatrixWorld(true)
  const out = new THREE.Group()
  object.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry.clone()
    geo.applyMatrix4(o.matrixWorld)
    const m = new THREE.Mesh(geo, o.material)
    m.name = o.name
    out.add(m)
  })
  return out
}
export const furnitureGlb = (spec) => toBase64(bakeTransforms(buildFurniture(spec)))

// หมุนโมเดลรอบแกนตั้งให้ด้านหน้าหัน +Z แล้ววางให้ก้นอยู่ที่ y = 0 กึ่งกลาง x = z = 0 → .glb (base64)
export async function normalizeGlb(url, rotateYDeg = 0) {
  const gltf = await new GLTFLoader().loadAsync(url)
  const root = new THREE.Group()
  const inner = gltf.scene
  inner.rotation.y = THREE.MathUtils.degToRad(rotateYDeg)
  root.add(inner)
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const c = box.getCenter(new THREE.Vector3())
  inner.position.set(-c.x, -box.min.y, -c.z)
  return toBase64(bakeTransforms(root))
}

// ขนาดจริงของโมเดล (ซม.) กว้าง (X) × ลึก (Z) × สูง (Y)
export async function measureGlb(url) {
  const gltf = await new GLTFLoader().loadAsync(url)
  const s = new THREE.Box3().setFromObject(gltf.scene, true).getSize(new THREE.Vector3())
  const cm = (v) => Math.round(v * 1000) / 10
  return { width_cm: cm(s.x), depth_cm: cm(s.z), height_cm: cm(s.y) }
}
