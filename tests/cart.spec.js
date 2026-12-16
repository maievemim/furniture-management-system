import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { cartTotal } from '../src/store/cartStore.js'
import { validateCheckout } from '../src/lib/checkout.js'

const hasBackend =
  Boolean(process.env.BASE_URL) ||
  Boolean(process.env.VITE_SUPABASE_URL) ||
  existsSync('.env.local')

const baht = (text) => Number(text.replace(/[^\d.]/g, ''))

// ---------- ฟังก์ชันล้วน ----------

test('ยอดรวมตะกร้าคิดจากราคาในฐานข้อมูล × จำนวน และข้ามสินค้าที่ไม่มีแล้ว', () => {
  const products = { 1: { price: 1290 }, 2: { price: 15900 } }
  expect(cartTotal([{ productId: 1, qty: 2 }, { productId: 2, qty: 1 }, { productId: 99, qty: 5 }], products)).toBe(18480)
})

test('ตรวจที่อยู่จัดส่ง: เบอร์โทร 9–10 หลักขึ้นต้นด้วย 0 และรหัสไปรษณีย์ 5 หลัก', () => {
  const ok = {
    customer_name: 'สมชาย ใจดี', phone: '081-234-5678', address_line: '99/1 ถ.เพชรเกษม', subdistrict: 'พระปฐมเจดีย์',
    district: 'เมืองนครปฐม', province: 'นครปฐม', postal_code: '73000', note: '', payment_method: 'cod',
  }
  expect(validateCheckout(ok)).toEqual({})
  const bad = validateCheckout({ ...ok, phone: '12345', postal_code: '7300', payment_method: 'bitcoin' })
  expect(Object.keys(bad).sort()).toEqual(['payment_method', 'phone', 'postal_code'])
})

// ---------- หน้าเว็บ ----------

