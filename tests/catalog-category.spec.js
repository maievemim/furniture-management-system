import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { CATEGORIES, guessCategory, sortProducts } from '../src/lib/categories.js'

const hasBackend =
  Boolean(process.env.BASE_URL) ||
  Boolean(process.env.VITE_SUPABASE_URL) ||
  existsSync('.env.local')

// ---------- ฟังก์ชันล้วน (ไม่ต้องเปิดเบราว์เซอร์) ----------

test('เดาประเภทจากชื่อสินค้า (โต๊ะที่มีคำว่า "ชั้น" ยังเป็นโต๊ะ)', () => {
  expect(guessCategory('เตียงบุผ้า 5 ฟุต')).toBe('bed')
  expect(guessCategory('โต๊ะข้างไม้โอ๊ค 2 ชั้น')).toBe('table')
  expect(guessCategory('สตูลออตโตมันหนัง')).toBe('chair')
  expect(guessCategory('โซฟาหนังดึงกระดุม 2 ที่นั่ง')).toBe('chair')
  expect(guessCategory('ชั้นวางของพร้อมลิ้นชัก 4 ช่อง')).toBe('storage')
  expect(guessCategory('ตู้วางทีวี')).toBe('storage')
  expect(guessCategory('โคมไฟตั้งพื้น')).toBe('other')
})

test('เรียงราคาต่ำ → สูง และสูง → ต่ำ (ราคาเท่ากันเรียงตามชื่อ)', () => {
  const list = [
    { name: 'ข', price: 500 },
    { name: 'ก', price: 500 },
    { name: 'ค', price: 100 },
    { name: 'ง', price: 9000 },
  ]
  expect(sortProducts(list, 'price-asc').map((p) => p.name)).toEqual(['ค', 'ก', 'ข', 'ง'])
  expect(sortProducts(list, 'price-desc').map((p) => p.name)).toEqual(['ง', 'ก', 'ข', 'ค'])
  expect(list.map((p) => p.name)).toEqual(['ข', 'ก', 'ค', 'ง']) // ไม่แก้ array เดิม
})

// ---------- หน้าแคตตาล็อก ----------

const priceOf = async (card) => Number((await card.getByTestId('product-price').innerText()).replace(/[^\d.]/g, ''))

test.describe('แคตตาล็อกแยกประเภทและเรียงราคา', () => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')

  test('ค่าเริ่มต้นแสดงทุกประเภทเป็นกลุ่ม ตามลำดับประเภท และจำนวนในปุ่มตรงกับการ์ด', async ({ page }) => {
    await page.goto('/catalog')
    await expect(page.getByTestId('product-card').first()).toBeVisible()
    const sections = page.getByTestId('category-section')
    const keys = await sections.evaluateAll((els) => els.map((e) => e.dataset.category))
    expect(keys.length).toBeGreaterThanOrEqual(2)
    const order = CATEGORIES.map((c) => c.key)
    expect([...keys].sort((a, b) => order.indexOf(a) - order.indexOf(b))).toEqual(keys)
    const total = Number(await page.getByTestId('category-all').locator('.chip-count').innerText())
    await expect(page.getByTestId('product-card')).toHaveCount(total)
  })

  test('เลือกประเภท "เตียง" แล้วเหลือเฉพาะเตียง และจำค่าไว้ใน URL', async ({ page }) => {
    await page.goto('/catalog')
    await expect(page.getByTestId('product-card').first()).toBeVisible()
    const n = Number(await page.getByTestId('category-bed').locator('.chip-count').innerText())
    test.skip(n === 0, 'ยังไม่มีเตียงในฐานข้อมูล')
    await page.getByTestId('category-bed').click()
    await expect(page).toHaveURL(/category=bed/)
    await expect(page.getByTestId('category-section')).toHaveCount(1)
    await expect(page.getByTestId('category-section')).toHaveAttribute('data-category', 'bed')
    await expect(page.getByTestId('product-card')).toHaveCount(n)
    // รีเฟรชแล้วยังอยู่ที่ประเภทเดิม
    await page.reload()
    await expect(page.getByTestId('category-bed')).toHaveClass(/is-on/)
    await expect(page.getByTestId('product-card')).toHaveCount(n)
  })

  test('เรียงราคาต่ำ → สูง และสูง → ต่ำ ในทุกกลุ่ม', async ({ page }) => {
    await page.goto('/catalog')
    await expect(page.getByTestId('product-card').first()).toBeVisible()
    for (const [sort, ok] of [['price-asc', (a, b) => a <= b], ['price-desc', (a, b) => a >= b]]) {
      await page.getByTestId('sort-select').selectOption(sort)
      await expect(page).toHaveURL(new RegExp(`sort=${sort}`))
      for (const section of await page.getByTestId('category-section').all()) {
        const prices = []
        for (const card of await section.getByTestId('product-card').all()) prices.push(await priceOf(card))
        for (let i = 1; i < prices.length; i++) expect(ok(prices[i - 1], prices[i]), `${sort}: ${prices.join(', ')}`).toBe(true)
      }
    }
  })

  test('ค้นหาด้วยคำ แล้วจำนวนในปุ่มประเภทเปลี่ยนตาม', async ({ page }) => {
    await page.goto('/catalog')
    await expect(page.getByTestId('product-card').first()).toBeVisible()
    await page.getByTestId('catalog-search').fill('โต๊ะ')
    const n = Number(await page.getByTestId('category-all').locator('.chip-count').innerText())
    await expect(page.getByTestId('product-card')).toHaveCount(n)
    await expect(page.getByTestId('category-section').first()).toHaveAttribute('data-category', 'table')
  })
})
