import type { Product } from '../lib/types'

export interface CartItem {
  key: string
  productId: string
  name: string
  price: number
  qty: number
  size: string
  note: string
  thumb: string
  /** Giá lúc khách thêm vào giỏ, chỉ có khi giá hiện tại đã khác. */
  prevPrice?: number
}

/** Cập nhật giá/tên trong giỏ theo dữ liệu sản phẩm hiện tại; ghi lại giá cũ để báo khách. */
export function syncCartPrices(cart: CartItem[], products: Product[]): CartItem[] {
  let changed = false
  const next = cart.map((i) => {
    const p = products.find((x) => x.id === i.productId)
    if (!p || (p.price === i.price && p.name === i.name)) return i
    changed = true
    const first = i.prevPrice ?? i.price
    const item: CartItem = { ...i, name: p.name, price: p.price }
    if (first !== p.price) item.prevPrice = first
    else delete item.prevPrice
    return item
  })
  return changed ? next : cart
}

/** Có dòng nào trong giỏ có giá khác giá sản phẩm hiện tại không. */
export function hasStalePrice(cart: CartItem[], products: Product[]): boolean {
  return cart.some((i) => {
    const p = products.find((x) => x.id === i.productId)
    return Boolean(p && p.price !== i.price)
  })
}
