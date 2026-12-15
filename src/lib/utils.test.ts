import { describe, expect, it } from 'vitest'
import { slugify, validateSlug, normalizeDomain, isApexDomain } from './slug'
import { buildVietQRPayload, crc16 } from './vietqr'
import { mapsUrl } from './maps'
import { categoryNameError, matchCategory, storeCategories, visibleCategories } from './categories'
import { computeDiscount } from './coupon'
import { isManagedRootDomain, resolveHost } from './host'
import { allSubdomainUrls, canonicalStoreUrl, preferredStoreRoot, subdomainUrl } from './urls'
import { buildZaloOrderText, zaloLink } from './zalo'
import { isValidCnameTarget, requiredRecords } from './dns'
import { buildOrdersCsv, buildProductsCsv, buildStoreBackupJson } from './backup'
import { isHeicFile } from './image'
import { displayVipPrices } from './plans'

describe('slug', () => {
  it('bỏ dấu tiếng Việt', () => {
    expect(slugify('Tiệm Xe Đức Phát')).toBe('tiem-xe-duc-phat')
    expect(slugify('  Cà phê   Sữa đá!! ')).toBe('ca-phe-sua-da')
  })
  it('validate', () => {
    expect(validateSlug('ab')).not.toBeNull()
    expect(validateSlug('admin')).not.toBeNull()
    expect(validateSlug('shop-hoa')).toBeNull()
  })
  it('domain', () => {
    expect(normalizeDomain('https://WWW.ShopABC.vn/abc')).toBe('www.shopabc.vn')
    expect(isApexDomain('shopabc.vn')).toBe(true)
    expect(isApexDomain('shop.com.vn')).toBe(true)
    expect(isApexDomain('www.shop.com.vn')).toBe(false)
  })
})

describe('dns records', () => {
  it('apex dùng A + www CNAME', () => {
    expect(requiredRecords('shopabc.vn').map((r) => r.type)).toEqual(['A', 'CNAME'])
  })
  it('subdomain dùng CNAME', () => {
    expect(requiredRecords('www.shopabc.vn')).toEqual([{ type: 'CNAME', host: 'www', value: 'cname.vercel-dns-0.com' }])
    expect(requiredRecords('shop.abc.com.vn')[0].host).toBe('shop')
  })
})

describe('vietqr', () => {
  it('crc16 CCITT', () => {
    expect(crc16('123456789')).toBe('29B1')
  })
  it('payload có BIN, STK, số tiền, CRC hợp lệ', () => {
    const p = buildVietQRPayload('970436', '0123456789', 150000, 'DH ABC123')
    expect(p).toContain('970436')
    expect(p).toContain('0123456789')
    expect(p).toContain('5406150000')
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)))
  })
})

describe('coupon', () => {
  const c = { code: 'GIAM10', type: 'percent' as const, value: 10, minOrder: 100000, expiresAt: '2026-12-31', active: true, maxUses: 0, usedCount: 0 }
  it('giảm %', () => expect(computeDiscount(200000, c, '2026-11-01').discount).toBe(20000))
  it('chưa đủ tối thiểu', () => expect(computeDiscount(50000, c, '2026-11-01').error).toBeTruthy())
  it('hết hạn', () => expect(computeDiscount(200000, c, '2027-01-01').error).toBeTruthy())
  it('10% đơn 100.000đ', () => expect(computeDiscount(100000, c, '2026-11-01')).toEqual({ discount: 10000, error: null }))
  it('hết lượt', () => expect(computeDiscount(200000, { ...c, maxUses: 2, usedCount: 2 }, '2026-11-01').error).toMatch('hết lượt'))
  it('còn lượt', () => expect(computeDiscount(200000, { ...c, maxUses: 2, usedCount: 1 }, '2026-11-01').discount).toBe(20000))
  it('đã tắt', () => expect(computeDiscount(200000, { ...c, active: false }, '2026-11-01').error).toMatch('ngừng'))
  it('cố định không vượt tổng', () => expect(computeDiscount(30000, { ...c, type: 'fixed', value: 50000, minOrder: 0 }, '2026-11-01').discount).toBe(30000))
})

