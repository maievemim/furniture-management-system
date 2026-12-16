import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { IOC_ITEMS, summarizeIoc } from '../src/lib/surveyForms.js'

const hasBackend =
  Boolean(process.env.BASE_URL) || Boolean(process.env.VITE_SUPABASE_URL) || existsSync('.env.local')

test('IOC = ΣR / N รายข้อ และผ่านเมื่อ ≥ 0.50', () => {
  expect(IOC_ITEMS).toHaveLength(28)
  const all = (v) => Array(28).fill(v)
  const r1 = { ratings: all(1), suggestions: all(null), reviewer_name: 'ก' }
  const r2 = { ratings: [0, ...all(1).slice(1)], suggestions: ['ควรเพิ่มตัวเลือก', ...all(null).slice(1)], reviewer_name: 'ข' }
  const r3 = { ratings: [-1, 0, ...all(1).slice(2)], suggestions: all(null), reviewer_name: 'ค' }
  const s = summarizeIoc([r1, r2, r3])
  expect(s.count).toBe(3)
  expect(s.items[0]).toMatchObject({ plus: 1, zero: 1, minus: 1, sum: 0, pass: false })
  expect(s.items[0].ioc).toBeCloseTo(0)
  expect(s.items[0].suggestions).toEqual([{ text: 'ควรเพิ่มตัวเลือก', name: 'ข' }])
  expect(s.items[1].ioc).toBeCloseTo(2 / 3) // +1, +1, 0
  expect(s.items[1].pass).toBe(true)
  expect(s.passed).toBe(27)
})

// ดักคำขอไปที่ตาราง ioc_reviews แล้วตอบกลับเอง ไม่ให้ E2E ใส่ผลประเมินปลอมลงฐานข้อมูลจริง
test('แบบประเมิน IOC: 28 ข้อ 3 ส่วน ตอบไม่ครบแล้วเตือน ตอบครบแล้วส่งได้', async ({ page }) => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
  let sent = null
  await page.route('**/rest/v1/ioc_reviews*', async (route) => {
    sent = route.request().postDataJSON()
    await route.fulfill({ status: 201, body: '' })
  })

  await page.goto('/expert')
  await expect(page.getByRole('heading', { name: /แบบประเมินดัชนีความสอดคล้อง/ })).toBeVisible()
  await expect(page.getByText('+1 สอดคล้องกับวัตถุประสงค์การวิจัย')).toBeVisible()

  const items = page.getByTestId('ioc-item')
  expect(await items.count()).toBe(28)
  await expect(items.nth(0)).toContainText('ตัวเลือก: ชาย / หญิง')

  await page.getByTestId('survey-submit').click()
  await expect(page.getByTestId('survey-error')).toContainText('ยังไม่ได้พิจารณาข้อ 1')

  for (let i = 0; i < 28; i++) await items.nth(i).getByText(i === 3 ? '0' : '+1', { exact: true }).click()
  await items.nth(3).getByPlaceholder('ข้อเสนอแนะ (ถ้ามี)').fill('ควรให้เลือกได้หลายข้อ')
  await expect(page.getByTestId('survey-progress')).toHaveText('พิจารณาแล้ว 28 / 28 ข้อ')
  await page.getByTestId('expert-position').fill('อาจารย์ทดสอบ')
  await page.getByTestId('survey-submit').click()

  await expect(page.getByTestId('expert-done')).toBeVisible()
  expect(sent).toMatchObject({ reviewer_name: null, position: 'อาจารย์ทดสอบ', comment: null })
  expect(sent.ratings).toEqual(Array.from({ length: 28 }, (_, i) => (i === 3 ? 0 : 1)))
  expect(sent.suggestions[3]).toBe('ควรให้เลือกได้หลายข้อ')
  expect(sent.suggestions.filter(Boolean)).toHaveLength(1)

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(overflow).toBe(false)
})

test('หน้าแบบประเมินผู้เชี่ยวชาญไม่อยู่ในเมนูหลัก', async ({ page }) => {
  await page.goto('/catalog')
  await expect(page.locator('.nav a[href="/expert"]')).toHaveCount(0)
})
