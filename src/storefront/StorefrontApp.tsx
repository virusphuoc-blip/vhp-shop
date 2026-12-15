import { useEffect, useState, type CSSProperties } from 'react'
import QRCode from 'qrcode'
import { mapsUrl } from '../lib/maps'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { loadHeadingFont } from '../lib/fonts'
import { applySeo } from '../lib/seo'
import type { Product, Review, Store } from '../lib/types'
import { canonicalStoreUrl } from '../lib/urls'
import { zaloLink } from '../lib/zalo'
import { getTemplate } from '../templates'
import { APP_NAME, CONTACT_EMAIL, COPYRIGHT, VERSION_LABEL } from '../version'
import { StoreProvider, useStore, type StoreApi } from './StoreContext'
import Home from './Home'
import ProductList from './ProductList'
import ProductDetail from './ProductDetail'
import CartPage from './CartPage'
import Checkout from './Checkout'
import OrderDone from './OrderDone'

function themeVars(store: Store): CSSProperties {
  const t = getTemplate(store.template)
  return {
    '--sp': store.theme.primary || t.palette.primary,
    '--sa': store.theme.accent || t.palette.accent,
    '--sbg': t.palette.bg,
    '--ssurf': t.palette.surface,
    '--stext': t.palette.text,
    '--smuted': t.palette.muted,
    '--sborder': t.palette.border,
    '--sradius': t.radius,
    '--sheading': t.headingFont,
    fontFamily: t.bodyFont,
    colorScheme: t.dark ? 'dark' : 'light',
  } as CSSProperties
}