describe('host', () => {
  const legacyCfg = { rootDomain: 'vhphuoc.shop', appHosts: ['shop.vhphuoc.shop'] }
  const multiCfg = {
    rootDomains: ['vhphuoc.io.vn', 'locninhcity.io.vn', 'locninhcity.ap.vn'],
    appHosts: ['shop.vhphuoc.io.vn', 'shop.vhphuoc.shop', 'muasam.vhphuoc.shop', 'www.locninhcity.io.vn', 'locninhcity.io.vn', 'www.locninhcity.ap.vn', 'locninhcity.ap.vn'],
  }

  it('platform (legacy + multi-root)', () => {
    expect(resolveHost('localhost', legacyCfg).kind).toBe('platform')
    expect(resolveHost('shop.vhphuoc.shop', legacyCfg).kind).toBe('platform')
    expect(resolveHost('vhp-shop.vercel.app', legacyCfg).kind).toBe('platform')
    expect(resolveHost('www.vhphuoc.shop', legacyCfg).kind).toBe('platform')

    expect(resolveHost('shop.vhphuoc.io.vn', multiCfg).kind).toBe('platform')
    expect(resolveHost('muasam.vhphuoc.shop', multiCfg).kind).toBe('platform')
    expect(resolveHost('vhphuoc.io.vn', multiCfg).kind).toBe('platform')
    expect(resolveHost('www.vhphuoc.io.vn', multiCfg).kind).toBe('platform')
    // Apex & www của locninhcity.io.vn (game) và locninhcity.ap.vn KHÔNG bao giờ là slug cửa hàng
    expect(resolveHost('locninhcity.io.vn', multiCfg).kind).toBe('platform')
    expect(resolveHost('www.locninhcity.io.vn', multiCfg).kind).toBe('platform')
    expect(resolveHost('locninhcity.ap.vn', multiCfg).kind).toBe('platform')
    expect(resolveHost('www.locninhcity.ap.vn', multiCfg).kind).toBe('platform')
  })

  it('slug dự trữ trên cả 3 root đều không hiểu là cửa hàng', () => {
    for (const root of multiCfg.rootDomains) {
      for (const reserved of ['www', 'shop', 'api', 'admin', 'mail', 'app', 'status', 'muasam', 'game', 'qr', 'chat', 'tele']) {
        expect(resolveHost(`${reserved}.${root}`, multiCfg)).toEqual({ kind: 'platform' })
      }
      expect(resolveHost(`a.b.${root}`, multiCfg)).toEqual({ kind: 'platform' })
    }
    expect(validateSlug('muasam')).not.toBeNull()
    expect(validateSlug('status')).not.toBeNull()
    expect(validateSlug('www')).not.toBeNull()
  })

  it('subdomain trên cả 3 root cùng mở 1 slug cửa hàng', () => {
    expect(resolveHost('tiem-xe.vhphuoc.shop', legacyCfg)).toEqual({ kind: 'subdomain', slug: 'tiem-xe', root: 'vhphuoc.shop' })
    expect(resolveHost('tiem-xe.vhphuoc.io.vn', multiCfg)).toEqual({ kind: 'subdomain', slug: 'tiem-xe', root: 'vhphuoc.io.vn' })
    expect(resolveHost('tiem-xe.locninhcity.io.vn', multiCfg)).toEqual({ kind: 'subdomain', slug: 'tiem-xe', root: 'locninhcity.io.vn' })
    expect(resolveHost('tiem-xe.locninhcity.ap.vn', multiCfg)).toEqual({ kind: 'subdomain', slug: 'tiem-xe', root: 'locninhcity.ap.vn' })
  })

  it('custom domain cũ vẫn hoạt động', () => {
    expect(resolveHost('www.shopabc.vn', legacyCfg)).toEqual({ kind: 'custom', domain: 'shopabc.vn' })
    expect(resolveHost('shopabc.vn', multiCfg)).toEqual({ kind: 'custom', domain: 'shopabc.vn' })
    expect(resolveHost('www.shopabc.vn', multiCfg)).toEqual({ kind: 'custom', domain: 'shopabc.vn' })
  })

  it('subdomainUrl, canonicalStoreUrl và isManagedRootDomain', () => {
    const roots = multiCfg.rootDomains
    expect(subdomainUrl('tiem-xe', 'vhphuoc.io.vn')).toBe('https://tiem-xe.vhphuoc.io.vn')
    expect(subdomainUrl('tiem-xe', 'locninhcity.io.vn')).toBe('https://tiem-xe.locninhcity.io.vn')
    expect(subdomainUrl('tiem-xe', 'locninhcity.ap.vn')).toBe('https://tiem-xe.locninhcity.ap.vn')
    expect(allSubdomainUrls('tiem-xe', roots).map((x) => x.label)).toEqual([
      'tiem-xe.vhphuoc.io.vn',
      'tiem-xe.locninhcity.io.vn',
      'tiem-xe.locninhcity.ap.vn',
    ])
    expect(preferredStoreRoot({ theme: {} }, roots)).toBe('vhphuoc.io.vn')
    expect(preferredStoreRoot({ theme: { subdomainRoot: 'locninhcity.io.vn' } }, roots)).toBe('locninhcity.io.vn')
    expect(preferredStoreRoot({ theme: { subdomainRoot: 'evil.com' } }, roots)).toBe('vhphuoc.io.vn')
    expect(canonicalStoreUrl({ slug: 'tiem-xe', theme: { subdomainRoot: 'locninhcity.io.vn' } }, '', roots)).toBe('https://tiem-xe.locninhcity.io.vn')
    expect(canonicalStoreUrl({ slug: 'tiem-xe', customDomain: 'shopabc.vn', domainStatus: 'done' }, '/san-pham', roots)).toBe('https://shopabc.vn/san-pham')
    expect(canonicalStoreUrl({ slug: 'tiem-xe', customDomain: 'shopabc.vn', domainStatus: 'pending' }, '', roots)).toBe('https://tiem-xe.vhphuoc.io.vn')
    expect(isManagedRootDomain('tiem-xe.locninhcity.io.vn', roots)).toBe(true)
    expect(isManagedRootDomain('locninhcity.ap.vn', roots)).toBe(true)
    expect(isManagedRootDomain('shopabc.vn', roots)).toBe(false)
  })
})

