// สินค้าตัวอย่างชุดมินิมอล/โมเดิร์น ใช้กับ scripts/generate-minimal-products.mjs และ scripts/upload-minimal-products.mjs
// category ตรงกับ src/lib/categories.js (ต้องรัน schema.sql รุ่นที่มีคอลัมน์ category ก่อนอัปโหลด)
// ชื่อและราคาเป็นข้อมูลตัวอย่าง ไม่ใช่สินค้าจริงของร้าน · ขนาดวัดจากโมเดลจริงตอนสร้าง (assets/minimal/dims.json)
// source:
//   { polyhaven: '<id>', rotateY } โมเดลจาก Poly Haven (CC0) rotateY = องศาที่หมุนให้ด้านหน้าหัน +Z
//   { bed: {...} } เตียงที่ทีมปั้นเองใน scripts/studio/realisticBeds.js (Poly Haven ไม่มีเตียงมินิมอล) หน่วยเมตร
//   { build: { kind, ... } } ชิ้นที่ทีมปั้นเองใน scripts/studio/realisticFurniture.js หน่วยเมตร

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

  // ---------- ชุดที่ 2 (16 ธ.ค. 2569): เตียงเด็ก เตียงเหล็ก ตู้เสื้อผ้า โต๊ะหินอ่อน เก้าอี้หลายแบบ ----------
  { sku: 'BD-104', category: 'bed', name: 'เตียงเหล็กสองชั้น 3 ฟุต สีเทา พร้อมบันได', price: 6290,
    source: { build: { kind: 'bunkBed', W: 1.0, L: 2.0, H: 1.62, metal: '#8d939a', duvet: '#dfe5ea', duvet2: '#e9dfd2', seed: 4 } } },
  { sku: 'BD-105', category: 'bed', name: 'เตียงเหล็ก 5 ฟุต สีดำ หัวเตียงซี่โค้ง', price: 7990,
    source: { build: { kind: 'metalBed', W: 1.6, L: 2.08, H: 1.05, metal: '#1e1e1e', duvet: '#efebe4', throwColor: '#b9a089', seed: 6 } } },
  { sku: 'BD-106', category: 'bed', name: 'เตียงนอนเด็กไม้ มีล้อ พร้อมที่นอนและกันชนลายจุด', price: 3290,
    source: { build: { kind: 'crib', W: 1.26, D: 0.68, H: 1.0, wood: '#dcb98f', sheet: '#f6f4f0', dot: '#9aa7b0', blanket: '#d7dfe4', seed: 3 } } },
  { sku: 'BD-107', category: 'bed', name: 'เตียงบ้านไม้สนสำหรับเด็ก 3.5 ฟุต (มอนเตสซอรี)', price: 5990,
    source: { build: { kind: 'houseBed', W: 1.1, L: 2.06, H: 1.72, wood: '#e3c79c', duvet: '#cfd9df', throwColor: '#e8c7a8', seed: 9 } } },

  { sku: 'CB-105', category: 'storage', name: 'ตู้เสื้อผ้าไม้โอ๊ค 2 บาน พร้อมลิ้นชัก', price: 4590,
    source: { build: { kind: 'wardrobe', style: 'hinged', W: 0.9, D: 0.56, H: 1.85, doors: 2, drawers: 2,
      body: '#c8a57c', bodyWood: true, doorA: '#c8a57c', doorAWood: true, handle: 'black' } } },
  { sku: 'CB-106', category: 'storage', name: 'ตู้เสื้อผ้า 3 บาน สีครีม ระแนงไม้', price: 8790,
    source: { build: { kind: 'wardrobe', style: 'slats', W: 1.35, D: 0.58, H: 2.0, doors: 3,
      body: '#ece6dc', doorA: '#ece6dc', slat: '#b38a5e', handle: 'gold', handleLen: 0.3 } } },
  { sku: 'CB-107', category: 'storage', name: 'ตู้เสื้อผ้าบานเลื่อน 160 ซม. ขาว-โอ๊ค', price: 11900,
    source: { build: { kind: 'wardrobe', style: 'sliding', W: 1.6, D: 0.62, H: 2.0,
      body: '#f1efea', doorA: '#c9a47a', doorAWood: true, doorB: '#f1efea', handle: 'silver' } } },

  { sku: 'TB-106', category: 'table', name: 'โต๊ะทานอาหารท็อปหินอ่อนขาว ขาเกลียวสีทอง 6 ที่นั่ง', price: 32900,
    source: { build: { kind: 'marbleTable', shape: 'rect', base: 'twist', W: 1.8, D: 0.9, H: 0.76, marbleBase: '#f3f1ee', vein: '#8d8d8f', seed: 4 } } },
  { sku: 'TB-107', category: 'table', name: 'โต๊ะทานอาหารท็อปหินอ่อนดำ ขาสแตนเลสสีทอง', price: 28900,
    source: { build: { kind: 'marbleTable', shape: 'rect', base: 'frame', W: 1.6, D: 0.85, H: 0.76, marbleBase: '#161616', vein: '#d9d4cc', seed: 7 } } },
  { sku: 'TB-108', category: 'table', name: 'โต๊ะกลมท็อปหินอ่อน ขาเกลียวสีทอง 70 ซม.', price: 8900,
    source: { build: { kind: 'marbleTable', shape: 'round', W: 0.7, D: 0.7, H: 0.75, marbleBase: '#f4f2ef', vein: '#9a9a9c', seed: 2 } } },

  { sku: 'CH-106', category: 'chair', name: 'เก้าอี้พลาสติกมีพนักพิง สีขาว', price: 290, source: { polyhaven: 'plastic_monobloc_chair_01' } },
  { sku: 'CH-107', category: 'chair', name: 'เก้าอี้โยกไม้ ทรงคลาสสิก', price: 4590, source: { polyhaven: 'Rockingchair_01' } },
  { sku: 'CH-108', category: 'chair', name: 'อาร์มแชร์หลุยส์ ผ้าสีเทา ขาไม้แกะสลัก', price: 9900, source: { polyhaven: 'ArmChair_01' } },
  { sku: 'CH-109', category: 'chair', name: 'เก้าอี้หลุยส์มีท้าวแขน ผ้ากำมะหยี่เขียว', price: 8900, source: { polyhaven: 'GreenChair_01' } },
  { sku: 'CH-110', category: 'chair', name: 'เก้าอี้สำนักงาน พนักพิงตาข่าย มีล้อ', price: 3990,
    source: { build: { kind: 'officeChair', seat: '#202020', mesh: '#3d3d3d', seed: 2 } } },
  { sku: 'CH-111', category: 'chair', name: 'เก้าอี้ทานอาหารบุผ้ากำมะหยี่ ขาสีทอง', price: 2590,
    source: { build: { kind: 'velvetDiningChair', fabric: '#8f8880', seed: 5 } } },
]

// SKU จากชุดมินิมอลรุ่นแรก (โมเดลแม่แบบ) ที่ไม่ใช้แล้ว ให้ upload-minimal-products.mjs ลบออก
export const REMOVED_SKUS = ['CB-103', 'CB-104']
