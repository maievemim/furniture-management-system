// ไฟล์ .usdz สำหรับ AR บน iPhone/iPad (Quick Look อ่าน .glb ไม่ได้)
// เก็บคู่กับโมเดล: glb/<ชื่อ>.glb ↔ usdz/<ชื่อ>.usdz จึงไม่ต้องเพิ่มคอลัมน์ในฐานข้อมูล
// ถ้าไม่มีไฟล์ .usdz model-viewer จะพยายามแปลงเองตอนกดปุ่ม ซึ่งช้าและล้มบ่อยบน iPhone
// โมดูลนี้ import three.js เต็ม ๆ ให้โหลดแบบ dynamic import เฉพาะตอนต้องสร้างไฟล์

export const usdzPathFor = (modelPath) =>
  modelPath && !/^https?:\/\//.test(modelPath)
    ? modelPath.replace(/^glb\//, 'usdz/').replace(/\.glb$/i, '.usdz')
    : null

export const USDZ_CONTENT_TYPE = 'model/vnd.usdz+zip'

// .glb (ArrayBuffer หรือ URL) → .usdz (Uint8Array) · หน่วยเมตรเท่าเดิม (ขนาดจริง)
// texture ย่อเหลือ 512px เพื่อให้ไฟล์ไม่เกิน 5 MB (USDZ เก็บ texture เป็น PNG ไม่บีบ)
export async function glbToUsdz(source, { maxTextureSize = 512 } = {}) {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  const { USDZExporter } = await import('three/examples/jsm/exporters/USDZExporter.js')
  const loader = new GLTFLoader()
  const gltf = typeof source === 'string' ? await loader.loadAsync(source) : await loader.parseAsync(source, '')
  const bytes = await new USDZExporter().parseAsync(gltf.scene, { quickLookCompatible: true, maxTextureSize })
  return new Uint8Array(bytes)
}