describe('zalo', () => {
  it('link + nội dung', () => {
    expect(zaloLink('0912 345 678')).toBe('https://zalo.me/0912345678')
    const t = buildZaloOrderText({
      storeName: 'Shop A',
      orderId: 'ABC123',
      items: [{ productId: 'p', name: 'Áo', price: 100000, qty: 2, size: 'M', note: '' }],
      customer: { name: 'An', phone: '0912345678', address: 'HN', note: '' },
      modeLabel: 'Giao tận nơi',
      booking: '',
      total: 200000,
    })
    expect(t).toContain('ABC123')
    expect(t).toContain('Áo (size M) x2')
  })
})

describe('templates', async () => {
  const { TEMPLATES, CATEGORIES, resolveTemplateId, storedTemplateId } = await import('../templates')
  const { sampleProducts } = await import('../templates/samples')
  const OLD = ['xe-may', 'do-choi', 'quan-ao', 'cafe', 'tap-hoa', 'do-an', 'dien-tu', 'noi-that']
  const NEW = ['my-pham', 'giay-dep', 'dong-ho', 'tui-xach', 'sach', 'the-thao', 'me-be', 'thu-cung', 'hoa-tuoi', 'xe-dap', 'dien-lanh', 'tiem-banh', 'trai-cay']
  it('has 100 templates: 8 old categories × 6 + 13 new × 4, 6 samples each', () => {
    expect(CATEGORIES.map((c) => c.id)).toEqual([...OLD, ...NEW])
    expect(TEMPLATES).toHaveLength(100)
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(100)
    for (const c of CATEGORIES) expect(TEMPLATES.filter((t) => t.category === c.id)).toHaveLength(OLD.includes(c.id) ? 6 : 4)
    for (const t of TEMPLATES) {
      const samples = sampleProducts(t.id)
      expect(samples).toHaveLength(6)
      const keys = new Set(t.specFields.map((f) => f.key))
      for (const p of samples) {
        expect(t.categories).toContain(p.category)
        for (const k of Object.keys(p.specs)) expect(keys.has(k)).toBe(true)
      }
    }
  })
  it('stores only rule-allowed template ids and resolves the variant back', () => {
    const allowed = [...OLD, ...NEW]
    for (const t of TEMPLATES) {
      const stored = storedTemplateId(t.id)
      expect(allowed).toContain(stored)
      expect(resolveTemplateId(stored, t.id)).toBe(t.id)
    }
    expect(storedTemplateId('dien-tu-cong-nghe')).toBe('dien-tu')
    expect(storedTemplateId('noi-that')).toBe('noi-that')
    expect(resolveTemplateId('tap-hoa', 'dien-tu-cong-nghe')).toBe('dien-tu-cong-nghe')
    expect(resolveTemplateId('quan-ao', 'noi-that-go')).toBe('noi-that-go')
    expect(resolveTemplateId('tap-hoa', 'tap-hoa-24h')).toBe('tap-hoa-24h')
    expect(resolveTemplateId('cafe', undefined)).toBe('cafe')
    expect(resolveTemplateId('cafe', 'xe-may-the-thao')).toBe('cafe')
    expect(storedTemplateId('hoa-tuoi-dong-que')).toBe('hoa-tuoi')
    for (const t of TEMPLATES.filter((x) => NEW.includes(x.category))) {
      expect(t.heroCta).toBeTruthy()
      for (const m of t.orderModes) if (m.booking) expect(m.bookingLabel).toBeTruthy()
    }
    expect(resolveTemplateId('hoa-tuoi', 'hoa-tuoi-dong-que')).toBe('hoa-tuoi-dong-que')
    expect(resolveTemplateId('cafe', 'cafe-tra-sua')).toBe('cafe-tra-sua')
  })
})

