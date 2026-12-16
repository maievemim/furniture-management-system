import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'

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
