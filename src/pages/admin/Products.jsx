import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, publicModelUrl } from '../../lib/supabase.js'
import { fetchProducts } from '../../lib/products.js'
import { CATEGORIES, categoryLabel, categoryOf } from '../../lib/categories.js'
import { removeFromModels } from '../../lib/uploads.js'
import { usdzPathFor } from '../../lib/usdz.js'
import { formatBaht, formatDimensions } from '../../lib/format.js'
import ProductForm from './ProductForm.jsx'
import AiIndexPanel from './AiIndexPanel.jsx'

export default function Products() {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [editing, setEditing] = useState(undefined) // undefined = ปิดฟอร์ม, null = เพิ่มใหม่, object = แก้ไข
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [view, setView] = useState(() => localStorage.getItem('admin-products-view') ?? 'grid') // grid | table

  function changeView(v) {
    setView(v)
    localStorage.setItem('admin-products-view', v)
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(
      (p) =>
        (category === 'all' || categoryOf(p) === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)),
    )
  }, [products, query, category])

  const stats = useMemo(() => {
    const withModel = products.filter((p) => p.model_path).length
    const avg = products.length ? products.reduce((a, p) => a + Number(p.price), 0) / products.length : 0
    return { total: products.length, withModel, withoutModel: products.length - withModel, avg }
  }, [products])

  const edit = (p) => {
    setNotice('')
    setEditing(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      setProducts(await fetchProducts())
      setStatus('ready')
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function remove(p) {
    if (!window.confirm(`ลบสินค้า "${p.name}" (${p.sku}) ใช่หรือไม่?`)) return
    setError('')
    setNotice('')
    try {
      const { error } = await supabase.from('products').delete().eq('id', p.id)
      if (error) {
        if (error.code === '23503') throw new Error('ลบไม่ได้ เพราะสินค้านี้ถูกวางอยู่ในห้องที่ลูกค้าบันทึกไว้ หรือมีอยู่ในคำสั่งซื้อ')
        console.error(error)
        throw new Error('ลบสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
      }
      await removeFromModels([p.model_path, usdzPathFor(p.model_path), p.thumbnail_url])
      setNotice(`ลบ ${p.sku} แล้ว`)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  function saved() {
    setNotice(editing ? `บันทึก ${editing.sku} แล้ว` : 'เพิ่มสินค้าแล้ว')
    setEditing(undefined)
    load()
  }

  return (
    <div className="admin-page admin-products-page">
      <div className="page-head admin-title">
        <div>
          <p className="eyebrow">ระบบผู้ดูแล</p>
          <h1>จัดการสินค้า</h1>
          <p className="muted">เพิ่ม แก้ไข และลบสินค้า พร้อมโมเดล 3D ขนาดจริง ไฟล์ AR และข้อมูล AI ค้นหาด้วยรูป</p>
        </div>
        {editing === undefined && (
          <button type="button" className="btn btn-lg" onClick={() => { setNotice(''); setEditing(null) }} data-testid="add-product">
            + เพิ่มสินค้า
          </button>
        )}
      </div>

      {editing !== undefined && (
        <ProductForm key={editing?.id ?? 'new'} product={editing} onSaved={saved} onCancel={() => setEditing(undefined)} />
      )}

      {notice && <p className="notice" role="status" data-testid="admin-notice">{notice}</p>}
      {error && <div className="alert" role="alert" data-testid="admin-error">{error}</div>}

      {status === 'ready' && (
        <div className="stats stats-4">
          <Stat label="สินค้าทั้งหมด" value={stats.total} unit="ชิ้น" />
          <Stat label="มีโมเดล 3D + AR" value={stats.withModel} unit={`/ ${stats.total}`} />
          <Stat label="ยังไม่มีโมเดล (แสดงเป็นกล่อง)" value={stats.withoutModel} unit="ชิ้น" />
          <Stat label="ราคาเฉลี่ย" value={formatBaht(Math.round(stats.avg))} />
        </div>
      )}

      <AiIndexPanel refreshKey={refreshKey} />
      {status === 'loading' && <p className="muted">กำลังโหลด...</p>}

      {status === 'ready' && (
        <section className="panel admin-catalog">
          <div className="admin-toolbar">
            <input
              type="search"
              className="search"
              placeholder="ค้นหาชื่อหรือรหัสสินค้า"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="ค้นหาสินค้า"
              data-testid="admin-search"
            />
            <div className="seg" role="group" aria-label="รูปแบบการแสดง">
              <button type="button" className={view === 'grid' ? 'is-on' : ''} onClick={() => changeView('grid')} data-testid="view-grid">การ์ด</button>
              <button type="button" className={view === 'table' ? 'is-on' : ''} onClick={() => changeView('table')} data-testid="view-table">ตาราง</button>
            </div>
          </div>
          <div className="choices admin-cats" role="radiogroup" aria-label="ประเภทสินค้า">
            {[{ key: 'all', label: 'ทั้งหมด' }, ...CATEGORIES].map((c) => {
              const n = c.key === 'all' ? products.length : products.filter((p) => categoryOf(p) === c.key).length
              if (c.key !== 'all' && n === 0) return null
              return (
                <label key={c.key} className={`chip${category === c.key ? ' is-on' : ''}`}>
                  <input type="radio" name="admin-cat" checked={category === c.key} onChange={() => setCategory(c.key)} />
                  {c.label} <span className="chip-count">{n}</span>
                </label>
              )
            })}
          </div>

          {shown.length === 0 && <p className="muted">ไม่พบสินค้าที่ค้นหา</p>}

          {view === 'grid' ? (
            <ul className="admin-grid" data-testid="admin-products">
              {shown.map((p) => (
                <li key={p.id} className="admin-card" data-testid="admin-product-row">
                  <div className="admin-card-thumb">
                    {p.thumbnail_url ? <img src={publicModelUrl(p.thumbnail_url)} alt="" loading="lazy" /> : <span className="muted">ไม่มีรูป</span>}
                    <span className="admin-card-cat">{categoryLabel(categoryOf(p))}</span>
                  </div>
                  <div className="admin-card-body">
                    <span className="sku">{p.sku}</span>
                    <strong className="admin-card-name">{p.name}</strong>
                    <span className="muted">ก×ล×ส {formatDimensions(p)}</span>
                    <div className="admin-card-meta">
                      <span className="admin-card-price">{formatBaht(p.price)}</span>
                      <ModelStatus p={p} />
                    </div>
                    <div className="admin-card-actions">
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => edit(p)}>แก้ไข</button>
                      <button type="button" className="btn btn-sm btn-ghost-danger" onClick={() => remove(p)}>ลบ</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="table-scroll">
              <table className="table admin-table" data-testid="admin-products">
                <thead>
                  <tr>
                    <th>รูป</th>
                    <th>รหัส</th>
                    <th>ชื่อสินค้า</th>
                    <th>ประเภท</th>
                    <th>ขนาด (ก×ล×ส)</th>
                    <th className="num">ราคา</th>
                    <th>โมเดล</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.id} data-testid="admin-product-row">
                      <td>{p.thumbnail_url ? <img className="admin-thumb" src={publicModelUrl(p.thumbnail_url)} alt="" /> : '—'}</td>
                      <td>{p.sku}</td>
                      <td>{p.name}</td>
                      <td>{categoryLabel(categoryOf(p))}</td>
                      <td>{formatDimensions(p)}</td>
                      <td className="num">{formatBaht(p.price)}</td>
                      <td><ModelStatus p={p} /></td>
                      <td>
                        <div className="btn-row">
                          <button type="button" className="btn btn-sm" onClick={() => edit(p)}>แก้ไข</button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(p)}>ลบ</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}

function ModelStatus({ p }) {
  return (
    <span data-testid="admin-model-status">
      {p.model_path ? <span className="badge badge-ok">มีโมเดล 3D</span> : <span className="badge">ไม่มี (แสดงเป็นกล่อง)</span>}
    </span>
  )
}

function Stat({ label, value, unit }) {
  return (
    <div className="panel stat">
      <span className="muted">{label}</span>
      <strong className="stat-value">{value} {unit && <span className="stat-unit">{unit}</span>}</strong>
    </div>
  )
}
