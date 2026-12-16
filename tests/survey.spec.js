import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'

const hasBackend =
  Boolean(process.env.BASE_URL) || Boolean(process.env.VITE_SUPABASE_URL) || existsSync('.env.local')

// หมายเหตุ: test นี้ดักคำขอไปที่ตาราง survey_responses แล้วตอบกลับเอง
// เพื่อไม่ให้ E2E ใส่คำตอบปลอมลงฐานข้อมูลจริง (ผลประเมินใช้ทำรายงานโครงงาน)

test('แบบสอบถามความพึงพอใจ 3 ส่วน: ตอบไม่ครบแล้วเตือน ตอบครบแล้วส่งได้', async ({ page }) => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
  let sent = null
  await page.route('**/rest/v1/survey_responses*', async (route) => {
    sent = route.request().postDataJSON()
    await route.fulfill({ status: 201, body: '' })
  })

  await page.goto('/survey')
  await expect(page.getByRole('heading', { name: 'แบบประเมินความพึงพอใจ' })).toBeVisible()

  // ส่วนที่ 1 ยังไม่กรอก
  await page.getByTestId('survey-submit').click()
  await expect(page.getByTestId('survey-error')).toContainText('ยังไม่ได้ตอบ "เพศ"')

  const pick = (field, option) => page.getByTestId(`info-${field}`).getByText(option, { exact: true }).click()
  await pick('gender', 'หญิง')
  await pick('occupation', 'นักเรียน/นักศึกษา')
  await pick('age_range', '18–20 ปี')
  await pick('furniture_interest', 'โซฟา')
  await pick('arranged_before', 'เคย')
  await page.getByTestId('survey-submit').click()
  await expect(page.getByTestId('survey-error')).toContainText('จำลองการจัดวางเฟอร์นิเจอร์หรือไม่')
  await pick('used_similar_app', 'ไม่เคย')

  // ส่วนที่ 2: 20 ข้อ 4 ด้าน
  await expect(page.locator('.survey-group-title')).toHaveText(['ด้านการออกแบบ', 'ด้านการใช้งาน', 'ด้านการประมวลผลและการแสดงผล', 'ด้านประโยชน์และความพึงพอใจ'])
  const questions = page.getByTestId('survey-q')
  const total = await questions.count()
  expect(total).toBe(20)
  await questions.nth(0).getByText('5', { exact: true }).click()
  await page.getByTestId('survey-submit').click()
  await expect(page.getByTestId('survey-error')).toContainText('ยังไม่ได้ตอบข้อ 2')

  for (let i = 1; i < total; i++) await questions.nth(i).getByText('4', { exact: true }).click()
  await expect(page.getByTestId('survey-progress')).toHaveText(`ตอบแล้ว ${total} / ${total} ข้อ`)

  // ส่วนที่ 3 ปลายเปิด (ไม่บังคับ)
  await page.getByTestId('survey-impressed').fill('เห็นขนาดจริงก่อนซื้อ')
  await page.getByTestId('survey-submit').click()

  await expect(page.getByTestId('survey-done')).toBeVisible()
  expect(sent).toEqual({
    gender: 'หญิง', occupation: 'นักเรียน/นักศึกษา', age_range: '18–20 ปี', furniture_interest: 'โซฟา',
    arranged_before: 'เคย', used_similar_app: 'ไม่เคย',
    scores: [5, ...Array(19).fill(4)],
    impressed: 'เห็นขนาดจริงก่อนซื้อ', improve: null,
  })

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(overflow).toBe(false)
})
