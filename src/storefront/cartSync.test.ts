import { describe, expect, it } from 'vitest'
import type { Product } from '../lib/types'
import { hasStalePrice, syncCartPrices, type CartItem } from './cartSync'

const prod = (id: string, price: number, name = 'Hoa hồng'): Product =>
  ({ id, name, price, oldPrice: 0, stock: 10, description: '', category: '', images: [], thumb: '', uploadCount: 0, specs: {}, sizes: [], active: true }) as Product
const item = (price: number, prevPrice?: number): CartItem => ({ key: 'p1||', productId: 'p1', name: 'Hoa hồng', price, qty: 2, size: '', note: '', thumb: '', ...(prevPrice !== undefined ? { prevPrice } : {}) })

describe('syncCartPrices', () => {
  it('dùng giá hiện tại và ghi lại giá cũ', () => {
    const [i] = syncCartPrices([item(60000)], [prod('p1', 650000)])
    expect(i.price).toBe(650000)
    expect(i.prevPrice).toBe(60000)
  })
  it('đổi giá nhiều lần vẫn giữ giá lúc thêm vào giỏ', () => {
    const [i] = syncCartPrices([item(650000, 60000)], [prod('p1', 70000)])
    expect(i).toMatchObject({ price: 70000, prevPrice: 60000 })
  })
  it('giá quay về như cũ thì bỏ thông báo', () => {
    const [i] = syncCartPrices([item(650000, 60000)], [prod('p1', 60000)])
    expect(i.price).toBe(60000)
    expect(i.prevPrice).toBeUndefined()
  })
  it('không đổi thì giữ nguyên mảng; sản phẩm đã xoá giữ dòng cũ', () => {
    const cart = [item(60000)]
    expect(syncCartPrices(cart, [prod('p1', 60000)])).toBe(cart)
    expect(syncCartPrices(cart, [])).toBe(cart)
  })
  it('hasStalePrice phát hiện giá lệch', () => {
    expect(hasStalePrice([item(60000)], [prod('p1', 650000)])).toBe(true)
    expect(hasStalePrice([item(650000)], [prod('p1', 650000)])).toBe(false)
  })
})
