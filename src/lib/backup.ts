import type { Order, Product, Store } from './types'
import { ORDER_STATUS_LABEL, PAYMENT_LABEL } from './types'
import { VERSION } from '../version'

export interface StoreBackupPayload {
  app: 'vhp-shop'
  backupVersion: string
  exportedAt: string
  store: {
    id: string
    name: string
    slug: string
    template: string
    phone: string
    zalo: string
    address: string
    description: string
    openHours: string
    shippingFee: number
    freeShipFrom: number
    customDomain: string
    categories?: string[]
    theme: Store['theme']
    bank: Store['bank']
  }
  products: Product[]
  orders: Order[]
}

export function buildStoreBackupJson(store: Store, products: Product[], orders: Order[]): string {
  const payload: StoreBackupPayload = {
    app: 'vhp-shop',
    backupVersion: VERSION,
    exportedAt: new Date().toISOString(),
    store: {
      id: store.id,
      name: store.name,
      slug: store.slug,
      template: store.template,
      phone: store.phone,
      zalo: store.zalo,
      address: store.address,
      description: store.description,
      openHours: store.openHours,
      shippingFee: store.shippingFee,
      freeShipFrom: store.freeShipFrom,
      customDomain: store.customDomain,
      categories: store.categories,
      theme: store.theme,
      bank: store.bank,
    },
    products,
    orders,
  }
  return JSON.stringify(payload, null, 2)
}

function csvCell(v: string | number | boolean | undefined): string {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function buildProductsCsv(products: Product[]): string {
  const header = ['Mã SP', 'Tên sản phẩm', 'Danh mục', 'Giá bán (VND)', 'Giá cũ (VND)', 'Tồn kho', 'Đang bán', 'Size', 'Mô tả']
  const rows = products.map((p) => [
    p.id,
    p.name,
    p.category,
    p.price,
    p.oldPrice,
    p.stock,
    p.active ? 'Có' : 'Ẩn',
    p.sizes.join(' | '),
    p.description,
  ])
  return '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
}

export function buildOrdersCsv(orders: Order[]): string {
  const header = ['Mã đơn', 'Ngày đặt', 'Trạng thái', 'Khách hàng', 'Số điện thoại', 'Địa chỉ', 'Hình thức', 'Thanh toán', 'Sản phẩm', 'Tạm tính', 'Giảm giá', 'Phí ship', 'Tổng cộng', 'Ghi chú']
  const rows = orders.map((o) => [
    o.id,
    o.createdAt ? new Date(o.createdAt).toLocaleString('vi-VN') : '',
    ORDER_STATUS_LABEL[o.status] || o.status,
    o.customer.name,
    o.customer.phone,
    o.customer.address,
    o.mode + (o.booking ? ` (${o.booking})` : ''),
    PAYMENT_LABEL[o.payment] || o.payment,
    o.items.map((i) => `${i.name}${i.size ? ` (${i.size})` : ''} x${i.qty}`).join(' ; '),
    o.subtotal,
    o.discount,
    o.shipping,
    o.total,
    o.customer.note,
  ])
  return '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
}

export function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
