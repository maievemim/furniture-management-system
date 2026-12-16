import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatBaht } from '../../lib/format.js'
import { ORDER_STATUS, fetchOrders, paymentLabel, statusLabel, updateOrderStatus } from '../../lib/orders.js'

const dateTime = (iso) =>
  new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })

// /admin/orders คำสั่งซื้อทั้งหมด (เดโม) + เปลี่ยนสถานะ
export default function Orders() {
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    try {
      setOrders(await fetchOrders())
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function changeStatus(o, next) {
    setNotice('')
    try {
      await updateOrderStatus(o.id, next)
      setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: next } : x)))
      setNotice(`เปลี่ยนสถานะคำสั่งซื้อ ${o.id.slice(0, 8).toUpperCase()} แล้ว`)
    } catch (err) {
      setError(err.message)
    }
  }

  const revenue = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0)

  return (
    <div data-testid="admin-orders">
      <h1>คำสั่งซื้อ</h1>
      <p className="muted">ระบบสั่งซื้อเป็นการทดลอง ไม่มีการชำระเงินจริง</p>
      {status === 'loading' && <p className="muted">กำลังโหลด...</p>}
      {status === 'error' && <div className="alert" role="alert">{error}</div>}
      {notice && <p className="notice" role="status">{notice}</p>}

      {status === 'ready' && (
        <>
          <div className="stats">
            <div className="panel stat"><span className="muted small">คำสั่งซื้อทั้งหมด</span><strong className="stat-value">{orders.length}</strong></div>
            <div className="panel stat"><span className="muted small">รอชำระเงิน</span><strong className="stat-value">{orders.filter((o) => o.status === 'pending' && o.payment_method !== 'cod').length}</strong></div>
            <div className="panel stat"><span className="muted small">ยอดขาย (ไม่รวมที่ยกเลิก)</span><strong className="stat-value">{formatBaht(revenue)}</strong></div>
          </div>

          {orders.length === 0 ? (
            <p className="muted" data-testid="orders-empty">ยังไม่มีคำสั่งซื้อ</p>
          ) : (
            <div className="panel table-scroll">
              <table className="table admin-table orders-table">
                <thead>
                  <tr>
                    <th>เลขที่</th>
                    <th>วันที่</th>
                    <th>ลูกค้า / ที่อยู่</th>
                    <th>สินค้า</th>
                    <th className="num">ยอดรวม</th>
                    <th>ชำระโดย</th>
                    <th>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} data-testid="order-row">
                      <td><Link to={`/order/${o.id}`}>{o.id.slice(0, 8).toUpperCase()}</Link></td>
                      <td>{dateTime(o.created_at)}</td>
                      <td>
                        {o.customer_name} · {o.phone}
                        <br />
                        <span className="muted">{o.address_line} ต.{o.subdistrict} อ.{o.district} จ.{o.province} {o.postal_code}</span>
                      </td>
                      <td>
                        {o.order_items.map((i, n) => (
                          <div key={n}>{i.products?.name ?? 'สินค้าที่ถูกลบ'} × {i.qty}</div>
                        ))}
                      </td>
                      <td className="num">{formatBaht(o.total)}</td>
                      <td>{paymentLabel(o.payment_method)}</td>
                      <td>
                        <select
                          value={o.status}
                          onChange={(e) => changeStatus(o, e.target.value)}
                          aria-label={`สถานะคำสั่งซื้อ ${o.id.slice(0, 8)}`}
                          title={statusLabel(o)}
                        >
                          {Object.entries(ORDER_STATUS).map(([k, label]) => (
                            <option key={k} value={k}>{label}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
