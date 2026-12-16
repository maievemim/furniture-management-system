import { useEffect, useRef, useState } from 'react'
import { publicModelUrl } from '../lib/supabase.js'
import { formatDimensions } from '../lib/format.js'
import { usdzPathFor } from '../lib/usdz.js'

// iPhone / iPad (iPadOS แสดงตัวเป็น Mac แต่มีจอสัมผัส)
const IS_IOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

const IS_ANDROID = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)

// เปิด AR Quick Look ของ Apple ตรง ๆ: ลิงก์ rel="ar" ที่มีรูปอยู่ข้างใน ชี้ไปที่ไฟล์ .usdz
// allowsContentScaling=0 = ห้ามย่อ/ขยาย (ขนาดจริงเสมอ เหมือน ar-scale="fixed")
function openQuickLook(usdzUrl) {
  const a = document.createElement('a')
  a.rel = 'ar'
  a.href = `${usdzUrl}#allowsContentScaling=0`
  a.appendChild(document.createElement('img'))
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  setTimeout(() => a.remove(), 1000)
}

// หน้าต่างดูโมเดล 3D ของสินค้า 1 ชิ้น (หมุน/ซูมกล้องได้ แต่ขนาดโมเดลคงที่ตามของจริง)
// โหลดไลบรารี model-viewer เฉพาะตอนเปิดครั้งแรก เพื่อไม่ให้หน้าแคตตาล็อกช้า
// AR: Android ใช้ Scene Viewer (แอปของ Google, อ่าน texture ได้แค่ PNG/JPEG) ก่อน WebXR เพราะ WebXR ในหน้าต่าง
// <dialog> อาจถูกชั้น dialog บังจนเห็นแต่กล้อง · iPhone ใช้ Quick Look (model-viewer แปลงเป็น USDZ ให้เอง)
export default function ModelViewerDialog({ product, onClose }) {
  const dialogRef = useRef(null)
  const viewerRef = useRef(null)
  const [libReady, setLibReady] = useState(Boolean(customElements.get('model-viewer')))
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [iosSrc, setIosSrc] = useState(null) // ไฟล์ .usdz ที่เตรียมไว้ (AR บน iPhone)
  const [arFailed, setArFailed] = useState(false)
  const [arAvailable, setArAvailable] = useState(null) // false = อุปกรณ์นี้เปิด AR ไม่ได้ (เช่น คอมพิวเตอร์)
  const [copied, setCopied] = useState(false)
  const [showArHelp, setShowArHelp] = useState(false)
  const [askCamera, setAskCamera] = useState(false) // หน้าต่างแจ้งก่อนเปิดกล้อง
  const [arAppMissing, setArAppMissing] = useState(null) // Android: 'notopened' | 'closed' (แอป AR ของ Google ไม่ทำงาน)
  const watchRef = useRef(null)

  // Android เปิด AR ด้วยแอปของ Google (Scene Viewer) ถ้าแอปเปิดขึ้นมา หน้าเว็บจะถูกซ่อน
  // - 3 วินาทีแล้วหน้าเว็บยังไม่ถูกซ่อน → แอปไม่เปิด ('notopened')
  // - หน้าเว็บถูกซ่อนแล้วกลับมาภายใน 4 วินาที (จอดำแวบเดียว) → แอปเปิดแล้วปิดทันที ('closed')
  // ทั้งสองกรณีบอกวิธีแก้ (ติดตั้ง ARCore ฯลฯ) ถ้าผู้ใช้อยู่ในแอป AR นานกว่านั้นถือว่าใช้งานได้
  function watchArAppLaunch() {
    clearTimeout(watchRef.current)
    let hiddenAt = 0
    const onChange = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt < 4000) {
        cleanup()
        setArAppMissing('closed')
      }
    }
    const cleanup = () => {
      clearTimeout(watchRef.current)
      document.removeEventListener('visibilitychange', onChange)
    }
    document.addEventListener('visibilitychange', onChange)
    watchRef.current = setTimeout(() => {
      if (!hiddenAt) {
        cleanup()
        setArAppMissing('notopened')
      } else {
        // อยู่ในแอป AR เกิน 3 วินาทีแล้ว รอดูอีกพัก แล้วเลิกเฝ้า
        watchRef.current = setTimeout(cleanup, 5000)
      }
    }, 3000)
  }
  useEffect(() => () => clearTimeout(watchRef.current), [])
  const shareUrl = `${window.location.origin}/catalog?view=${encodeURIComponent(product.sku)}`

  // model-viewer ซ่อนปุ่ม AR เองบนอุปกรณ์ที่ไม่รองรับ → บอกผู้ใช้ให้เปิดบนมือถือแทนการซ่อนเงียบ ๆ
  useEffect(() => {
    if (status !== 'ready') return
    const t = setTimeout(() => setArAvailable(Boolean(viewerRef.current?.canActivateAR)), 300)
    return () => clearTimeout(t)
  }, [status, iosSrc])

  // ปุ่ม AR ของเราเอง (แสดงตลอด): อุปกรณ์ที่รองรับ → เปิด AR · ไม่รองรับ → บอกวิธีเปิดบนมือถือ
  // iPhone: ใช้ไฟล์ .usdz ที่เตรียมไว้เปิด Quick Look เอง ไม่พึ่งการตรวจอุปกรณ์ของ model-viewer (เคยตรวจพลาดบน Safari)
  const usdzUrl = publicModelUrl(usdzPathFor(product.model_path))
  const canOpenAR = () => Boolean((IS_IOS && usdzUrl) || viewerRef.current?.canActivateAR)

  // เปิด AR จริง (ต้องเรียกจากการกดปุ่มโดยตรง ไม่อย่างนั้น Safari/Chrome จะไม่ยอมเปิด)
  function launchAR() {
    setAskCamera(false)
    sessionStorage.setItem('ar-camera-ok', '1')
    setArAppMissing(null)
    if (IS_IOS && usdzUrl) {
      openQuickLook(usdzUrl)
    } else {
      viewerRef.current?.activateAR()
      if (IS_ANDROID) watchArAppLaunch()
    }
  }

  // กดปุ่ม AR: ครั้งแรกบอกก่อนว่ามือถือจะขอใช้กล้อง (เว็บอนุญาตแทนไม่ได้ ต้องให้ผู้ใช้กด "อนุญาต" เอง)
  function openAR() {
    if (!canOpenAR()) {
      setShowArHelp(true)
      return
    }
    setShowArHelp(false)
    if (sessionStorage.getItem('ar-camera-ok')) launchAR()
    else setAskCamera(true)
  }
  const debugAR = new URLSearchParams(window.location.search).get('debug') === 'ar'

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  // มีไฟล์ .usdz คู่กับโมเดลไหม ถ้ามีให้ Quick Look ใช้ไฟล์นี้ (ไม่ต้องแปลงในมือถือตอนกดปุ่ม ซึ่งช้าและล้มบ่อย)
  useEffect(() => {
    const url = publicModelUrl(usdzPathFor(product.model_path))
    if (!url) return
    let alive = true
    fetch(url, { method: 'HEAD' })
      .then((r) => alive && r.ok && setIosSrc(url))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [product.model_path])

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  useEffect(() => {
    if (libReady) return
    import('@google/model-viewer')
      .then(() => setLibReady(true))
      .catch((err) => {
        console.error(err)
        setStatus('error')
      })
  }, [libReady])

  useEffect(() => {
    const el = viewerRef.current
    if (!el) return
    const onLoad = () => setStatus('ready')
    const onError = () => setStatus('error')
    const onArStatus = (e) => setArFailed(e.detail?.status === 'failed')
    el.addEventListener('load', onLoad)
    el.addEventListener('error', onError)
    el.addEventListener('ar-status', onArStatus)
    return () => {
      el.removeEventListener('load', onLoad)
      el.removeEventListener('error', onError)
      el.removeEventListener('ar-status', onArStatus)
    }
  }, [libReady])

  const src = publicModelUrl(product.model_path)

  return (
    <dialog
      ref={dialogRef}
      className="viewer-dialog"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
      data-testid="model-dialog"
    >
      <div className="viewer-head">
        <div>
          <h2 className="viewer-title">{product.name}</h2>
          <p className="muted viewer-dims">ขนาดจริง (ก×ล×ส) {formatDimensions(product)}</p>
        </div>
        <button type="button" className="btn-close" onClick={() => dialogRef.current.close()} aria-label="ปิด">
          ✕
        </button>
      </div>

      <div className="viewer-stage">
        {libReady && (
          <model-viewer
            ref={viewerRef}
            src={src}
            poster={publicModelUrl(product.thumbnail_url) ?? undefined}
            ios-src={iosSrc ?? undefined}
            alt={`โมเดล 3D ของ ${product.name}`}
            camera-controls=""
            touch-action="pan-y"
            shadow-intensity="1"
            // ต้องเป็น true: React 19 ตั้งค่าเป็น property ของ element ถ้าเขียน ar="" จะได้ el.ar = "" (เท็จ) AR จะถูกปิด
            ar={true}
            ar-modes="scene-viewer webxr quick-look"
            ar-scale="fixed"
            data-testid="model-viewer"
            data-status={status}
            style={{ '--ar-button-display': 'none' }}
          />
        )}
        {status === 'loading' && <p className="viewer-msg" data-testid="model-loading">กำลังโหลด...</p>}
        {arFailed && (
          <p className="viewer-msg alert" role="alert" data-testid="ar-failed">
            เปิด AR ไม่สำเร็จ ลองเปิดหน้านี้ใน Chrome (Android) หรือ Safari (iPhone) แล้วกดอีกครั้ง
          </p>
        )}
        {status === 'error' && (
          <p className="viewer-msg alert" role="alert">โหลดโมเดล 3D ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>
        )}
      </div>
      {status === 'ready' && (
        <div className="ar-bar">
          <button type="button" className="btn ar-open" onClick={openAR} data-testid="ar-open">
            ดูในห้องจริง (AR)
          </button>
        </div>
      )}
      {arAppMissing && (
        <div className="ar-note" role="alert" data-testid="ar-app-missing">
          <p>
            <strong>{arAppMissing === 'closed' ? 'แอป AR ของ Google เปิดแล้วปิดทันที' : 'แอป AR ของ Google ไม่เปิด'}</strong>{' '}
            ลองทีละข้อ แล้วกด "ดูในห้องจริง (AR)" อีกครั้ง
          </p>
          <ol>
            <li>
              ติดตั้งหรืออัปเดต{' '}
              <a href="https://play.google.com/store/apps/details?id=com.google.ar.core" target="_blank" rel="noreferrer">
                Google Play Services for AR
              </a>
            </li>
            <li>
              อัปเดตแอป{' '}
              <a href="https://play.google.com/store/apps/details?id=com.google.android.googlequicksearchbox" target="_blank" rel="noreferrer">
                Google
              </a>{' '}
              และตรวจว่าแอป Google ไม่ได้ถูกปิดไว้ในการตั้งค่า
            </li>
            <li>
              มือถือบางรุ่นไม่รองรับ AR ของ Google ดู{' '}
              <a href="https://developers.google.com/ar/devices" target="_blank" rel="noreferrer">
                รายชื่อรุ่นที่รองรับ
              </a>
            </li>
          </ol>
        </div>
      )}
      {askCamera && (
        <div className="ar-note ar-camera" role="dialog" aria-label="ขอใช้กล้อง" data-testid="ar-camera">
          <p>
            <strong>📷 ดูในห้องจริงต้องใช้กล้องหลังของมือถือ</strong>
          </p>
          <ol>
            <li>ถ้ามีหน้าต่างถามสิทธิ์ใช้กล้อง ให้กด <strong>"อนุญาต"</strong></li>
            <li>ส่องกล้องไปที่พื้น แล้วขยับมือถือช้า ๆ จนสินค้าวางลงบนพื้น</li>
            <li>สินค้าแสดงขนาดจริงเสมอ ย่อหรือขยายไม่ได้</li>
          </ol>
          <div className="btn-row">
            <button type="button" className="btn" onClick={launchAR} data-testid="ar-start">
              เปิดกล้อง
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setAskCamera(false)}>
              ยกเลิก
            </button>
          </div>
        </div>
      )}
      {debugAR && (
        <pre className="ar-debug" data-testid="ar-debug">
          {[
            `userAgent: ${navigator.userAgent}`,
            `iOS: ${IS_IOS} · relList ar: ${Boolean(document.createElement('a').relList?.supports?.('ar'))}`,
            `canActivateAR: ${viewerRef.current?.canActivateAR} · ios-src: ${iosSrc ?? '-'}`,
            `usdz: ${usdzUrl ?? '-'}`,
          ].join('\n')}
        </pre>
      )}
      {showArHelp && arAvailable === false && (
        <div className="ar-note" data-testid="ar-unavailable">
          <p>
            <strong>ดูในห้องจริง (AR) ใช้ได้บนมือถือเท่านั้น</strong> เปิดลิงก์นี้ด้วย Chrome (Android) หรือ
            Safari (iPhone) แล้วกดปุ่ม "ดูในห้องจริง (AR)"
          </p>
          <div className="share-row">
            <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} aria-label="ลิงก์สินค้าสำหรับเปิดบนมือถือ" data-testid="ar-link" />
            <button type="button" className="btn btn-outline" onClick={copyLink}>
              {copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
            </button>
          </div>
        </div>
      )}
      <p className="muted viewer-hint">ลากเพื่อหมุน · ใช้สองนิ้วหรือล้อเมาส์เพื่อซูมกล้อง</p>
    </dialog>
  )
}
