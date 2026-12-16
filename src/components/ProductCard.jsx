import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCartStore } from '../store/cartStore.js'
import { publicModelUrl } from '../lib/supabase.js'
import { formatBaht, formatDimensions } from '../lib/format.js'
import { useRoomStore } from '../store/roomStore.js'

// การ์ดสินค้า 1 ชิ้น ใช้ทั้งแคตตาล็อกและผลค้นหาด้วยรูป
// onView: เปิดหน้าต่างดู 3D / AR (แสดงเฉพาะสินค้าที่มีโมเดล) · similarity: 0–1 (ผลค้นหาด้วยรูป)
export default function ProductCard({ product: p, onView, similarity }) {
  const navigate = useNavigate()
  const setStoreProducts = useRoomStore((s) => s.setProducts)
  const addItem = useRoomStore((s) => s.addItem)
  const addToCart = useCartStore((s) => s.add)
  const inCart = useCartStore((s) => s.items.some((i) => i.productId === p.id))
  const [added, setAdded] = useState(false)

  function placeInRoom() {
    setStoreProducts([p])
    addItem(p.id)
    navigate('/planner')
  }

  // ซื้อเลย: ใส่ตะกร้า (ถ้ายังไม่มี) แล้วไปหน้าที่อยู่จัดส่ง/ชำระเงินทันที
  function buyNow() {
    if (!inCart) addToCart(p.id)
    navigate('/checkout')
  }

  return (
    <li className="card" data-testid="product-card">
      <div className="thumb">
        {p.thumbnail_url ? (
          <img src={publicModelUrl(p.thumbnail_url)} alt={p.name} loading="lazy" />
        ) : (
          <span className="muted">ยังไม่มีรูปสินค้า</span>
        )}
        {p.model_path ? (
          <span className="thumb-tag thumb-tag-3d">3D · AR</span>
        ) : (
          <span className="thumb-tag" data-testid="no-model-tag">ยังไม่มีโมเดล 3D</span>
        )}
        {similarity !== undefined && (
          <span className="thumb-tag thumb-tag-match" data-testid="similarity">
            คล้าย {Math.round(Math.max(0, similarity) * 100)}%
          </span>
        )}
      </div>
      <div className="card-body">
        <span className="sku">{p.sku}</span>
        <h2 className="name" data-testid="product-name">{p.name}</h2>
        <p className="dims">ก×ล×ส {formatDimensions(p)}</p>
        <p className="price" data-testid="product-price">{formatBaht(p.price)}</p>
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              addToCart(p.id)
              setAdded(true)
            }}
            data-testid="add-to-cart"
          >
            {added ? 'ใส่แล้ว ✓' : 'ใส่ตะกร้า'}
          </button>
          <button type="button" className="btn" onClick={buyNow} data-testid="buy-now">
            ซื้อเลย
          </button>
        </div>
        <div className="card-links">
          {p.model_path && (
            <button type="button" className="link-quiet" onClick={() => onView(p)} data-testid="view-3d">
              ดู 3D / AR
            </button>
          )}
          <button type="button" className="link-quiet" onClick={placeInRoom} data-testid="place-in-room">
            วางในห้อง →
          </button>
        </div>
      </div>
    </li>
  )
}
