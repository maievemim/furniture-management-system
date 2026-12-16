import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'

// มี Supabase ให้ต่อหรือไม่ (env ใน CI หรือไฟล์ .env.local บนเครื่อง หรือยิงไป staging)
const hasBackend =
  Boolean(process.env.BASE_URL) ||
  Boolean(process.env.VITE_SUPABASE_URL) ||
  existsSync('.env.local')

test('หน้าแรก: ชื่อระบบ ภาพใหญ่ และ 3 ฟีเจอร์พร้อมขั้นตอน ไม่มีรายการสินค้า', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('ระบบการจัดการการวางเฟอร์นิเจอร์เสมือนจริง')
  await expect(page.getByTestId('brand')).toContainText('เฟอร์นิเจอร์เสมือนจริง')
  await expect(page.getByTestId('hero-start')).toBeVisible()
  await expect(page.getByTestId('feature')).toHaveCount(3)
  for (const f of await page.getByTestId('feature').all()) {
    expect(await f.locator('.feature-steps li').count()).toBeGreaterThanOrEqual(3)
  }
  await expect(page.getByTestId('product-card')).toHaveCount(0)
  await page.getByTestId('feature-cta-search').click()
  await expect(page).toHaveURL(/\/search$/)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(overflow).toBe(false)
})

test('เปิดหน้าแคตตาล็อกได้ และไม่มี scroll แนวนอน', async ({ page }) => {
  await page.goto('/catalog')
  await expect(page.getByRole('heading', { name: 'แคตตาล็อกสินค้า' })).toBeVisible()
  // ต้องแสดงรายการสินค้า หรือข้อความ error ภาษาไทย ห้ามค้างที่ "กำลังโหลด..."
  await expect(page.getByTestId('product-list').or(page.getByTestId('catalog-error')).or(page.getByTestId('catalog-empty'))).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(overflow).toBe(false)
})

test('แคตตาล็อกแสดงชื่อ ราคา (บาทมีคอมมา) และขนาดสินค้า', async ({ page }) => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
  await page.goto('/catalog')
  const cards = page.getByTestId('product-card')
  await expect(cards.first()).toBeVisible()
  expect(await cards.count()).toBeGreaterThanOrEqual(1)
  await expect(cards.first().getByTestId('product-price')).toHaveText(/^[\d,]+(\.\d+)? บาท$/)
  await expect(cards.first()).toContainText('ซม.')
})

test('ค้นหาสินค้าด้วยคำที่ไม่มีอยู่ แล้วขึ้นว่าไม่พบ', async ({ page }) => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
  await page.goto('/catalog')
  await expect(page.getByTestId('product-card').first()).toBeVisible()
  await page.getByTestId('catalog-search').fill('zzzz-ไม่มีสินค้านี้')
  await expect(page.getByTestId('catalog-empty')).toHaveText('ไม่พบสินค้าที่ค้นหา')
})

test('รีเฟรชหน้าที่ไม่ใช่หน้าแรกแล้วไม่เจอ 404', async ({ page }) => {
  await page.goto('/planner')
  await expect(page.getByRole('heading', { name: 'จัดห้อง 3D' })).toBeVisible()
})

