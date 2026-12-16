import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCartStore } from '../../store/cartStore.js'
import { computeBom, useRoomStore } from '../../store/roomStore.js'
import { formatBaht } from '../../lib/format.js'

// สรุปราคารวม: รหัส ชื่อ จำนวน ราคารวม (คำนวณจากรายการในห้อง × ราคาในฐานข้อมูล)
export default function Bom() {
  const items = useRoomStore((s) => s.items)
  const products = useRoomStore((s) => s.products)
  const bom = useMemo(() => computeBom(items, products), [items, products])
  const addToCart = useCartStore((s) => s.add)
  const [added, setAdded] = useState(false)

  // ใส่เฟอร์นิเจอร์ทุกชิ้นในห้องลงตะกร้า (จำนวนตามที่วางในห้อง)
  function addAll() {
    for (const r of bom.rows) addToCart(r.id, r.qty)
    setAdded(true)
  }

  return (
    <div className="panel" data-testid="bom">
      <h2 className="panel-title">สรุปราคารวม (BOM)</h2>
      {bom.rows.length === 0 ? (
        <p className="muted">ยังไม่มีเฟอร์นิเจอร์ในห้อง</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>รหัส</th>
                <th>ชื่อสินค้า</th>
                <th className="num">จำนวน</th>
                <th className="num">ราคา/ชิ้น</th>
                <th className="num">รวม</th>
              </tr>
            </thead>
            <tbody>
              {bom.rows.map((r) => (
                <tr key={r.id} data-testid="bom-row">
                  <td>{r.sku}</td>
                  <td>{r.name}</td>
                  <td className="num" data-testid="bom-qty">{r.qty}</td>
                  <td className="num">{formatBaht(r.price)}</td>
                  <td className="num">{formatBaht(r.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={2}>รวมทั้งหมด</th>
                <th className="num">{bom.count}</th>
                <th />
                <th className="num" data-testid="bom-total">{formatBaht(bom.total)}</th>
              </tr>
            </tfoot>
          </table>
          <div className="btn-row bom-actions">
            <button type="button" className="btn btn-outline" onClick={addAll} data-testid="bom-add-cart">
              ใส่ทุกชิ้นลงตะกร้า
            </button>
            {added && (
              <Link to="/cart" className="btn" data-testid="bom-go-cart">ไปที่ตะกร้า</Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
