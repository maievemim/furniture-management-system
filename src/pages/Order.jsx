import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { formatBaht } from '../lib/format.js'
import { DEMO_BANK, getOrder, paymentLabel, simulatePayment, statusLabel } from '../lib/orders.js'
import { DemoNotice } from './Cart.jsx'

// /order/:id รายละเอียดคำสั่งซื้อ + วิธีชำระเงิน (ลิงก์นี้เก็บไว้ดูสถานะภายหลังได้)
export default function Order() {
  const { id } = useParams()
  const { state } = useLocation()
  const [order, setOrder] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | notfound | error
  const [error, setError] = useState('')
  const [paying, setPaying] = useState(false)

  const load = useCallback(async () => {
    try {
      const o = await getOrder(id)
      setOrder(o)
      setStatus(o ? 'ready' : 'notfound')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  async function pay() {
    setPaying(true)
    try {
      await simulatePayment(id)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setPaying(false)
    }
  }

  if (status === 'loading') return <p className="muted">กำลังโหลด...</p>
  if (status === 'error') return <div className="alert" role="alert">{error}</div>
  if (status === 'notfound') {
    return (
      <div className="panel" data-testid="order-notfound">
        <p>ไม่พบคำสั่งซื้อนี้ ลิงก์อาจไม่ถูกต้อง</p>
        <Link to="/catalog" className="btn">ไปหน้าสินค้า</Link>
      </div>
    )
  }

  const shortId = order.id.slice(0, 8).toUpperCase()
  const waitingPayment = order.status === 'pending' && order.payment_method !== 'cod'

  return (
    <section className="order-page">
      <div className="page-intro">
        <p className="eyebrow">{state?.justPlaced ? 'สั่งซื้อสำเร็จ' : 'คำสั่งซื้อ'}</p>
        <h1>คำสั่งซื้อเลขที่ {shortId}</h1>
        <DemoNotice />
        <p>
          สถานะ: <span className={`status-badge status-${order.status}`} data-testid="order-status">{statusLabel(order)}</span>
        </p>
        <p className="muted">เก็บลิงก์หน้านี้ไว้เพื่อดูสถานะคำสั่งซื้อภายหลัง</p>
      </div>

      <div className="cart-layout">
        <div>
          {waitingPayment && (
            <div className="panel pay-box" data-testid="pay-box">
              <h2 className="panel-title">ชำระเงิน {formatBaht(order.total)}</h2>
              {order.payment_method === 'transfer' && (
                <p>
                  โอนเข้า {DEMO_BANK.bank}
                  <br />
                  เลขที่บัญชี <strong>{DEMO_BANK.account}</strong>
                  <br />
                  ชื่อบัญชี {DEMO_BANK.name}
                </p>
              )}
              {order.payment_method === 'promptpay' && (
                <div className="qr-demo" aria-label="QR พร้อมเพย์ตัวอย่าง">
                  <span>QR พร้อมเพย์</span>
                  <span className="muted">(ตัวอย่าง ไม่ใช่ QR จริง)</span>
                </div>
              )}
              <p className="muted">ระบบทดลอง: กดปุ่มด้านล่างแทนการโอนเงินจริง เพื่อดูขั้นตอนถัดไป</p>
              <button type="button" className="btn" onClick={pay} disabled={paying} data-testid="simulate-pay">
                {paying ? 'กำลังบันทึก...' : 'จำลองการชำระเงิน'}
              </button>
              {error && <p className="form-error" role="alert">{error}</p>}
            </div>
          )}

          <div className="panel">
            <h2 className="panel-title">ที่อยู่จัดส่ง</h2>
            <p data-testid="order-address">
              {order.customer_name} · {order.phone}
              <br />
              {order.address_line} ต.{order.subdistrict} อ.{order.district} จ.{order.province} {order.postal_code}
            </p>
            {order.note && <p className="muted">หมายเหตุ: {order.note}</p>}
            <p>ชำระเงินโดย: {paymentLabel(order.payment_method)}</p>
          </div>
        </div>

        <aside className="panel cart-summary">
          <h2 className="panel-title">รายการสินค้า</h2>
          <ul className="summary-items" data-testid="order-items">
            {order.items.map((i) => (
              <li key={i.product_id} className="summary-row">
                <span>{i.name} × {i.qty}</span>
                <span>{formatBaht(i.unit_price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <p className="summary-row"><span>ค่าจัดส่ง</span><span>ฟรี</span></p>
          <p className="summary-row summary-total"><span>ยอดรวม</span><strong data-testid="order-total">{formatBaht(order.total)}</strong></p>
          <Link to="/catalog" className="btn btn-outline btn-block">เลือกสินค้าต่อ</Link>
        </aside>
      </div>
    </section>
  )
}