test('กดดูแบบ 3D แล้วโหลดโมเดล .glb ได้ และตั้ง AR เป็นขนาดคงที่', async ({ page }) => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
  await page.goto('/catalog')
  await page.getByTestId('view-3d').first().click()
  const dialog = page.getByTestId('model-dialog')
  await expect(dialog).toBeVisible()
  const viewer = dialog.getByTestId('model-viewer')
  // React ตั้ง src เป็น property ของ custom element ไม่ใช่ attribute
  expect(await viewer.evaluate((el) => el.src)).toMatch(/\.glb$/)
  await expect(viewer).toHaveAttribute('ar-scale', 'fixed')
  // ต้องเปิดโหมด AR จริง (เคยพลาดเป็น el.ar = "" ทำให้ AR ถูกปิดทุกเครื่อง)
  expect(await viewer.evaluate((el) => el.ar)).toBe(true)
  // Android เปิด AR ด้วย Scene Viewer ก่อน (ไม่ใช้ WebXR ในหน้าต่าง dialog)
  await expect(viewer).toHaveAttribute('ar-modes', /^scene-viewer/)
  await expect(viewer).toHaveAttribute('data-status', 'ready', { timeout: 20_000 })
  // iPhone: ถ้ามีไฟล์ .usdz คู่กับโมเดล ต้องส่งให้ Quick Look ผ่าน ios-src
  const usdz = (await viewer.evaluate((el) => el.src)).replace('/glb/', '/usdz/').replace(/\.glb$/, '.usdz')
  if ((await page.request.head(usdz)).ok()) await expect(viewer).toHaveAttribute('ios-src', usdz)
  // ปุ่ม AR แสดงทุกอุปกรณ์ · คอมพิวเตอร์เปิด AR ไม่ได้: กดแล้วต้องบอกให้เปิดบนมือถือ พร้อมลิงก์ที่เปิดสินค้าชิ้นนี้ได้ทันที
  await expect(dialog.getByTestId('ar-unavailable')).toHaveCount(0)
  await dialog.getByTestId('ar-open').click()
  await expect(dialog.getByTestId('ar-unavailable')).toContainText('ใช้ได้บนมือถือเท่านั้น')
  await expect(dialog.getByTestId('ar-link')).toHaveValue(/\/catalog\?view=/)
  await dialog.getByRole('button', { name: 'ปิด' }).click()
  await expect(dialog).toBeHidden()
})

test('หน้าแรก: รูปประกอบทุกรูปโหลดได้ (ไม่มีรูปแตก)', async ({ page }) => {
  await page.goto('/')
  const imgs = page.locator('main img')
  await expect(imgs.first()).toBeVisible()
  for (const img of await imgs.all()) {
    await img.scrollIntoViewIfNeeded()
    await expect
      .poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0), { message: await img.getAttribute('src') })
      .toBe(true)
  }
})

test('ลิงก์ /catalog?view=<sku> เปิดหน้าต่างดู 3D ของสินค้าชิ้นนั้น และปิดแล้วลิงก์กลับเป็นปกติ', async ({ page }) => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
  await page.goto('/catalog')
  const card = page.getByTestId('product-card').filter({ has: page.getByTestId('view-3d') }).first()
  const sku = (await card.locator('.sku').innerText()).trim()
  const name = (await card.getByTestId('product-name').innerText()).trim()
  await page.goto(`/catalog?view=${encodeURIComponent(sku)}`)
  const dialog = page.getByTestId('model-dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.viewer-title')).toHaveText(name)
  await dialog.getByRole('button', { name: 'ปิด' }).click()
  await expect(dialog).toBeHidden()
  await expect(page).not.toHaveURL(/view=/)
})

test.describe('iPhone', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  })

  test('กดปุ่ม AR แล้วเปิด Quick Look ด้วยไฟล์ .usdz ขนาดคงที่ ไม่ขึ้นคำแนะนำให้เปิดบนมือถือ', async ({ page }) => {
    test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
    // จับลิงก์ rel="ar" ที่ถูกกด แทนการเปิด Quick Look จริง (เบราว์เซอร์ทดสอบไม่มี AR)
    await page.addInitScript(() => {
      window.__arClicks = []
      HTMLAnchorElement.prototype.click = function () {
        window.__arClicks.push({ rel: this.rel, href: this.href, hasImg: Boolean(this.querySelector('img')) })
      }
    })
    await page.goto('/catalog')
    await page.getByTestId('view-3d').first().click()
    const dialog = page.getByTestId('model-dialog')
    await dialog.getByTestId('ar-open').click()
    // ครั้งแรกต้องบอกก่อนว่าจะขอใช้กล้อง ยังไม่เปิด AR
    await expect(dialog.getByTestId('ar-camera')).toContainText('อนุญาต')
    expect(await page.evaluate(() => window.__arClicks)).toHaveLength(0)
    await dialog.getByTestId('ar-start').click()
    await expect(dialog.getByTestId('ar-camera')).toHaveCount(0)
    const clicks = await page.evaluate(() => window.__arClicks)
    expect(clicks).toHaveLength(1)
    expect(clicks[0]).toMatchObject({ rel: 'ar', hasImg: true })
    expect(clicks[0].href).toMatch(/\/usdz\/.+\.usdz#allowsContentScaling=0$/)
    await expect(dialog.getByTestId('ar-unavailable')).toHaveCount(0)
  })
})

