// สินค้าตัวอย่างชุดมินิมอล/โมเดิร์น ใช้กับ scripts/generate-minimal-products.mjs และ scripts/upload-minimal-products.mjs
// category ตรงกับ src/lib/categories.js (ต้องรัน schema.sql รุ่นที่มีคอลัมน์ category ก่อนอัปโหลด)
// ชื่อและราคาเป็นข้อมูลตัวอย่าง ไม่ใช่สินค้าจริงของร้าน · ขนาดวัดจากโมเดลจริงตอนสร้าง (assets/minimal/dims.json)
// source:
//   { polyhaven: '<id>', rotateY } โมเดลจาก Poly Haven (CC0) rotateY = องศาที่หมุนให้ด้านหน้าหัน +Z
//   { bed: {...} } เตียงที่ทีมปั้นเองใน scripts/studio/realisticBeds.js (Poly Haven ไม่มีเตียงมินิมอล) หน่วยเมตร

export const MINIMAL_PRODUCTS = [
  // ---------- โต๊ะ ----------
  { sku: 'TB-101', category: 'table', name: 'โต๊ะข้างไม้โอ๊ค 2 ชั้น', price: 1290, source: { polyhaven: 'side_table_01' } },
  { sku: 'TB-102', category: 'table', name: 'โต๊ะกลางกลม ท็อปหินอ่อน ขาเหล็กโค้ง', price: 6900, source: { polyhaven: 'coffee_table_round_01' } },
  { sku: 'TB-103', category: 'table', name: 'โต๊ะกลางโมเดิร์น สีดำ ลายไม้ฉลุ', price: 7500, source: { polyhaven: 'modern_coffee_table_02' } },
  { sku: 'TB-104', category: 'table', name: 'โต๊ะไม้จริงมินิมอล ขาเรียว', price: 4290, source: { polyhaven: 'wooden_table_02' } },
  { sku: 'TB-105', category: 'table', name: 'โต๊ะคอนโซลไม้ ขาเรียว', price: 2990, source: { polyhaven: 'small_wooden_table_01' } },

  // ---------- เตียง ----------
  { sku: 'BD-101', category: 'bed', name: 'เตียงบุผ้า 5 ฟุต สีครีม หัวเตียงร่อง', price: 14900,
    source: { bed: { W: 1.6, L: 2.1, H: 1.05, frame: '#d9ccb7', headboard: '#d9ccb7', duvet: '#e8e2d8', throwColor: '#a89273', legColor: '#c9a37b', seed: 2 } } },
  { sku: 'BD-102', category: 'bed', name: 'เตียงบุผ้า 6 ฟุต สีเทา หัวเตียงร่อง', price: 17900,
    source: { bed: { W: 1.9, L: 2.1, H: 1.1, frame: '#8e8a85', headboard: '#8e8a85', duvet: '#dcd9d3', throwColor: '#3d4d68', legColor: '#3a2a20', seed: 5 } } },
  { sku: 'BD-103', category: 'bed', name: 'เตียงไม้โอ๊ค 3.5 ฟุต หัวเตียงบุผ้า', price: 8990,
    source: { bed: { W: 1.15, L: 2.05, H: 0.95, frame: '#c9a37b', frameWood: true, headboard: '#e9e3d8', duvet: '#ebe6dd', throwColor: '#6f7b5c', legColor: '#c9a37b', seed: 8 } } },

  // ---------- ตู้ / ชั้นวาง ----------
  { sku: 'CB-101', category: 'storage', name: 'ตู้วางทีวีไม้วอลนัท บานระแนง', price: 12900, source: { polyhaven: 'modern_wooden_cabinet' } },
  { sku: 'CB-102', category: 'storage', name: 'ชั้นวางช่องเหลี่ยม พร้อมกล่องเก็บของ 3 ใบ', price: 3490, source: { polyhaven: 'wooden_display_shelves_01', rotateY: -90 } },
  { sku: 'SH-101', category: 'storage', name: 'ชั้นวาง 5 ชั้น โครงเหล็กดำ ทรงสูง', price: 2590, source: { polyhaven: 'steel_frame_shelves_02' } },
  { sku: 'SH-102', category: 'storage', name: 'ชั้นวางโครงเหล็ก พร้อมลิ้นชัก', price: 8900, source: { polyhaven: 'steel_frame_shelves_03' } },

  // ---------- เก้าอี้ ----------
  { sku: 'CH-101', category: 'chair', name: 'อาร์มแชร์หนังดำ โครงไม้โอ๊ค', price: 6900, source: { polyhaven: 'modern_arm_chair_01' } },
  { sku: 'CH-102', category: 'chair', name: 'เก้าอี้เลานจ์มิดเซนจูรี่ หนังน้ำตาล', price: 12900, source: { polyhaven: 'mid_century_lounge_chair' } },
  { sku: 'CH-103', category: 'chair', name: 'เก้าอี้ไม้ทาสีขาว', price: 1490, source: { polyhaven: 'painted_wooden_chair_01' } },
  { sku: 'CH-104', category: 'chair', name: 'สตูลไม้ ขาเหล็ก', price: 990, source: { polyhaven: 'metal_stool_02' } },
  { sku: 'CH-105', category: 'chair', name: 'สตูลออตโตมันหนัง', price: 3290, source: { polyhaven: 'Ottoman_01' } },
]

// SKU จากชุดมินิมอลรุ่นแรก (โมเดลแม่แบบ) ที่ไม่ใช้แล้ว ให้ upload-minimal-products.mjs ลบออก
export const REMOVED_SKUS = ['CB-103', 'CB-104']
