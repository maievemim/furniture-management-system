// เบราว์เซอร์ในแอป (LINE, Facebook, Messenger, Instagram, TikTok) เปิด AR ไม่ได้
// → พาไปเปิดใน Safari (iPhone) หรือ Chrome (Android) ให้อัตโนมัติเท่าที่ระบบยอม
// ฟังก์ชันในไฟล์นี้รับ userAgent / URL เป็นพารามิเตอร์ จึงทดสอบได้โดยไม่ต้องเปิดเบราว์เซอร์

const IN_APP = [
  ['line', /\bLine\//i],
  // Messenger ต้องมาก่อน Facebook (userAgent ของ Messenger มี FBAN/FB_IAB เหมือนกัน)
  ['messenger', /Messenger|MESSENGER|Orca-Android/i],
  ['facebook', /FBAN|FBAV|FB_IAB|FBIOS/i],
  ['instagram', /Instagram/i],
  ['tiktok', /BytedanceWebview|musical_ly|TikTok/i],
]

export const isIOS = (ua, platform = '', touchPoints = 0) =>
  /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && touchPoints > 1)
export const isAndroid = (ua) => /Android/i.test(ua)

// ชื่อแอปที่เปิดลิงก์อยู่ หรือ null ถ้าเป็นเบราว์เซอร์ปกติ
export function detectInAppBrowser(ua = '') {
  return IN_APP.find(([, re]) => re.test(ua))?.[0] ?? null
}

// วิธีพาออกไปเบราว์เซอร์ปกติ: { auto: URL ที่เปลี่ยนหน้าไปได้ทันที | null, manual: URL สำหรับปุ่มให้ผู้ใช้กด | null }
export function externalBrowserPlan(ua, href, { platform = '', touchPoints = 0 } = {}) {
  const app = detectInAppBrowser(ua)
  if (!app) return null
  const url = new URL(href)
  if (app === 'line') {
    // LINE รองรับเป็นทางการ: เปิดลิงก์ที่มี openExternalBrowser=1 ในเบราว์เซอร์หลักของเครื่อง
    if (url.searchParams.get('openExternalBrowser') === '1') return { app, auto: null, manual: null }
    url.searchParams.set('openExternalBrowser', '1')
    return { app, auto: url.toString(), manual: url.toString() }
  }
  if (isAndroid(ua)) {
    // Android: intent เปิด Chrome ถ้าไม่มี Chrome จะเปิดเบราว์เซอร์หลักแทน (browser_fallback_url)
    const intent =
      `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${url.protocol.replace(':', '')};` +
      `package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url.toString())};end`
    return { app, auto: intent, manual: intent }
  }
  if (isIOS(ua, platform, touchPoints)) {
    // iPhone: Apple ไม่ให้เว็บสั่งเปิด Safari เอง ใช้ x-safari-https:// ได้เมื่อผู้ใช้กดปุ่ม (iOS 17 ขึ้นไป)
    return { app, auto: null, manual: `x-safari-${url.toString()}` }
  }
  return { app, auto: null, manual: null }
}

export const APP_LABEL = {
  line: 'LINE',
  facebook: 'Facebook',
  messenger: 'Messenger',
  instagram: 'Instagram',
  tiktok: 'TikTok',
}
