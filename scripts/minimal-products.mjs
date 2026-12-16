// สินค้าตัวอย่างชุด "มินิมอล" สร้างโมเดลจากแม่แบบใน src/lib/modelTemplates.js (ทีมสร้างเอง ไม่มีไลเซนส์ภายนอก)
// ชื่อ ราคา และขนาดเป็นข้อมูลตัวอย่าง ไม่ใช่สินค้าจริงของร้าน (ขนาดอิงขนาดมาตรฐานของเฟอร์นิเจอร์แต่ละประเภท)
// ใช้กับ scripts/generate-minimal-products.mjs และ scripts/upload-minimal-products.mjs
// template / options / colors ตรงกับ src/lib/templateCatalog.js · ขนาดเป็น ซม.

export const MINIMAL_PRODUCTS = [
  // ---------- โต๊ะ ----------
  { sku: 'TB-101', name: 'โต๊ะทำงานมินิมอล ไม้โอ๊ค ขาเหล็กดำ', price: 3490, width_cm: 120, depth_cm: 60, height_cm: 75,
    template: 'table', options: { apron: 'no' }, colors: { body: 'oak', accent: 'black' } },
  { sku: 'TB-102', name: 'โต๊ะอาหารมินิมอล 6 ที่นั่ง ไม้วอลนัท', price: 8900, width_cm: 180, depth_cm: 90, height_cm: 75,
    template: 'table', options: { apron: 'yes' }, colors: { body: 'walnut', accent: 'walnut' } },
  { sku: 'TB-103', name: 'โต๊ะกลางมินิมอล สีขาว ขาไม้โอ๊ค', price: 2290, width_cm: 100, depth_cm: 50, height_cm: 40,
    template: 'table', options: { apron: 'no' }, colors: { body: 'white', accent: 'oak' } },
  { sku: 'TB-104', name: 'โต๊ะกลมมินิมอล ขาเดี่ยว สีขาว', price: 3290, width_cm: 80, depth_cm: 80, height_cm: 74,
    template: 'round', options: { base: 'pedestal' }, colors: { body: 'white', accent: 'oak' } },
  { sku: 'TB-105', name: 'โต๊ะข้างโซฟาทรงกลม ไม้วอลนัท', price: 1190, width_cm: 45, depth_cm: 45, height_cm: 55,
    template: 'round', options: { base: 'legs' }, colors: { body: 'walnut', accent: 'walnut' } },

  // ---------- เตียง ----------
  { sku: 'BD-101', name: 'เตียงมินิมอล 5 ฟุต ไม้โอ๊ค', price: 12900, width_cm: 160, depth_cm: 210, height_cm: 100,
    template: 'bed', colors: { body: 'oak', accent: 'beige' } },
  { sku: 'BD-102', name: 'เตียงมินิมอล 6 ฟุต ไม้วอลนัท', price: 16900, width_cm: 190, depth_cm: 210, height_cm: 100,
    template: 'bed', colors: { body: 'walnut', accent: 'stone' } },
  { sku: 'BD-103', name: 'เตียงเดี่ยวมินิมอล 3.5 ฟุต สีขาว', price: 7490, width_cm: 115, depth_cm: 205, height_cm: 90,
    template: 'bed', colors: { body: 'white', accent: 'green' } },

  // ---------- ตู้ / ชั้นวาง ----------
  { sku: 'CB-101', name: 'ตู้เสื้อผ้ามินิมอล 2 บาน สีขาว', price: 8490, width_cm: 100, depth_cm: 60, height_cm: 200,
    template: 'cabinet', options: { front: 'doors', count: 2 }, colors: { body: 'white', accent: 'black' } },
  { sku: 'CB-102', name: 'ตู้ลิ้นชักมินิมอล 4 ชั้น ไม้โอ๊ค', price: 4590, width_cm: 80, depth_cm: 45, height_cm: 100,
    template: 'cabinet', options: { front: 'drawers', count: 4 }, colors: { body: 'oak', accent: 'black' } },
  { sku: 'CB-103', name: 'ตู้วางทีวีมินิมอล 3 บาน ไม้วอลนัท', price: 5990, width_cm: 160, depth_cm: 40, height_cm: 50,
    template: 'cabinet', options: { front: 'doors', count: 3 }, colors: { body: 'walnut', accent: 'black' } },
  { sku: 'CB-104', name: 'ตู้ข้างเตียงมินิมอล 2 ลิ้นชัก สีขาว', price: 1590, width_cm: 45, depth_cm: 40, height_cm: 50,
    template: 'cabinet', options: { front: 'drawers', count: 2 }, colors: { body: 'white', accent: 'oak' } },
  { sku: 'SH-101', name: 'ชั้นวางหนังสือมินิมอล 5 ชั้น ไม้โอ๊ค', price: 2990, width_cm: 80, depth_cm: 30, height_cm: 180,
    template: 'shelf', options: { count: 5, back: 'yes' }, colors: { body: 'oak', accent: 'oak' } },

  // ---------- เก้าอี้ ----------
  { sku: 'CH-101', name: 'เก้าอี้ทานอาหารมินิมอล ผ้าเบจ ขาไม้โอ๊ค', price: 1490, width_cm: 45, depth_cm: 52, height_cm: 85,
    template: 'chair', colors: { body: 'beige', accent: 'oak' } },
  { sku: 'CH-102', name: 'เก้าอี้มินิมอล ผ้าเทา ขาไม้วอลนัท', price: 1690, width_cm: 46, depth_cm: 53, height_cm: 88,
    template: 'chair', colors: { body: 'stone', accent: 'walnut' } },
  { sku: 'CH-103', name: 'เก้าอี้มินิมอล ผ้าเขียว ขาไม้โอ๊ค', price: 1690, width_cm: 45, depth_cm: 50, height_cm: 82,
    template: 'chair', colors: { body: 'green', accent: 'oak' } },
  { sku: 'CH-104', name: 'สตูลกลมมินิมอล ไม้โอ๊ค', price: 690, width_cm: 35, depth_cm: 35, height_cm: 45,
    template: 'round', options: { base: 'legs' }, colors: { body: 'oak', accent: 'oak' } },
]
