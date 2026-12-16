import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { formatBaht } from '../lib/format.js'
import { PAYMENT_METHODS, placeOrder, validateCheckout } from '../lib/orders.js'
import { cartTotal, useCartStore } from '../store/cartStore.js'
import { DemoNotice, useCartProducts } from './Cart.jsx'

const EMPTY = {
  customer_name: '',
  phone: '',
  address_line: '',
  subdistrict: '',
  district: '',
  province: '',
  postal_code: '',
  note: '',
  payment_method: 'transfer',
}

// /checkout ที่อยู่จัดส่ง + ช่องทางชำระเงิน → สร้างคำสั่งซื้อ (เดโม)
export default function Checkout() {
  const items = useCartStore((s) => s.items)
  const clear = useCartStore((s) => s.clear)
  const { products, status, error: loadError } = useCartProducts()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const rows = useMemo(() => items.filter((i) => products[i.productId]), [items, products])
  const total = cartTotal(rows, products)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (items.length === 0 && !saving) return <Navigate to="/cart" replace />

  async function onSubmit(e) {
    e.preventDefault()
    const v = validateCheckout(form)
    setErrors(v)
    if (Object.keys(v).length) return
    setSaving(true)
    setFormError('')
    try {
      const order = await placeOrder(form, rows)
      clear()
      navigate(`/order/${order.id}`, { replace: true, state: { justPlaced: true } })
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
    }
  }

  return (
    <section className="checkout-page">
      <div className="page-intro">
        <p className="eyebrow">สั่งซื้อสินค้า</p>
        <h1>ที่อยู่จัดส่งและการชำระเงิน</h1>
        <DemoNotice />
      </div>

      {status === 'loading' && <p className="muted">กำลังโหลด...</p>}
      {status === 'error' && <div className="alert" role="alert">{loadError}</div>}

      {status === 'ready' && (
        <form className="cart-layout" onSubmit={onSubmit} noValidate data-testid="checkout-form">
          <div>
            <fieldset className="panel">
              <legend className="panel-title">ที่อยู่จัดส่ง</legend>
              <div className="form-grid">
                <Field label="ชื่อ-นามสกุล" error={errors.customer_name}>
                  <input value={form.customer_name} onChange={set('customer_name')} autoComplete="name" maxLength={100} data-testid="co-name" />
                </Field>
                <Field label="เบอร์โทรศัพท์" error={errors.phone}>
                  <input value={form.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={12} placeholder="08xxxxxxxx" data-testid="co-phone" />
                </Field>
                <Field label="บ้านเลขที่ หมู่ ถนน ซอย" error={errors.address_line} wide>
                  <input value={form.address_line} onChange={set('address_line')} autoComplete="street-address" maxLength={300} data-testid="co-address" />
                </Field>
                <Field label="ตำบล/แขวง" error={errors.subdistrict}>
                  <input value={form.subdistrict} onChange={set('subdistrict')} maxLength={100} data-testid="co-subdistrict" />
                </Field>
                <Field label="อำเภอ/เขต" error={errors.district}>
                  <input value={form.district} onChange={set('district')} maxLength={100} data-testid="co-district" />
                </Field>
                <Field label="จังหวัด" error={errors.province}>
                  <input value={form.province} onChange={set('province')} autoComplete="address-level1" maxLength={100} data-testid="co-province" />
                </Field>
                <Field label="รหัสไปรษณีย์" error={errors.postal_code}>
                  <input value={form.postal_code} onChange={set('postal_code')} inputMode="numeric" autoComplete="postal-code" maxLength={5} data-testid="co-postal" />
                </Field>
                <Field label="หมายเหตุถึงร้าน (ไม่บังคับ)" wide>
                  <textarea value={form.note} onChange={set('note')} rows={2} maxLength={500} placeholder="เช่น ส่งช่วงบ่าย, ขึ้นลิฟต์ได้" />
                </Field>
              </div>
            </fieldset>

            <fieldset className="panel pay-methods">
              <legend className="panel-title">ช่องทางการชำระเงิน</legend>
              {PAYMENT_METHODS.map((m) => (
                <label key={m.key} className={`pay-option${form.payment_method === m.key ? ' is-on' : ''}`} data-testid={`pay-${m.key}`}>
                  <input type="radio" name="payment" value={m.key} checked={form.payment_method === m.key} onChange={set('payment_method')} />
                  <span>
                    <strong>{m.label}</strong>
                    <span className="muted">{m.hint}</span>
                  </span>
                </label>
              ))}
              {errors.payment_method && <p className="form-error">{errors.payment_method}</p>}
            </fieldset>
          </div>

          <aside className="panel cart-summary">
            <h2 className="panel-title">สรุปคำสั่งซื้อ</h2>
            <ul className="summary-items">
              {rows.map((i) => (
                <li key={i.productId} className="summary-row">
                  <span>{products[i.productId].name} × {i.qty}</span>
                  <span>{formatBaht(products[i.productId].price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <p className="summary-row"><span>ค่าจัดส่ง</span><span>ฟรี</span></p>
            <p className="summary-row summary-total"><span>ยอดรวม</span><strong data-testid="co-total">{formatBaht(total)}</strong></p>
            {formError && <p className="form-error" role="alert" data-testid="co-error">{formError}</p>}
            <button type="submit" className="btn btn-block" disabled={saving || rows.length === 0} data-testid="co-submit">
              {saving ? 'กำลังสั่งซื้อ...' : 'ยืนยันการสั่งซื้อ'}
            </button>
            <Link to="/cart" className="btn btn-outline btn-block">กลับไปแก้ตะกร้า</Link>
          </aside>
        </form>
      )}
    </section>
  )
}

function Field({ label, error, wide, children }) {
  return (
    <label className={`field${wide ? ' field-wide' : ''}`}>
      <span>{label}</span>
      {children}
      {error && <span className="form-error" role="alert">{error}</span>}
    </label>
  )
}
