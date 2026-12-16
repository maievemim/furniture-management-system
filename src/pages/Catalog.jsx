import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { isSupabaseConfigured } from '../lib/supabase.js'
import { fetchProducts } from '../lib/products.js'
import ModelViewerDialog from '../components/ModelViewerDialog.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { CATEGORIES, SORTS, categoryOf, sortProducts } from '../lib/categories.js'

// /catalog รายการสินค้าแยกตามประเภท + ปุ่มดู 3D / AR และวางในห้อง
// ?category=<key> แสดงเฉพาะประเภทนั้น · ?sort=price-asc|price-desc|name เรียงในแต่ละประเภท
export default function Catalog() {
  const [products, setProducts] = useState([])
  const [viewing, setViewing] = useState(null) // สินค้าที่เปิดดูแบบ 3D
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('')
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const category = CATEGORIES.some((c) => c.key === params.get('category')) ? params.get('category') : 'all'
  const sort = SORTS.some((x) => x.key === params.get('sort')) ? params.get('sort') : 'default'
  const viewSku = params.get('view') // ?view=<sku> เปิดหน้าต่างดู 3D / AR ของสินค้าชิ้นนั้นทันที (ลิงก์สำหรับเปิดบนมือถือ)

  useEffect(() => {
    if (!viewSku || products.length === 0) return
    const p = products.find((x) => x.sku === viewSku && x.model_path)
    if (p) setViewing(p)
  }, [viewSku, products])

  function closeViewer() {
    setViewing(null)
    if (viewSku) setParam('view', null, null)
  }

  function setParam(key, value, fallback) {
    const next = new URLSearchParams(params)
    if (value === fallback) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  async function loadProducts() {
    setStatus('loading')
    try {
      setProducts(await fetchProducts())
      setStatus('ready')
    } catch (err) {
      setErrorMessage(err.message)
      setStatus('error')
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  // ค้นหาด้วยคำ → นับจำนวนแต่ละประเภท → กรองประเภทที่เลือก → แบ่งเป็นกลุ่มตามประเภท แล้วเรียงในกลุ่ม
  const matched = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
  }, [products, query])

  const counts = useMemo(() => {
    const c = {}
    for (const p of matched) c[categoryOf(p)] = (c[categoryOf(p)] ?? 0) + 1
    return c
  }, [matched])

  const groups = useMemo(
    () =>
      CATEGORIES.filter((c) => category === 'all' || c.key === category)
        .map((c) => ({ ...c, items: sortProducts(matched.filter((p) => categoryOf(p) === c.key), sort) }))
        .filter((g) => g.items.length > 0),
    [matched, category, sort],
  )
  const shown = groups.reduce((n, g) => n + g.items.length, 0)

  return (
    <section className="catalog">
      <header className="catalog-hero">
        <div className="catalog-hero-text">
          <p className="catalog-hero-eyebrow">คอลเลกชันของร้าน</p>
          <h1>แคตตาล็อกสินค้า</h1>
          <p className="catalog-hero-lead">
            เฟอร์นิเจอร์คัดสรรสำหรับทุกห้อง แสดงขนาดจริงทุกชิ้น ลองวางในห้องของคุณก่อนตัดสินใจ
          </p>
        </div>
        <div className="catalog-hero-search">
          <input
            type="search"
            className="search"
            placeholder="ค้นหาชื่อหรือรหัสสินค้า"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="ค้นหาชื่อหรือรหัสสินค้า"
            data-testid="catalog-search"
          />
          <Link to="/search" className="catalog-hero-link">หรือค้นหาด้วยรูปภาพ →</Link>
        </div>
      </header>
      <ul className="catalog-perks" aria-label="จุดเด่น">
        <li><strong>ขนาดจริงทุกชิ้น</strong><span>วัดจากสินค้าจริง ไม่ต้องเดา</span></li>
        <li><strong>ดูในห้องจริงด้วย AR</strong><span>ส่องผ่านกล้องมือถือ ไม่ต้องติดตั้งแอป</span></li>
        <li><strong>จัดห้อง 3D ก่อนซื้อ</strong><span>ลองวางทั้งห้อง แล้วซื้อทุกชิ้นได้ในครั้งเดียว</span></li>
      </ul>

      {status === 'ready' && products.length > 0 && (
        <div className="catalog-tools">
          <div className="choices" role="radiogroup" aria-label="ประเภทสินค้า" data-testid="category-filter">
            {[{ key: 'all', label: 'ทั้งหมด' }, ...CATEGORIES].map((c) => {
              const n = c.key === 'all' ? matched.length : counts[c.key] ?? 0
              if (c.key === 'other' && n === 0) return null
              return (
                <label key={c.key} className={`chip${category === c.key ? ' is-on' : ''}`} data-testid={`category-${c.key}`}>
                  <input
                    type="radio"
                    name="category"
                    checked={category === c.key}
                    onChange={() => setParam('category', c.key, 'all')}
                  />
                  {c.label} <span className="chip-count">{n}</span>
                </label>
              )
            })}
          </div>
          <label className="sort-field">
            <span>เรียงตาม</span>
            <select value={sort} onChange={(e) => setParam('sort', e.target.value, 'default')} data-testid="sort-select">
              {SORTS.map((x) => (
                <option key={x.key} value={x.key}>{x.label}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      {status === 'loading' && <p className="muted" data-testid="catalog-loading">กำลังโหลด...</p>}

      {status === 'error' && (
        <div className="alert" role="alert" data-testid="catalog-error">
          <p>{errorMessage}</p>
          {isSupabaseConfigured && (
            <button type="button" className="btn" onClick={loadProducts}>ลองใหม่</button>
          )}
        </div>
      )}

      {status === 'ready' && shown === 0 && (
        <p className="muted" data-testid="catalog-empty">
          {products.length === 0
            ? 'ยังไม่มีสินค้าในระบบ'
            : matched.length === 0
              ? 'ไม่พบสินค้าที่ค้นหา'
              : 'ไม่มีสินค้าในประเภทนี้'}
        </p>
      )}

      {status === 'ready' && shown > 0 && (
        <div className="catalog-groups" data-testid="product-list">
          {groups.map((g) => (
            <section key={g.key} className="catalog-group" data-testid="category-section" data-category={g.key}>
              <h2 className="catalog-group-title">
                <span>{g.label}</span> <span className="catalog-group-count">{g.items.length} รายการ</span>
              </h2>
              <ul className="grid">
                {g.items.map((p) => (
                  <ProductCard key={p.id} product={p} onView={setViewing} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {viewing && <ModelViewerDialog product={viewing} onClose={closeViewer} />}
    </section>
  )
}
