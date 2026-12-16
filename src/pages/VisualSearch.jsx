import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchByEmbedding } from '../lib/products.js'
import { categoryLabel } from '../lib/categories.js'
import { decideMatch } from '../lib/visualMatch.js'
import CATEGORY_EMBEDDINGS from '../lib/categoryEmbeddings.json'
import ModelViewerDialog from '../components/ModelViewerDialog.jsx'
import ProductCard from '../components/ProductCard.jsx'

const MAX_SEARCH_IMAGE = 10 * 1024 * 1024 // รูปที่ใช้ค้นหาไม่ถูกอัปโหลดขึ้นเซิร์ฟเวอร์ จึงยอมให้ใหญ่กว่ารูปสินค้า
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// เทียบกับสินค้าทุกชิ้นที่มีข้อมูล AI (ร้านมีไม่กี่สิบชิ้น) เพื่อหาประเภทและชิ้นที่คล้ายที่สุด
const SEARCH_ALL = 200

// test ตั้ง window.__searchStallMs ให้สั้นลงได้ (จำลองอาการค้างโดยไม่ต้องรอ 60 วินาที)
const stallMs = () => window.__searchStallMs ?? 60_000

// /search ค้นหาสินค้าด้วยรูป: ถ่ายหรือเลือกรูปเฟอร์นิเจอร์ → AI (CLIP ใน browser) หาสินค้าที่หน้าตาคล้ายที่สุด 6 อันดับ
// รูปของลูกค้าไม่ถูกส่งออกจากเครื่อง ส่งไปแค่ตัวเลข 512 ค่าเพื่อเทียบกับสินค้า
export default function VisualSearch() {
  const [ai, setAi] = useState({ status: 'loading', pct: 0 }) // loading | ready | error
  const [preview, setPreview] = useState(null)
  const [status, setStatus] = useState('idle') // idle | searching | done | error
  const [result, setResult] = useState(null) // ผลจาก decideMatch
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState(null)
  const cameraRef = useRef(null)
  const fileRef = useRef(null)
  const clipRef = useRef(null)
  const lastActivityRef = useRef(Date.now()) // เวลาที่ AI มีความคืบหน้าล่าสุด
  const searchIdRef = useRef(0) // ผลค้นหาที่มาช้าหลังหมดเวลาแล้วจะถูกทิ้ง

  // โหลดโมเดล AI ทันทีที่เปิดหน้านี้ (เฉพาะหน้านี้เท่านั้น)
  useEffect(() => {
    let active = true
    import('../lib/clip.js')
      .then((clip) => {
        clipRef.current = clip
        return clip.loadClip((pct) => {
          lastActivityRef.current = Date.now()
          if (active) setAi((s) => (s.status === 'loading' ? { ...s, pct } : s))
        })
      })
      .then(() => active && setAi({ status: 'ready', pct: 100 }))
      .catch((err) => {
        console.error(err)
        if (active) setAi({ status: 'error', pct: 0 })
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  // ตัวเฝ้า: ถ้า AI ไม่มีความคืบหน้าเลย 60 วินาทีระหว่างค้นหา (เคยค้างตอนเตรียมโมเดลบนเครื่องที่ทำงานหนัก)
  // หยุดรอแล้วบอกผู้ใช้ แทนการค้างไม่มีกำหนด · นับใหม่ทุกครั้งที่ดาวน์โหลดคืบหน้า เน็ตช้าจึงไม่โดนตัด
  useEffect(() => {
    if (status !== 'searching') return
    const timer = setInterval(() => {
      if (Date.now() - lastActivityRef.current > stallMs()) {
        searchIdRef.current++
        setError('AI ใช้เวลานานผิดปกติ กรุณารีเฟรชหน้าแล้วลองใหม่อีกครั้ง (ถ้ายังไม่ได้ ลองปิดแอปอื่นที่เปิดอยู่)')
        setStatus('error')
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [status])

  async function onPick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const err = !IMAGE_TYPES.includes(file.type)
      ? 'รองรับเฉพาะรูป .jpg, .png หรือ .webp'
      : file.size > MAX_SEARCH_IMAGE
        ? 'รูปใหญ่เกิน 10 MB กรุณาเลือกรูปอื่น'
        : null
    if (err) {
      setError(err)
      setStatus('error')
      return
    }
    setPreview(URL.createObjectURL(file))
    setResult(null)
    setError('')
    setStatus('searching')
    lastActivityRef.current = Date.now()
    const id = ++searchIdRef.current
    try {
      const clip = clipRef.current ?? (await import('../lib/clip.js'))
      let vec
      try {
        vec = await clip.imageToEmbedding(file)
      } catch (e2) {
        console.error(e2)
        throw new Error('อ่านรูปนี้ไม่ได้ กรุณาลองรูปอื่น (รองรับ .jpg, .png, .webp)')
      }
      lastActivityRef.current = Date.now()
      const list = await searchByEmbedding(vec, SEARCH_ALL)
      if (id !== searchIdRef.current) return // หมดเวลาหรือมีการค้นหาใหม่แล้ว
      setResult(decideMatch(vec, list, CATEGORY_EMBEDDINGS))
      setStatus('done')
    } catch (err2) {
      if (id !== searchIdRef.current) return
      setError(err2.message)
      setStatus('error')
    }
  }

  const busy = status === 'searching'

  return (
    <section className="vsearch">
      <div className="page-intro">
        <p className="eyebrow">ค้นหาด้วย AI</p>
        <h1>ค้นหาด้วยรูปภาพ</h1>
        <p className="muted">
          ถ่ายหรือเลือกรูปเฟอร์นิเจอร์ที่ชอบ ระบบจะหาสินค้าในร้านที่หน้าตาคล้ายที่สุดให้ · รูปของคุณไม่ถูกอัปโหลดออกจากเครื่อง
        </p>
      </div>

      <div className="vsearch-top">
        <div className="panel vsearch-drop">
          <div className={`vsearch-preview${preview ? ' has-image' : ''}`}>
            {preview ? (
              <img src={preview} alt="รูปที่ใช้ค้นหา" data-testid="search-preview" />
            ) : (
              <p className="muted">ยังไม่ได้เลือกรูป</p>
            )}
            {busy && <span className="vsearch-scan" aria-hidden="true" />}
          </div>
          <div className="btn-row center">
            <button type="button" className="btn btn-pill" onClick={() => cameraRef.current.click()} disabled={busy}>
              ถ่ายรูป
            </button>
            <button type="button" className="btn btn-pill btn-outline" onClick={() => fileRef.current.click()} disabled={busy}>
              เลือกจากเครื่อง
            </button>
          </div>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onPick} />
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={onPick}
            data-testid="search-file"
          />
        </div>

        <div className="panel vsearch-status" data-testid="ai-status" data-status={ai.status}>
          <h2 className="panel-title">สถานะ AI</h2>
          {ai.status === 'loading' && (
            <>
              <p className="small">กำลังโหลด AI... {Math.round(ai.pct)}%</p>
              <div className="meter"><span style={{ width: `${ai.pct}%` }} /></div>
              <p className="muted small">ครั้งแรกต้องดาวน์โหลดราว 90 MB ครั้งต่อไปจะเร็วขึ้น เลือกรูปรอไว้ได้เลย</p>
            </>
          )}
          {ai.status === 'ready' && <p className="check-ok small">✓ พร้อมค้นหา</p>}
          {ai.status === 'error' && (
            <p className="form-error">โหลด AI ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ต หรือใช้ Chrome / Safari รุ่นใหม่ แล้วรีเฟรชหน้า</p>
          )}
          <ol className="mini-steps">
            <li>ถ่ายหรือเลือกรูปที่เห็นเฟอร์นิเจอร์ชัดๆ ชิ้นเดียว</li>
            <li>รอ AI เทียบกับสินค้าในร้าน</li>
            <li>กดดู AR หรือวางในห้องได้ทันที</li>
          </ol>
        </div>
      </div>

      {busy && <p className="muted" role="status" data-testid="search-busy">กำลังค้นหาสินค้าที่คล้าย...</p>}
      {status === 'error' && <div className="alert" role="alert" data-testid="search-error">{error}</div>}

      {status === 'done' && (
        <div className="vsearch-results">
          {!result?.furniture ? (
            <p className="muted panel" data-testid="search-empty">
              ไม่พบเฟอร์นิเจอร์ในรูปนี้ ลองถ่ายให้เห็นเฟอร์นิเจอร์ชิ้นเดียวชัด ๆ เต็มกรอบ แล้วค้นหาอีกครั้ง
            </p>
          ) : !result.best ? (
            <p className="muted panel" data-testid="search-empty">
              ร้านยังไม่มีสินค้าที่คล้ายกับรูปนี้ ลองดูสินค้าทั้งหมดใน<Link to="/catalog">แคตตาล็อก</Link>
            </p>
          ) : (
            <>
              <div className="vsearch-verdict" data-testid="search-category">
                <span className="vsearch-verdict-label">AI ตรวจพบ</span>
                <strong>{categoryLabel(result.category)}</strong>
              </div>
              <h2 className="section-title">สินค้าที่คล้ายที่สุดในร้าน</h2>
              <ul className="grid vsearch-best" data-testid="search-results">
                <ProductCard product={result.best} onView={setViewing} similarity={result.best.similarity} />
              </ul>
              <Link to={`/catalog?category=${result.category}`} className="link-quiet vsearch-more" data-testid="search-more">
                ดู{categoryLabel(result.category)}ทั้งหมดในร้าน →
              </Link>
            </>
          )}
        </div>
      )}

      {viewing && <ModelViewerDialog product={viewing} onClose={() => setViewing(null)} />}
    </section>
  )
}