describe('plans', async () => {
  const { effectivePlan, canAddProduct, canChangeTemplate, canCreateStore } = await import('./plans')
  const now = Date.UTC(2026, 10, 24)
  const acc = (plan: 'free' | 'vip', vipExpiresAt?: number, createdAt = now - 1000) => ({ uid: 'u', email: 'a@b.vn', plan, vipExpiresAt, createdAt })
  it('VIP hết hạn thì về Thường', () => {
    expect(effectivePlan(acc('vip', now + 1), now)).toBe('vip')
    expect(effectivePlan(acc('vip', now - 1), now)).toBe('free')
    expect(effectivePlan(null, now)).toBe('free')
  })
  it('giới hạn sản phẩm và mẫu đọc từ cấu hình', () => {
    expect(canAddProduct({ maxTemplates: 1, maxProducts: 10 }, 9)).toBe(true)
    expect(canAddProduct({ maxTemplates: 1, maxProducts: 10 }, 10)).toBe(false)
    expect(canAddProduct({ maxTemplates: 1, maxProducts: 5 }, 6)).toBe(false)
    expect(canAddProduct({ maxTemplates: 32, maxProducts: 0 }, 500)).toBe(true)
    expect(canAddProduct(null, 500)).toBe(true)
    expect(canChangeTemplate({ maxTemplates: 1, maxProducts: 10 })).toBe(false)
    expect(canChangeTemplate({ maxTemplates: 32, maxProducts: 0 })).toBe(true)
  })
  it('tắt chế độ miễn phí chỉ chặn tài khoản Thường mới', () => {
    const closed = { freeMode: false, freeClosedAt: now }
    expect(canCreateStore({ freeMode: true }, acc('free'), now)).toBe(true)
    expect(canCreateStore(closed, acc('free', undefined, now - 1), now)).toBe(true)
    expect(canCreateStore(closed, acc('free', undefined, now + 1), now)).toBe(false)
    expect(canCreateStore(closed, null, now)).toBe(false)
    expect(canCreateStore(closed, acc('vip', now + 1, now + 1), now)).toBe(true)
  })
})