test.describe('Android Chrome', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  })

  test('กดปุ่ม AR แล้วเปิด Scene Viewer ด้วยไฟล์ .glb ขนาดคงที่', async ({ page }) => {
    test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
    // จับลิงก์ intent ที่ model-viewer กด แทนการเปิดแอป Scene Viewer จริง
    await page.addInitScript(() => {
      window.__arClicks = []
      HTMLAnchorElement.prototype.click = function () {
        window.__arClicks.push(this.href)
      }
    })
    await page.goto('/catalog')
    await page.getByTestId('view-3d').first().click()
    const dialog = page.getByTestId('model-dialog')
    await expect(dialog.getByTestId('model-viewer')).toHaveAttribute('data-status', 'ready', { timeout: 20_000 })
    await expect.poll(() => dialog.getByTestId('model-viewer').evaluate((el) => el.canActivateAR)).toBe(true)
    await dialog.getByTestId('ar-open').click()
    await dialog.getByTestId('ar-start').click()
    await expect(dialog.getByTestId('ar-unavailable')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.__arClicks.length)).toBe(1)
    const href = await page.evaluate(() => window.__arClicks[0])
    expect(href).toMatch(/^intent:\/\/arvr\.google\.com\/scene-viewer\/1\.\d\?/)
    expect(href).toMatch(/file=[^&]+\.glb/)
    expect(href).toContain('resizable=false') // ar-scale="fixed": ย่อ/ขยายไม่ได้
    // ในเทสแอป AR ไม่ได้เปิดจริง (หน้าเว็บยังแสดงอยู่) → ต้องบอกวิธีแก้ เช่น ติดตั้ง Google Play Services for AR
    await expect(dialog.getByTestId('ar-app-missing')).toContainText('Google Play Services for AR', { timeout: 6000 })
  })

  test('แอป AR เปิดแล้วปิดทันที (จอดำแวบเดียวแล้วกลับมาที่เว็บ) ต้องบอกวิธีแก้', async ({ page }) => {
    test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')
    await page.addInitScript(() => {
      HTMLAnchorElement.prototype.click = function () {}
      // จำลองสถานะการแสดงผลของหน้าเว็บ (ออกไปแอปอื่นแล้วกลับมา)
      let state = 'visible'
      Object.defineProperty(document, 'visibilityState', { get: () => state, configurable: true })
      window.__setVisibility = (v) => {
        state = v
        document.dispatchEvent(new Event('visibilitychange'))
      }
    })
    await page.goto('/catalog')
    await page.getByTestId('view-3d').first().click()
    const dialog = page.getByTestId('model-dialog')
    await expect.poll(() => dialog.getByTestId('model-viewer').evaluate((el) => el.canActivateAR), { timeout: 20_000 }).toBe(true)
    await dialog.getByTestId('ar-open').click()
    await dialog.getByTestId('ar-start').click()
    await page.evaluate(() => window.__setVisibility('hidden'))
    await page.waitForTimeout(500)
    await page.evaluate(() => window.__setVisibility('visible'))
    await expect(dialog.getByTestId('ar-app-missing')).toContainText('เปิดแล้วปิดทันที')
  })
})
