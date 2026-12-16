import { test, expect } from '@playwright/test'
import { detectInAppBrowser, externalBrowserPlan } from '../src/lib/inAppBrowser.js'

const UA = {
  safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  lineIOS: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.20.0',
  fbIOS: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0.0]',
  messengerAndroid: 'Mozilla/5.0 (Linux; Android 14; 23078PND5G Build/UKQ1; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/480.0.0.0;]',
  fbAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]',
}
const HREF = 'https://example.vercel.app/catalog?view=CH-101'

// ---------- ฟังก์ชันล้วน ----------

test('แยกเบราว์เซอร์ในแอปออกจากเบราว์เซอร์ปกติ', () => {
  expect(detectInAppBrowser(UA.safari)).toBeNull()
  expect(detectInAppBrowser(UA.chromeAndroid)).toBeNull()
  expect(detectInAppBrowser(UA.lineIOS)).toBe('line')
  expect(detectInAppBrowser(UA.fbIOS)).toBe('facebook')
  expect(detectInAppBrowser(UA.fbAndroid)).toBe('facebook')
  expect(detectInAppBrowser(UA.messengerAndroid)).toBe('messenger')
  expect(externalBrowserPlan(UA.safari, HREF)).toBeNull()
})

test('LINE: เปิดเบราว์เซอร์ภายนอกอัตโนมัติด้วย openExternalBrowser=1 และไม่วนซ้ำ', () => {
  const plan = externalBrowserPlan(UA.lineIOS, HREF)
  expect(plan.auto).toBe('https://example.vercel.app/catalog?view=CH-101&openExternalBrowser=1')
  const again = externalBrowserPlan(UA.lineIOS, plan.auto)
  expect(again.auto).toBeNull()
})

test('Android ในแอป: เปิด Chrome ด้วย intent พร้อมลิงก์สำรอง', () => {
  const plan = externalBrowserPlan(UA.fbAndroid, HREF)
  expect(plan.auto).toMatch(/^intent:\/\/example\.vercel\.app\/catalog\?view=CH-101#Intent;scheme=https;package=com\.android\.chrome;/)
  expect(plan.auto).toContain(`S.browser_fallback_url=${encodeURIComponent(HREF)}`)
})

test('iPhone ในแอปอื่น: เปิดเองอัตโนมัติไม่ได้ ให้ปุ่มเปิด Safari', () => {
  const plan = externalBrowserPlan(UA.fbIOS, HREF)
  expect(plan.auto).toBeNull()
  expect(plan.manual).toBe(`x-safari-${HREF}`)
})

// ---------- หน้าเว็บ ----------

test.describe('เปิดลิงก์จาก LINE', () => {
  test.use({ userAgent: UA.lineIOS })
  test('พาไปเปิดในเบราว์เซอร์ภายนอกอัตโนมัติ (เติม openExternalBrowser=1) โดยหน้าเดิมไม่หาย', async ({ page }) => {
    await page.goto('/catalog?view=CH-101')
    await expect(page).toHaveURL(/\/catalog\?view=CH-101&openExternalBrowser=1$/)
    await expect(page.getByTestId('inapp-banner')).toHaveCount(0)
  })
})

test.describe('เปิดลิงก์จาก Facebook บน iPhone', () => {
  test.use({ userAgent: UA.fbIOS })
  test('ขึ้นแถบพร้อมปุ่มเปิดใน Safari', async ({ page }) => {
    await page.goto('/')
    const banner = page.getByTestId('inapp-banner')
    await expect(banner).toContainText('Facebook')
    await expect(banner.getByTestId('inapp-open')).toHaveText('เปิดใน Safari')
    await expect(banner.getByTestId('inapp-open')).toHaveAttribute('href', /^x-safari-https?:\/\//)
  })
})