function StoreHeader() {
  const { store, template, link, cartCount, demo } = useStore()
  const logo = store.theme.logo
  return (
    <>
      {demo && (
        <div className="bg-amber-400 px-3 py-1.5 text-center text-xs font-semibold text-amber-950">
          Đây là cửa hàng mẫu – <Link to={`/dang-ky?mau=${store.template}`} className="underline">tạo cửa hàng của bạn với mẫu này</Link>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-sborder bg-ssurf/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-3">
          <Link to={link()} className="flex min-w-0 flex-1 items-center gap-2.5">
            {logo ? (
              <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-sborder" />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sp text-lg text-white">{template.icon}</span>
            )}
            <span className="font-heading truncate text-lg font-bold text-stext">{store.name}</span>
          </Link>
          <nav className="hidden items-center gap-4 text-sm font-medium md:flex" aria-label="Điều hướng cửa hàng">
            <Link to={link()} className="text-smuted hover:text-sp">Trang chủ</Link>
            <Link to={link('san-pham')} className="text-smuted hover:text-sp">Sản phẩm</Link>
            {store.phone && (
              <a href={`tel:${store.phone}`} className="text-smuted hover:text-sp">
                📞 {store.phone}
              </a>
            )}
          </nav>
          <Link to={link('san-pham')} className="flex h-10 w-10 items-center justify-center rounded-full text-stext hover:bg-sbg" aria-label="Tìm kiếm sản phẩm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </Link>
          <Link to={link('gio-hang')} className="relative flex h-10 w-10 items-center justify-center rounded-full text-stext hover:bg-sbg" aria-label={`Giỏ hàng (${cartCount})`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" /><circle cx="10" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /></svg>
            {cartCount > 0 && (
              <span data-testid="cart-count" className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-sa px-1 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </header>
    </>
  )
}

function LocationQR({ location }: { location: string }) {
  const url = mapsUrl(location)
  const [img, setImg] = useState('')
  useEffect(() => {
    if (url) QRCode.toDataURL(url, { width: 220, margin: 1, errorCorrectionLevel: 'M' }).then(setImg, () => setImg(''))
  }, [url])
  if (!url || !img) return null
  return (
    <div className="flex items-center gap-3 pt-2" data-testid="location-qr">
      <img src={img} alt="Mã QR vị trí cửa hàng trên Google Maps" loading="lazy" className="h-24 w-24 shrink-0 rounded bg-white p-1" />
      <div className="text-xs">
        <p className="font-semibold text-stext">Quét mã để xem đường đi</p>
        <a href={url} target="_blank" rel="noreferrer" className="mt-1 inline-block underline hover:text-sp">Mở Google Maps ↗</a>
      </div>
    </div>
  )
}

function StoreFooter() {
  const { store, template, link } = useStore()
  return (
    <footer className="mt-12 border-t border-sborder bg-ssurf px-4 py-8 text-sm text-smuted">
      <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3">
        <div>
          <div className="font-heading text-base font-bold text-stext">{store.name}</div>
          <p className="mt-1">{store.description || template.tagline}</p>
        </div>
        <div className="space-y-1.5">
          <div className="font-semibold text-stext">Liên hệ cửa hàng</div>
          {store.address && <p>📍 {store.address}</p>}
          {store.phone && <p>📞 <a href={`tel:${store.phone}`} className="hover:text-sp">{store.phone}</a></p>}
          {store.zalo && <p>💬 <a href={zaloLink(store.zalo)} target="_blank" rel="noreferrer" className="hover:text-sp">Zalo: {store.zalo}</a></p>}
          {store.openHours && <p>🕒 {store.openHours}</p>}
          {store.mapLocation && <LocationQR location={store.mapLocation} />}
        </div>
        <div className="space-y-1.5">
          <div className="font-semibold text-stext">Mua sắm</div>
          <Link to={link()} className="block hover:text-sp">Trang chủ</Link>
          <Link to={link('san-pham')} className="block hover:text-sp">Tất cả sản phẩm</Link>
          <Link to={link('gio-hang')} className="block hover:text-sp">Giỏ hàng</Link>
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-6xl border-t border-sborder pt-4 text-center text-xs">
        <p>{COPYRIGHT}</p>
        <p className="mt-1">
          Website tạo bởi {APP_NAME} · {VERSION_LABEL} ·{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline hover:text-sp">{CONTACT_EMAIL}</a>
        </p>
      </div>
    </footer>
  )
}

function FloatingZalo() {
  const { store } = useStore()
  if (!store.zalo) return null
  return (
    <a
      href={zaloLink(store.zalo)}
      target="_blank"
      rel="noreferrer"
      className="fixed right-4 bottom-20 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#0068ff] text-xs font-extrabold text-white shadow-lg transition hover:scale-105 md:bottom-5"
      aria-label="Chat Zalo với cửa hàng"
    >
      Zalo
    </a>
  )
}

function StoreNotFound() {
  const { link } = useStore()
  return (
    <div className="px-4 py-20 text-center">
      <div className="text-5xl">🔎</div>
      <h1 className="font-heading mt-3 text-2xl font-bold">Không tìm thấy trang</h1>
      <Link to={link()} className="s-btn mt-6">Về trang chủ cửa hàng</Link>
    </div>
  )
}

function Seo() {
  const { store, template, demo, base } = useStore()
  const { pathname } = useLocation()
  useEffect(() => {
    loadHeadingFont(template.headingFont)
    const stripped = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname
    const relPath = stripped === '/' ? '' : stripped.replace(/\/+$/, '')
    applySeo({
      title: `${store.name} – ${template.name}`,
      description: store.description || `${store.name}: ${store.theme.heroSubtitle || template.heroSubtitle} Đặt hàng online, thanh toán COD, chuyển khoản VietQR hoặc qua Zalo.`,
      image: store.theme.banner,
      canonical: demo ? undefined : canonicalStoreUrl(store, relPath),
    })
  }, [store, template, demo, base, pathname])
  return null
}

export default function StorefrontApp(props: { store: Store; products: Product[]; reviews: Review[]; api: StoreApi; demo: boolean; base: string }) {
  return (
    <StoreProvider {...props}>
      <div style={themeVars(props.store)} className="flex min-h-screen flex-col bg-sbg text-stext">
        <Seo />
        <StoreHeader />
        <main className="flex-1">
          <Routes>
            <Route index element={<Home />} />
            <Route path="san-pham" element={<ProductList />} />
            <Route path="san-pham/:productId" element={<ProductDetail />} />
            <Route path="gio-hang" element={<CartPage />} />
            <Route path="thanh-toan" element={<Checkout />} />
            <Route path="don-hang/:orderId" element={<OrderDone />} />
            <Route path="*" element={<StoreNotFound />} />
          </Routes>
        </main>
        <StoreFooter />
        <FloatingZalo />
      </div>
    </StoreProvider>
  )
}
