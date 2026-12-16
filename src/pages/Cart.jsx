import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchProducts } from '../lib/products.js'
import { publicModelUrl } from '../lib/supabase.js'
import { formatBaht, formatDimensions } from '../lib/format.js'
import { MAX_QTY, cartCount, cartTotal, useCartStore } from '../store/cartStore.js'

// ป้ายบอกว่าเป็นระบบทดลอง ใช้ในหน้าตะกร้า สั่งซื้อ และคำสั่งซื้อ
export function DemoNotice() {
  return (
    <p className="demo-notice" data-testid="demo-notice">
      ระบบสั่งซื้อนี้เป็น<strong>การทดลอง</strong> ไม่มีการตัดเงินหรือจัดส่งสินค้าจริง
    </p>
  )
}

// โหลดสินค้าที่อยู่ในตะกร้าจากฐานข้อมูล (ราคาล่าสุด) → { products: id → product, status, error }
export function useCartProducts() {
  const [state, setState] = useState({ products: {}, status: 'loading', error: '' })
  useEffect(() => {
    fetchProducts()
      .then((list) => setState({ products: Object.fromEntries(list.map((p) => [p.id, p])), status: 'ready', error: '' }))
      .catch((err) => setState({ products: {}, status: 'error', error: err.message }))
  }, [])
  return state
}

// /cart ตะกร้าสินค้า
export default function Cart() {
  const items = useCartStore((s) => s.items)
  const setQty = useCartStore((s) => s.setQty)
  const remove = useCartStore((s) => s.remove)
  const { products, status, error } = useCartProducts()
  const navigate = useNavigate()

  // สินค้าที่ถูกลบออกจากระบบไปแล้ว เอาออกจากตะกร้า
  useEffect(() => {
    if (status !== 'ready') return
    for (const i of items) if (!products[i.productId]) remove(i.productId)
  }, [status, items, products, remove])

  const rows = useMemo(() => items.filter((i) => products[i.productId]), [items, products])
  const total = cartTotal(rows, products)

  return (
    <section className="cart-page">
      <div className="page-intro">
        <p className="eyebrow">สั่งซื้อสินค้า</p>
        <h1>ตะกร้าสินค้า</h1>
        <DemoNotice />
      </div>

      {status === 'loading' && <p className="muted">กำลังโหลด...</p>}
      {status === 'error' && <div className="alert" role="alert">{error}</div>}

      {status === 'ready' && rows.length === 0 && (
        <div className="panel empty-cart" data-testid="cart-empty">
          <p>ยังไม่มีสินค้าในตะกร้า</p>
          <Link to="/catalog" className="btn">เลือกสินค้า</Link>
        </div>
      )}

      {status === 'ready' && rows.length > 0 && (
        <div className="cart-layout">
          <ul className="cart-list" data-testid="cart-list">
            {rows.map((i) => {
              const p = products[i.productId]
              const thumb = publicModelUrl(p.thumbnail_url)
              return (
                <li key={i.productId} className="cart-item panel" data-testid="cart-item">
                  {thumb ? <img src={thumb} alt="" className="cart-thumb" /> : <span className="cart-thumb" />}
                  <div className="cart-info">
                    <span className="sku">{p.sku}</span>
                    <strong className="cart-name">{p.name}</strong>
                    <span className="muted">ขนาด {formatDimensions(p)}</span>
                    <span className="price">{formatBaht(p.price)}</span>
                  </div>
                  <div className="cart-qty">
                    <div className="qty" role="group" aria-label={`จำนวน ${p.name}`}>
                      <button type="button" onClick={() => setQty(i.productId, i.qty - 1)} disabled={i.qty <= 1} aria-label="ลดจำนวน">−</button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max={MAX_QTY}
                        value={i.qty}
                        onChange={(e) => setQty(i.productId, Number(e.target.value))}
                        aria-label="จำนวน"
                        data-testid="cart-qty"
                      />
                      <button type="button" onClick={() => setQty(i.productId, i.qty + 1)} disabled={i.qty >= MAX_QTY} aria-label="เพิ่มจำนวน" data-testid="cart-plus">+</button>
                    </div>
                    <span className="cart-line" data-testid="cart-line">{formatBaht(p.price * i.qty)}</span>
                    <button type="button" className="link-btn" onClick={() => remove(i.productId)} data-testid="cart-remove">ลบ</button>
                  </div>
                </li>
              )
            })}
          </ul>

          <aside className="panel cart-summary">
            <h2 className="panel-title">สรุปคำสั่งซื้อ</h2>
            <p className="summary-row"><span>จำนวนสินค้า</span><span>{cartCount(rows)} ชิ้น</span></p>
            <p className="summary-row"><span>ค่าจัดส่ง</span><span>ฟรี</span></p>
            <p className="summary-row summary-total"><span>ยอดรวม</span><strong data-testid="cart-total">{formatBaht(total)}</strong></p>
            <button type="button" className="btn btn-block" onClick={() => navigate('/checkout')} data-testid="go-checkout">
              สั่งซื้อสินค้า
            </button>
            <Link to="/catalog" className="btn btn-outline btn-block">เลือกสินค้าต่อ</Link>
          </aside>
        </div>
      )}
    </section>
  )
}