describe('nâng VIP qua chuyển khoản', async () => {
  const { makeVipOrderCode, nextVipExpiry, termPrice, paymentReady } = await import('./plans')
  it('mã đơn = VHP + 4 ký tự tài khoản + 6 ký tự ngẫu nhiên', () => {
    const code = makeVipOrderCode('rlyhXeX0g4Qx', () => 0)
    expect(code).toBe('VHPRLYHAAAAAA')
    expect(makeVipOrderCode('ab')).toMatch(/^VHPABXX[A-Z0-9]{6}$/)
  })
  it('hạn VIP cộng dồn khi còn hạn, tính từ bây giờ khi đã hết', () => {
    const now = new Date('2026-11-27T00:00:00').getTime()
    const exp = new Date('2026-12-10T00:00:00').getTime()
    expect(nextVipExpiry({ uid: 'u', email: '', plan: 'vip', vipExpiresAt: exp }, 1, now).getMonth()).toBe(0)
    expect(nextVipExpiry({ uid: 'u', email: '', plan: 'vip', vipExpiresAt: now - 1 }, 3, now).toISOString()).toBe(new Date('2027-02-27T00:00:00').toISOString())
    expect(nextVipExpiry(null, 12, now).getFullYear()).toBe(2027)
  })
  it('mốc chưa có giá thì chưa bán; thiếu tài khoản nhận thì chưa sẵn sàng', () => {
    const cfg = { bank: { bin: '970436', accountNo: '0123', accountName: 'A' }, prices: { m1: 50000, m3: 0 } }
    expect(termPrice(cfg, 'm1')).toBe(50000)
    expect(termPrice(cfg, 'm3')).toBeNull()
    expect(termPrice(cfg, 'm12')).toBeNull()
    expect(paymentReady(cfg)).toBe(true)
    expect(paymentReady({ ...cfg, bank: { bin: '', accountNo: '', accountName: '' } })).toBe(false)
    expect(paymentReady(null)).toBe(false)
  })
})

describe('mapsUrl', () => {
  it('toạ độ', () => expect(mapsUrl('10.7769, 106.7009')).toBe('https://maps.google.com/?q=10.7769,106.7009'))
  it('toạ độ sai', () => expect(mapsUrl('100,200')).toBeNull())
  it('link Google Maps', () => expect(mapsUrl('https://maps.app.goo.gl/abc123')).toBe('https://maps.app.goo.gl/abc123'))
  it('link google.com/maps', () => expect(mapsUrl('https://www.google.com/maps/place/Ben+Thanh')).toBeTruthy())
  it('link khác bị chặn', () => expect(mapsUrl('https://evil.com/maps')).toBeNull())
  it('trống', () => expect(mapsUrl('')).toBeNull())
})

describe('danh mục shop', () => {
  const tpl = ['A', 'B', 'C']
  it('chưa tự quản lý thì dùng danh mục mẫu', () => expect(storeCategories({}, tpl)).toEqual(tpl))
  it('shop tự quản lý', () => expect(storeCategories({ categories: ['X'] }, tpl)).toEqual(['X']))
  it('cửa hàng cũ chỉ hiện danh mục có sản phẩm', () =>
    expect(visibleCategories({}, tpl, [{ category: 'B' }, { category: 'Riêng' }])).toEqual(['B', 'Riêng']))
  it('danh mục tự đặt hiện cả khi chưa có sản phẩm, đúng thứ tự', () =>
    expect(visibleCategories({ categories: ['Mới', 'B'] }, tpl, [{ category: 'B' }, { category: 'Lạ' }])).toEqual(['Mới', 'B', 'Lạ']))
  it('tên trùng/trống bị chặn', () => {
    expect(categoryNameError(' ', tpl)).toBeTruthy()
    expect(categoryNameError('a', tpl)).toBe('Danh mục này đã có.')
    expect(categoryNameError('A', tpl, 'A')).toBe('')
    expect(categoryNameError('D', tpl)).toBe('')
    expect(matchCategory(' GIA VỊ ', ['Gia vị', 'Bánh'])).toBe('Gia vị')
    expect(matchCategory(' Mới ', ['Gia vị'])).toBe('Mới')
  })
})

