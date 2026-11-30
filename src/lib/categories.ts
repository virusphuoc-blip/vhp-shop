import type { Product, Store } from './types'

export const MAX_CATEGORIES = 30
export const MAX_CATEGORY_LEN = 40

/** Danh mục của shop theo thứ tự chủ shop đặt; shop chưa tự quản lý thì dùng danh mục mặc định của mẫu. */
export function storeCategories(store: Pick<Store, 'categories'>, templateCats: string[]): string[] {
  return store.categories ?? templateCats
}

/** Danh mục hiển thị ngoài cửa hàng: danh mục đã đặt (shop tự quản lý thì hiện cả danh mục chưa có sản phẩm) + danh mục lạ trên sản phẩm. */
export function visibleCategories(store: Pick<Store, 'categories'>, templateCats: string[], products: Pick<Product, 'category'>[]): string[] {
  const used = new Set(products.map((p) => p.category).filter(Boolean))
  const base = store.categories ? store.categories : templateCats.filter((c) => used.has(c))
  return [...base, ...[...used].filter((c) => !base.includes(c))]
}

/** Tên danh mục đã có (không phân biệt hoa/thường) thì dùng đúng tên đó, tránh tạo danh mục trùng. */
export function matchCategory(name: string, list: string[]): string {
  const n = name.trim()
  return list.find((c) => c.toLowerCase() === n.toLowerCase()) ?? n
}

/** Kiểm tra tên danh mục mới/đổi tên; trả về lỗi hoặc ''. */
export function categoryNameError(name: string, list: string[], current = ''): string {
  const n = name.trim()
  if (!n) return 'Nhập tên danh mục.'
  if (n.length > MAX_CATEGORY_LEN) return `Tên danh mục tối đa ${MAX_CATEGORY_LEN} ký tự.`
  if (list.some((c) => c !== current && c.toLowerCase() === n.toLowerCase())) return 'Danh mục này đã có.'
  if (!current && list.length >= MAX_CATEGORIES) return `Tối đa ${MAX_CATEGORIES} danh mục.`
  return ''
}
