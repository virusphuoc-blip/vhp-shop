import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { formatVND } from '../lib/money'
import { useStore } from './StoreContext'

export default function CartPage() {
  const { store, cart, setQty, removeItem, cartTotal, link, products, template, refreshProducts } = useStore()
  useEffect(() => {
    refreshProducts().catch(() => {})
  }, [refreshProducts])
  if (!cart.length)
    return (
      <div className="px-4 py-20 text-center">
        <div className="text-5xl">🛒</div>
        <h1 className="font-heading mt-3 text-xl font-bold">Giỏ hàng đang trống</h1>
        <p className="mt-1 text-sm text-smuted">Chọn thêm {template.productWord} rồi quay lại đặt hàng nhanh bằng COD, VietQR hoặc Zalo.</p>
        <Link to={link('san-pham')} className="s-btn mt-5 min-h-11 px-6">Xem {template.productWord}</Link>
      </div>
    )

  const hasFreeShip = store.freeShipFrom > 0
  const remainingForFreeShip = hasFreeShip ? Math.max(0, store.freeShipFrom - cartTotal) : 0
  const freeShipPct = hasFreeShip ? Math.min(100, Math.round((cartTotal / store.freeShipFrom) * 100)) : 0
  const estimatedShip = hasFreeShip && remainingForFreeShip === 0 ? 0 : store.shippingFee
  const hasBank = Boolean(store.bank.bin && store.bank.accountNo)

  return (
    <div className="mx-auto max-w-3xl px-4 py-5">
      <h1 className="font-heading text-2xl font-bold">Giỏ hàng ({cart.reduce((s, i) => s + i.qty, 0)})</h1>

      {hasFreeShip && (
        <div className="mt-3 rounded-s border border-sborder bg-ssurf p-3 text-xs" data-testid="freeship-bar">
          {remainingForFreeShip > 0 ? (
            <p className="font-medium text-stext">
              🚚 Mua thêm <b className="text-sp">{formatVND(remainingForFreeShip)}</b> để được <b>miễn phí giao hàng</b>!
            </p>
          ) : (
            <p className="font-semibold text-emerald-600">✓ Đơn hàng của bạn đã đủ điều kiện miễn phí giao hàng!</p>
          )}
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sborder/60">
            <div className="h-full rounded-full bg-sp transition-all" style={{ width: `${freeShipPct}%` }} />
          </div>
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {cart.map((i) => {
          const p = products.find((x) => x.id === i.productId)
          return (
            <li key={i.key} className="flex gap-3 rounded-s border border-sborder bg-ssurf p-2.5" data-testid="cart-item">
              {i.thumb ? <img src={i.thumb} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded object-cover" /> : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded bg-sborder/40 text-3xl">{template.icon}</div>}
              <div className="min-w-0 flex-1">
                <Link to={link(`san-pham/${i.productId}`)} className="line-clamp-2 font-semibold">{i.name}</Link>
                {i.size && <p className="text-xs text-smuted">Size: {i.size}</p>}
                {i.note && <p className="text-xs text-smuted">Ghi chú: {i.note}</p>}
                {!p && <p className="text-xs text-sa">Sản phẩm không còn bán</p>}
                {p && i.prevPrice !== undefined && (
                  <p className="text-xs text-sa" data-testid="price-changed">
                    Giá đã thay đổi: <s>{formatVND(i.prevPrice)}</s> → {formatVND(i.price)}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center rounded border border-sborder">
                    <button type="button" className="min-h-9 min-w-9 px-2.5 py-1" onClick={() => (i.qty > 1 ? setQty(i.key, i.qty - 1) : removeItem(i.key))} aria-label="Giảm">−</button>
                    <span className="w-7 text-center text-sm font-bold">{i.qty}</span>
                    <button type="button" className="min-h-9 min-w-9 px-2.5 py-1" onClick={() => setQty(i.key, i.qty + 1)} aria-label="Tăng">+</button>
                  </div>
                  <span className="font-bold text-sp">{formatVND(i.qty * i.price)}</span>
                </div>
              </div>
              <button type="button" onClick={() => removeItem(i.key)} className="self-start p-2 text-xl leading-none text-smuted" aria-label={`Xoá ${i.name}`}>×</button>
            </li>
          )
        })}
      </ul>

      <div className="mt-5 space-y-1.5 rounded-s border border-sborder bg-ssurf p-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-smuted">Tạm tính</span>
          <b className="text-base text-stext">{formatVND(cartTotal)}</b>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-smuted">Phí giao hàng dự kiến</span>
          <span>{estimatedShip > 0 ? formatVND(estimatedShip) : 'Miễn phí'}</span>
        </div>
        <div className="flex items-center justify-between border-t border-sborder pt-2 text-lg">
          <span className="font-semibold">Tổng dự kiến</span>
          <b className="text-sp">{formatVND(cartTotal + estimatedShip)}</b>
        </div>
        <p className="pt-1 text-xs text-smuted">
          Hỗ trợ thanh toán: COD{hasBank ? ' · Chuyển khoản VietQR' : ''}{store.zalo ? ' · Gửi đơn Zalo' : ''}. Giỏ hàng được lưu tự động trên thiết bị.
        </p>
      </div>

      <Link to={link('thanh-toan')} className="s-btn mt-4 min-h-12 w-full py-3 text-base">Tiến hành đặt hàng</Link>
      <Link to={link('san-pham')} className="mt-3 block text-center text-sm text-smuted underline">Tiếp tục mua sắm</Link>
    </div>
  )
}