test.describe('ตะกร้าและสั่งซื้อ (เดโม)', () => {
  test.skip(!hasBackend, 'ยังไม่ได้ตั้งค่า Supabase')

  test('ใส่ตะกร้าจากแคตตาล็อก ปรับจำนวน ยอดรวมถูก และลบได้', async ({ page }) => {
    await page.goto('/catalog')
    const cards = page.getByTestId('product-card')
    await expect(cards.first()).toBeVisible()
    const a = cards.nth(0)
    const b = cards.nth(1)
    const priceA = baht(await a.getByTestId('product-price').innerText())
    const priceB = baht(await b.getByTestId('product-price').innerText())

    await a.getByTestId('add-to-cart').click()
    await expect(a.getByTestId('add-to-cart')).toHaveText('ใส่แล้ว ✓')
    await a.getByTestId('add-to-cart').click()
    await b.getByTestId('add-to-cart').click()
    await expect(page.getByTestId('cart-count')).toHaveText('3')

    await page.getByTestId('nav-cart').click()
    await expect(page).toHaveURL(/\/cart$/)
    await expect(page.getByTestId('demo-notice')).toBeVisible()
    await expect(page.getByTestId('cart-item')).toHaveCount(2)
    expect(baht(await page.getByTestId('cart-total').innerText())).toBe(priceA * 2 + priceB)

    // รีเฟรชแล้วตะกร้ายังอยู่
    await page.reload()
    await expect(page.getByTestId('cart-item')).toHaveCount(2)

    await page.getByTestId('cart-item').nth(1).getByTestId('cart-plus').click()
    expect(baht(await page.getByTestId('cart-total').innerText())).toBe(priceA * 2 + priceB * 2)
    await page.getByTestId('cart-item').nth(0).getByTestId('cart-remove').click()
    await expect(page.getByTestId('cart-item')).toHaveCount(1)
    expect(baht(await page.getByTestId('cart-total').innerText())).toBe(priceB * 2)
    await page.getByTestId('cart-item').nth(0).getByTestId('cart-remove').click()
    await expect(page.getByTestId('cart-empty')).toBeVisible()
    await expect(page.getByTestId('cart-count')).toHaveCount(0)
  })

  test('สั่งซื้อ: ตรวจที่อยู่ เลือกช่องทางชำระ ส่งคำสั่งซื้อ แล้วเห็นหน้าคำสั่งซื้อ และตะกร้าว่าง', async ({ page }) => {
    const orderId = '11111111-2222-4333-8444-555555555555'
    let sent = null
    // ดักคำขอไปที่ฟังก์ชันในฐานข้อมูล ไม่สร้างคำสั่งซื้อจริง
    await page.route('**/rest/v1/rpc/place_order', async (route) => {
      sent = route.request().postDataJSON()
      await route.fulfill({ json: { id: orderId, total: 1 } })
    })
    await page.route('**/rest/v1/rpc/get_order', (route) =>
      route.fulfill({
        json: {
          id: orderId, customer_name: sent.customer.customer_name, phone: sent.customer.phone,
          address_line: sent.customer.address_line, subdistrict: sent.customer.subdistrict, district: sent.customer.district,
          province: sent.customer.province, postal_code: sent.customer.postal_code, note: null,
          payment_method: sent.customer.payment_method, status: 'pending', total: 4321, created_at: new Date().toISOString(),
          items: [{ product_id: sent.items[0].product_id, sku: 'X', name: 'สินค้าทดสอบ', qty: 1, unit_price: 4321 }],
        },
      }),
    )

    await page.goto('/catalog')
    await page.getByTestId('add-to-cart').first().click()
    await page.goto('/cart')
    await page.getByTestId('go-checkout').click()
    await expect(page).toHaveURL(/\/checkout$/)

    await page.getByTestId('co-submit').click()
    await expect(page.getByTestId('checkout-form')).toContainText('กรุณากรอกชื่อ-นามสกุล')
    expect(sent).toBeNull()

    await page.getByTestId('co-name').fill('สมชาย ใจดี')
    await page.getByTestId('co-phone').fill('0812345678')
    await page.getByTestId('co-address').fill('99/1 ถ.เพชรเกษม')
    await page.getByTestId('co-subdistrict').fill('พระปฐมเจดีย์')
    await page.getByTestId('co-district').fill('เมืองนครปฐม')
    await page.getByTestId('co-province').fill('นครปฐม')
    await page.getByTestId('co-postal').fill('730')
    await page.getByTestId('co-submit').click()
    await expect(page.getByTestId('checkout-form')).toContainText('รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก')
    await page.getByTestId('co-postal').fill('73000')
    await page.getByTestId('pay-promptpay').click()
    await page.getByTestId('co-submit').click()

    await expect(page).toHaveURL(new RegExp(`/order/${orderId}$`))
    // ส่งแค่ productId + จำนวน ไม่ส่งราคา (ราคาคิดในฐานข้อมูล)
    expect(sent.items).toHaveLength(1)
    expect(Object.keys(sent.items[0]).sort()).toEqual(['product_id', 'qty'])
    expect(sent.customer.payment_method).toBe('promptpay')
    await expect(page.getByTestId('order-status')).toHaveText('รอชำระเงิน')
    await expect(page.getByTestId('pay-box')).toContainText('พร้อมเพย์')
    await expect(page.getByTestId('order-address')).toContainText('นครปฐม 73000')
    await expect(page.getByTestId('order-total')).toHaveText('4,321 บาท')
    await expect(page.getByTestId('cart-count')).toHaveCount(0)
  })

  test('หน้าจัดห้อง: ใส่ทุกชิ้นในห้องลงตะกร้า', async ({ page }) => {
    await page.goto('/planner')
    await page.getByTestId('picker').getByRole('button', { name: 'วาง' }).first().click()
    await page.getByTestId('picker').getByRole('button', { name: 'วาง' }).first().click()
    await expect(page.getByTestId('bom-row')).toHaveCount(1)
    await page.getByTestId('bom-add-cart').click()
    await expect(page.getByTestId('cart-count')).toHaveText('2')
    await page.getByTestId('bom-go-cart').click()
    await expect(page.getByTestId('cart-item')).toHaveCount(1)
    await expect(page.getByTestId('cart-qty')).toHaveValue('2')
  })

  test('ปุ่มซื้อเลยในการ์ดสินค้า: ไปหน้าสั่งซื้อพร้อมสินค้าชิ้นนั้น', async ({ page }) => {
    await page.goto('/catalog')
    const card = page.getByTestId('product-card').first()
    const name = (await card.getByTestId('product-name').innerText()).trim()
    const price = baht(await card.getByTestId('product-price').innerText())
    await card.getByTestId('buy-now').click()
    await expect(page).toHaveURL(/\/checkout$/)
    await expect(page.getByTestId('checkout-form')).toContainText(name)
    expect(baht(await page.getByTestId('co-total').innerText())).toBe(price)
    // กดซื้อเลยซ้ำจากชิ้นเดิม ต้องไม่เพิ่มจำนวน
    await page.goto('/catalog')
    await page.getByTestId('product-card').first().getByTestId('buy-now').click()
    expect(baht(await page.getByTestId('co-total').innerText())).toBe(price)
  })

  test('หน้าจัดห้อง: ซื้อทั้งหมดเลย ไปหน้าสั่งซื้อ และไม่ซ้ำกับที่ใส่ตะกร้าไปแล้ว', async ({ page }) => {
    await page.goto('/planner')
    const pickBtn = page.getByTestId('picker').getByRole('button', { name: 'วาง' }).first()
    await pickBtn.click()
    await pickBtn.click()
    await expect(page.getByTestId('bom-row')).toHaveCount(1)
    const total = baht(await page.getByTestId('bom-total').innerText())
    await expect(page.getByTestId('bom-buy')).toContainText('ทั้ง 2 ชิ้น')
    await page.getByTestId('bom-add-cart').click()
    await expect(page.getByTestId('cart-count')).toHaveText('2')
    await page.getByTestId('bom-buy-all').click()
    await expect(page).toHaveURL(/\/checkout$/)
    expect(baht(await page.getByTestId('co-total').innerText())).toBe(total)
    await expect(page.getByTestId('cart-count')).toHaveText('2')
  })
})
