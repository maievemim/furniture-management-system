import { useEffect, useMemo } from 'react'
import { APP_LABEL, externalBrowserPlan, isIOS } from '../lib/inAppBrowser.js'

// เปิดลิงก์จากในแอป (LINE, Facebook ฯลฯ) → พาไป Safari / Chrome อัตโนมัติ ถ้าระบบไม่ยอมให้ขึ้นแถบพร้อมปุ่มให้กดเอง
export default function InAppBrowserBanner() {
  const plan = useMemo(
    () =>
      externalBrowserPlan(navigator.userAgent, window.location.href, {
        platform: navigator.platform,
        touchPoints: navigator.maxTouchPoints,
      }),
    [],
  )

  useEffect(() => {
    if (!plan?.auto) return
    // ลองพาออกอัตโนมัติครั้งเดียวต่อแท็บ กันวนซ้ำถ้าแอปไม่ยอมเปิดเบราว์เซอร์ภายนอก
    const key = 'external-browser-tried'
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    window.location.replace(plan.auto)
  }, [plan])

  if (!plan?.manual) return null
  const ios = isIOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)
  const target = ios ? 'Safari' : 'Chrome'

  return (
    <div className="inapp-banner" role="alert" data-testid="inapp-banner">
      <p>
        <strong>กำลังเปิดใน {APP_LABEL[plan.app]}</strong> ซึ่งใช้กล้องดูในห้องจริง (AR) ไม่ได้ กรุณาเปิดใน {target}
      </p>
      <a className="btn" href={plan.manual} data-testid="inapp-open">
        เปิดใน {target}
      </a>
      {ios && (
        <p className="small-note">ถ้ากดแล้วไม่เปิด: กดปุ่ม ⋯ หรือไอคอนเข็มทิศที่มุมจอ แล้วเลือก "เปิดใน Safari"</p>
      )}
    </div>
  )
}
