// สร้างเวกเตอร์ CLIP ของ "ประเภทสินค้า" จากข้อความบรรยาย (zero-shot) เก็บไว้ที่ src/lib/categoryEmbeddings.json
// หน้าค้นหาด้วยรูปใช้แยกว่ารูปที่ลูกค้าถ่ายเป็นเฟอร์นิเจอร์ประเภทไหน (หรือไม่ใช่เฟอร์นิเจอร์) แล้วแสดงเฉพาะสินค้าประเภทนั้น
// คำนวณล่วงหน้าครั้งเดียว ลูกค้าจึงไม่ต้องดาวน์โหลดโมเดลข้อความเพิ่ม
// วิธีรัน:  node scripts/generate-category-embeddings.mjs   (แก้รายการข้อความแล้วต้องรันใหม่)
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'

// key ต้องตรงกับ CATEGORIES ใน src/lib/categories.js · none = ไม่ใช่เฟอร์นิเจอร์
export const PROMPTS = {
  table: ['a photo of a table', 'a photo of a dining table', 'a photo of a coffee table', 'a photo of a desk', 'a photo of a side table', 'a photo of a round table', 'a photo of a folding table', 'a photo of a console table'],
  chair: ['a photo of a chair', 'a photo of a dining chair', 'a photo of an armchair', 'a photo of a stool', 'a photo of a lounge chair', 'a photo of a bar stool', 'a photo of a footstool'],
  sofa: ['a photo of a sofa', 'a photo of a couch', 'a photo of a loveseat', 'a photo of a leather sofa'],
  bed: ['a photo of a bed', 'a photo of a double bed', 'a photo of a bed with pillows and a blanket', 'a photo of a bed frame'],
  storage: ['a photo of a cabinet', 'a photo of a bookshelf', 'a photo of a shelving unit', 'a photo of a chest of drawers', 'a photo of a TV stand', 'a photo of a wardrobe', 'a photo of a low sideboard', 'a photo of a media console', 'a photo of a cube storage shelf'],
  none: ['a photo of a person', 'a photo of a face', 'a photo of an animal', 'a photo of food', 'a photo of a car', 'a photo of a phone', 'a screenshot of text', 'a photo of a plant', 'a photo of a landscape', 'a photo of a building'],
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const vite = await createServer({ root, logLevel: 'error', server: { port: 0 } })
await vite.listen()
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(vite.resolvedUrls.local[0])
  let result
  for (let attempt = 1; ; attempt++) {
    try {
      result = await page.evaluate(async (prompts) => (await import('/scripts/studio/clipText.js')).textEmbeddings(prompts), PROMPTS)
      break
    } catch (err) {
      // ครั้งแรก Vite อาจเตรียม dependency แล้วโหลดหน้าใหม่
      if (attempt >= 3 || !/context was destroyed|navigation/i.test(err.message)) throw err
      await page.waitForLoadState('load')
    }
  }
  const out = path.join(root, 'src/lib/categoryEmbeddings.json')
  await writeFile(out, JSON.stringify(result) + '\n')
  console.log('✓', Object.keys(result).map((k) => `${k}(${result[k].length})`).join(' '), '→', path.relative(root, out))
} finally {
  await browser.close()
  await vite.close()
}