describe('sao lưu dữ liệu cửa hàng', () => {
  const store = {
    id: 's1',
    ownerUid: 'u1',
    ownerEmail: 'a@b.c',
    name: 'Tiệm Xe Minh Phát',
    slug: 'tiem-xe',
    template: 'xe-may' as const,
    phone: '0912345678',
    zalo: '0912345678',
    address: 'Lộc Ninh, Bình Phước',
    description: 'Chuyên xe máy',
    openHours: '8:00-20:00',
    shippingFee: 30000,
    freeShipFrom: 500000,
    theme: { primary: '#f97316', accent: '#ef4444', logo: '', banner: '', heroTitle: '', heroSubtitle: '' },
    bank: { bin: '970436', accountNo: '0123456789', accountName: 'NGUYEN VAN A' },
    customDomain: '',
    domainStatus: 'none' as const,
    active: true,
    status: 'open' as const,
    closedReason: '',
    closedBy: '',
    mapLocation: '',
  }
  const products = [
    {
      id: 'p1',
      name: 'Nhớt tổng hợp, loại "cao cấp"',
      price: 180000,
      oldPrice: 200000,
      stock: 12,
      category: 'Phụ tùng',
      description: 'Dùng cho xe ga',
      images: [],
      thumb: '',
      uploadCount: 0,
      specs: {},
      sizes: ['1L'],
      active: true,
    },
  ]
  const orders = [
    {
      id: 'ORD12345',
      items: [{ productId: 'p1', name: 'Nhớt tổng hợp', price: 180000, qty: 2, size: '1L', note: '' }],
      customer: { name: 'Trần B', phone: '0988000111', address: 'Lộc Ninh', note: '' },
      mode: 'Giao tận nơi',
      booking: '',
      payment: 'cod' as const,
      subtotal: 360000,
      shipping: 30000,
      discount: 0,
      couponCode: '',
      total: 390000,
      status: 'new' as const,
      stockApplied: false,
      createdAt: 1700000000000,
    },
  ]

  it('xuất JSON đầy đủ và parse lại được', () => {
    const raw = buildStoreBackupJson(store, products, orders)
    const parsed = JSON.parse(raw)
    expect(parsed.app).toBe('vhp-shop')
    expect(parsed.store.slug).toBe('tiem-xe')
    expect(parsed.products).toHaveLength(1)
    expect(parsed.orders).toHaveLength(1)
  })

  it('xuất CSV sản phẩm có BOM UTF-8 và escape dấu phẩy/ngoặc kép', () => {
    const csv = buildProductsCsv(products)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"Nhớt tổng hợp, loại ""cao cấp"""')
    expect(csv).toContain('180000')
  })

  it('xuất CSV đơn hàng có đầy đủ thông tin khách, tổng tiền và chặn công thức Excel', () => {
    const csv = buildOrdersCsv(orders)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('ORD12345')
    expect(csv).toContain('Trần B')
    expect(csv).toContain('390000')
    const injected = buildOrdersCsv([{ ...orders[0], customer: { ...orders[0].customer, name: '=HYPERLINK("http://x")', note: '+SUM(A1:A2)' } }])
    expect(injected).toContain("'=HYPERLINK(")
    expect(injected).toContain("'+SUM(A1:A2)")
  })
})

describe('DNS & ảnh & giá mặc định', () => {
  it('chấp nhận cả cname.vercel-dns.com và cname.vercel-dns-0.com', () => {
    expect(isValidCnameTarget('cname.vercel-dns-0.com.')).toBe(true)
    expect(isValidCnameTarget('cname.vercel-dns.com')).toBe(true)
    expect(isValidCnameTarget('other.example.com')).toBe(false)
  })

  it('nhận diện ảnh HEIC/HEIF từ iPhone', () => {
    expect(isHeicFile({ name: 'IMG_1234.HEIC', type: '' })).toBe(true)
    expect(isHeicFile({ name: 'photo.heif', type: 'image/heif' })).toBe(true)
    expect(isHeicFile({ name: 'photo.jpg', type: 'image/jpeg' })).toBe(false)
  })

  it('giá mặc định 20k/tháng và 200k/năm, ưu tiên cấu hình admin nếu có', () => {
    expect(displayVipPrices(null)).toEqual({ month: 20000, year: 200000, fromAdmin: false })
    expect(
      displayVipPrices({
        bank: { bin: '970436', accountNo: '12345', accountName: 'ADMIN' },
        prices: { m1: 30000, m3: 80000, m6: 150000, m12: 280000 },
      }),
    ).toEqual({ month: 30000, year: 280000, fromAdmin: true })
    expect(
      displayVipPrices({
        bank: { bin: '970436', accountNo: '12345', accountName: 'ADMIN' },
        prices: { m1: 0, m12: 200000 },
      }),
    ).toEqual({ month: 0, year: 200000, fromAdmin: true })
  })
})
