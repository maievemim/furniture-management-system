import { test, expect } from '@playwright/test'

// ข้อกำหนดจากอาจารย์: ตัวอักษรบนเว็บต้องไม่เล็กกว่า 16px
const PAGES = ['/', '/catalog', '/cart', '/search', '/planner', '/survey', '/expert', '/admin/login']

for (const path of PAGES) {
  test(`ตัวอักษรทุกจุดไม่เล็กกว่า 16px: ${path}`, async ({ page }) => {
    await page.goto(path)
    // รอแค่โหลดหน้า (CSS ครบ) ไม่รอ networkidle เพราะหน้า /search ดาวน์โหลดโมเดล AI 90 MB ต่อเนื่อง
    await page.waitForLoadState('load')
    const findSmall = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim()))
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
          .map((el) => `${el.tagName.toLowerCase()}.${el.className} (${getComputedStyle(el).fontSize}): ${el.textContent.trim().slice(0, 30)}`),
      )
    // วัดซ้ำจนหน้านิ่ง (เครื่องช้าอาจวัดตอน CSS ยังโหลดไม่เสร็จ) ตัวอักษรที่เล็กจริงจะยังเจออยู่และ test ล้ม
    let last = []
    await expect
      .poll(async () => (last = await findSmall()).length, { timeout: 5000 })
      .toBe(0)
      .catch(() => expect(last).toEqual([])) // ล้มพร้อมรายการตัวอักษรที่เล็กกว่า 16px
  })
}
