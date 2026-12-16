import { test, expect } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { decideMatch } from '../src/lib/visualMatch.js'

const CAT = JSON.parse(readFileSync('src/lib/categoryEmbeddings.json', 'utf8'))

test('ตัดสินผลค้นหา: เลือกประเภทแล้วเอาชิ้นที่คล้ายที่สุดในประเภทนั้นชิ้นเดียว', () => {
  const products = [
    { id: 1, name: 'เก้าอี้ A', category: 'chair', similarity: 0.7 },
    { id: 2, name: 'เก้าอี้ B', category: 'chair', similarity: 0.8 },
    { id: 3, name: 'เตียง', category: 'bed', similarity: 0.6 },
  ]
  const r = decideMatch(CAT.chair, products, CAT)
  expect(r).toMatchObject({ furniture: true, category: 'chair' })
  expect(r.best.id).toBe(2)
  // รูปที่ไม่ใช่เฟอร์นิเจอร์ → ไม่แสดงสินค้า
  expect(decideMatch(CAT.none, products, CAT)).toEqual({ furniture: false })
  // ประเภทที่ร้านไม่มีสินค้าจะไม่ถูกเลือก
  expect(decideMatch(CAT.sofa, products, CAT).category).not.toBe('sofa')
})

const hasBackend =
  Boolean(process.env.BASE_URL) || Boolean(process.env.VITE_SUPABASE_URL) || existsSync('.env.local')

test.describe('ค้นหาด้วยรูป', () => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')

  test('เลือกไฟล์ที่ไม่ใช่รูปแล้วขึ้นคำเตือนภาษาไทย', async ({ page }) => {
    await page.goto('/search')
    await expect(page.getByRole('heading', { name: 'ค้นหาด้วยรูปภาพ' })).toBeVisible()
    await expect(page.getByTestId('ai-status')).toContainText(/กำลังโหลด AI|พร้อมค้นหา/)
    await page.getByTestId('search-file').setInputFiles({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('x') })
    await expect(page.getByTestId('search-error')).toHaveText('รองรับเฉพาะรูป .jpg, .png หรือ .webp')
  })

  // โหลดโมเดล CLIP จริง (~90 MB ครั้งแรก) และต้องสร้างข้อมูล AI ให้สินค้าในหน้าแอดมินแล้ว
  // โหลดโมเดล AI 90 MB ในเบราว์เซอร์: ตอนรันหลายเทสพร้อมกันเครื่องอาจค้างตอนเตรียมโมเดล (หน้าเว็บจะขึ้นข้อความให้ลองใหม่)
  // ให้ลองใหม่ได้ 1 ครั้ง (ลองหลายครั้งยิ่งทำให้เครื่องหนักจนเทสอื่นช้า)
  test.describe.configure({ retries: 1 })

  test('อัปโหลดรูปเก้าอี้ แล้วเจอเก้าอี้เป็นอันดับแรก พร้อมปุ่มดู AR และวางในห้อง', async ({ page }) => {
    test.slow()
    await page.goto('/search')
    await page.getByTestId('search-file').setInputFiles('public/home/ar-room.jpg')
    await expect(page.getByTestId('search-preview')).toBeVisible({ timeout: 15_000 }) // เครื่องช้าตอนรันหลายเทสพร้อมกัน
    const first = page.getByTestId('product-card').first()
    await expect(first).toBeVisible({ timeout: 120_000 })
    await expect(first).toContainText('CH-001')
    await expect(first.getByTestId('similarity')).toHaveText(/^คล้าย \d+%$/)
    // แยกประเภทได้ว่าเป็นเก้าอี้ และแสดงแค่ชิ้นที่คล้ายที่สุดชิ้นเดียว (ไม่มีเตียงหรือของประเภทอื่นปน)
    await expect(page.getByTestId('search-category')).toContainText('เก้าอี้')
    await expect(page.getByTestId('product-card')).toHaveCount(1)
    await expect(page.getByTestId('search-more')).toHaveAttribute('href', '/catalog?category=chair')
    await expect(first.getByTestId('view-3d')).toBeVisible()
    await first.getByTestId('place-in-room').click()
    await expect(page).toHaveURL(/\/planner$/)
    await expect(page.getByTestId('bom-row')).toHaveCount(1)
  })

  test('AI ค้างระหว่างค้นหา: หน้าเว็บไม่ค้าง ขึ้นข้อความให้ลองใหม่', async ({ page }) => {
    await page.addInitScript(() => { window.__searchStallMs = 3000 })
    // จำลองอาการค้าง: ไฟล์โมเดล AI ไม่ตอบกลับเลย
    await page.route(/huggingface\.co|\.onnx/, () => new Promise(() => {}))
    await page.goto('/search')
    await page.getByTestId('search-file').setInputFiles('public/home/ar-room.jpg')
    await expect(page.getByTestId('search-error')).toContainText('AI ใช้เวลานานผิดปกติ', { timeout: 15_000 })
    await expect(page.getByTestId('product-card')).toHaveCount(0)
  })
})
