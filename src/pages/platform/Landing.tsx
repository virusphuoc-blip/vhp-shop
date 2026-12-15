import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { PlanComparison } from '../../components/PlanBits'
import { PlatformShell } from '../../components/PlatformShell'
import { ROOT_DOMAINS } from '../../lib/env'
import { formatVND } from '../../lib/money'
import { displayVipPrices } from '../../lib/plans'
import { applySeo } from '../../lib/seo'
import { usePlatformConfig } from '../../lib/usePlatformConfig'
import { CONTACT_EMAIL } from '../../version'
import { CATEGORIES, TEMPLATES } from '../../templates'

const FLAGSHIP_IDS = ['quan-ao', 'cafe', 'xe-may', 'do-an', 'dien-tu', 'noi-that'] as const

const FEATURES = [
  {
    icon: '⚡',
    title: 'Tạo web trong 2 phút, không cần biết code',
    text: 'Chọn ngành hàng, điền tên cửa hàng là có ngay website hoạt động cùng trang chủ dựng sẵn.',
  },
  {
    icon: '🌐',
    title: 'Miễn phí subdomain 3 đuôi + tên miền riêng',
    text: `Tự động có địa chỉ trên .${ROOT_DOMAINS.join(', .')} và hỗ trợ gắn tên miền riêng như shopcuaban.vn.`,
  },
  {
    icon: '☁️',
    title: 'Sao lưu dữ liệu liên tục',
    text: 'Dữ liệu đồng bộ thời gian thực trên đám mây Firebase Firestore và cho phép chủ shop tải bản sao lưu JSON/CSV bất cứ lúc nào.',
  },
  {
    icon: '💳',
    title: 'COD · VietQR · Zalo · 0% hoa hồng',
    text: 'Khách trả tiền khi nhận, quét VietQR tự điền số tiền & nội dung hoặc gửi đơn qua Zalo. Không thu hoa hồng trên đơn.',
  },
  {
    icon: '🎨',
    title: `${TEMPLATES.length} mẫu giao diện · ${CATEGORIES.length} ngành hàng`,
    text: 'Trang chủ dựng sẵn banner, danh mục, sản phẩm mẫu, thông tin liên hệ và bản đồ — chỉ cần sửa là bán ngay.',
  },
  {
    icon: '📈',
    title: 'Chuẩn SEO Google · chia sẻ Facebook/Zalo đẹp',
    text: 'Tự động thẻ tiêu đề, mô tả, ảnh xem trước riêng cho từng cửa hàng và tối ưu mượt trên điện thoại.',
  },
]

export default function Landing() {
  const { user } = useAuth()
  const { plans, payment } = usePlatformConfig()
  const prices = displayVipPrices(payment)
  const [selectedCat, setSelectedCat] = useState<string>('all')
  const [search, setSearch] = useState('')

  const headlinePrice = prices.month > 0 ? `${formatVND(prices.month)}/tháng` : `${formatVND(prices.year)}/năm`

  useEffect(() => {
    applySeo({
      title: `VHP Shop – Tạo website bán hàng riêng chỉ ${headlinePrice}`,
      description: `VHP Shop giúp bạn tự tạo website bán hàng riêng với ${TEMPLATES.length} mẫu giao diện cho ${CATEGORIES.length} ngành hàng, miễn phí subdomain, trang chủ dựng sẵn, đặt hàng COD / VietQR / Zalo và sao lưu dữ liệu liên tục.`,
    })
  }, [headlinePrice])

  const cta = user ? '/tao-cua-hang' : '/dang-ky'

  const flagshipTemplates = useMemo(
    () => FLAGSHIP_IDS.map((id) => TEMPLATES.find((t) => t.id === id)).filter((t): t is (typeof TEMPLATES)[number] => Boolean(t)),
    [],
  )

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase()
    return CATEGORIES.filter((c) => selectedCat === 'all' || c.id === selectedCat)
      .map((c) => ({
        cat: c,
        items: TEMPLATES.filter(
          (t) =>
            t.category === c.id &&
            (!q || t.name.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)),
        ),
      }))
      .filter((g) => g.items.length > 0)
  }, [selectedCat, search])

  return (
    <PlatformShell wide>
      {/* Dải thông báo quảng bá nổi bật ngay màn hình đầu */}
      <div className="bg-amber-400 px-4 py-2.5 text-center text-xs font-bold text-amber-950 sm:text-sm" data-testid="promo-banner">
        🎉 Xây dựng trang web riêng chỉ{' '}
        {prices.month > 0 && <span className="underline">{formatVND(prices.month)}/tháng/website</span>}
        {prices.month > 0 && prices.year > 0 && ' hoặc '}
        {prices.year > 0 && <span className="underline">{formatVND(prices.year)}/năm</span>} · Miễn phí subdomain · Hệ thống sao lưu dữ liệu liên tục
      </div>

      {/* Hero + Khối giá ngay màn hình đầu */}
      <section className="bg-gradient-to-br from-indigo-700 via-violet-700 to-indigo-900 px-4 py-10 text-white sm:py-14">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              ✨ {TEMPLATES.length} mẫu giao diện · {CATEGORIES.length} ngành hàng · Không phí hoa hồng
            </p>
            <h1 className="mt-4 text-3xl leading-tight font-extrabold sm:text-5xl">
              Website bán hàng <span className="text-amber-300">của riêng bạn</span> — trang chủ dựng sẵn, bán ngay trong 2 phút
            </h1>
            <p className="mt-4 max-w-2xl text-base text-indigo-100 sm:text-lg">
              Xây dựng trang web riêng chỉ{' '}
              {prices.month > 0 && <b className="text-white">{formatVND(prices.month)}/tháng</b>}
              {prices.month > 0 && prices.year > 0 && ' hoặc '}
              {prices.year > 0 && <b className="text-white">{formatVND(prices.year)}/năm</b>}. Miễn phí subdomain, hỗ trợ gắn tên miền riêng chuyên nghiệp,
              đặt hàng COD / VietQR / Zalo và sao lưu dữ liệu liên tục.
            </p>

            {/* 3 đuôi subdomain miễn phí */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-indigo-200">Miễn phí subdomain:</span>
              {ROOT_DOMAINS.map((root) => (
                <span key={root} className="rounded-full bg-white/15 px-2.5 py-1 font-mono text-white">
                  ten-shop.{root}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={cta} className="btn min-h-12 bg-white px-6 py-3 text-base font-bold text-indigo-800 shadow-lg hover:bg-indigo-50">
                Tạo cửa hàng ngay
              </Link>
              <a href="#mau-noi-bat" className="btn min-h-12 border border-white/40 px-5 py-3 text-base text-white hover:bg-white/10">
                Xem {TEMPLATES.length} mẫu giao diện
              </a>
            </div>
            <p className="mt-3 text-xs text-indigo-200">
              Hỗ trợ tiếng Việt · Nâng cấp / huỷ linh hoạt · Liên hệ: <a href={`mailto:${CONTACT_EMAIL}`} className="underline">{CONTACT_EMAIL}</a>
            </p>
          </div>

          {/* Khối giá nổi bật */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-2xl ring-1 ring-white/20" data-testid="pricing-highlight">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-indigo-600 uppercase">Bảng giá minh bạch</span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">Tiết kiệm 2 tháng</span>
              </div>
              <div className={`mt-3 grid gap-3 ${prices.month > 0 && prices.year > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {prices.month > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-xs font-semibold text-slate-500">Gói tháng</div>
                    <div className="mt-1 text-xl font-extrabold text-indigo-700 sm:text-2xl">{formatVND(prices.month)}</div>
                    <div className="text-xs text-slate-500">/ tháng / website</div>
                  </div>
                )}
                {prices.year > 0 && (
                  <div className="rounded-xl border-2 border-indigo-600 bg-indigo-50/70 p-3">
                    <div className="text-xs font-semibold text-indigo-700">Gói năm (phổ biến)</div>
                    <div className="mt-1 text-xl font-extrabold text-indigo-800 sm:text-2xl">{formatVND(prices.year)}</div>
                    <div className="text-xs text-indigo-700">/ năm / website</div>
                  </div>
                )}
              </div>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-700 sm:text-sm">
                <li>✓ Miễn phí subdomain (.vhphuoc.io.vn · .locninhcity.io.vn · .locninhcity.ap.vn)</li>
                <li>✓ Trang chủ dựng sẵn theo ngành — chỉ sửa là bán</li>
                <li>✓ Hỗ trợ gắn tên miền riêng chuyên nghiệp (shopabc.vn)</li>
                <li>✓ Hệ thống sao lưu dữ liệu đám mây liên tục + tải file sao lưu</li>
                <li>✓ Không thu phí hoa hồng trên đơn hàng</li>
              </ul>
              <Link to={cta} className="btn-primary mt-4 min-h-11 w-full py-2.5 text-sm">
                Bắt đầu tạo website ngay →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3 bước nhanh */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-extrabold sm:text-3xl">3 bước mở cửa hàng online chuyên nghiệp</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ['1', 'Đăng ký trong 30 giây', 'Bằng email hoặc tài khoản Google, bắt đầu miễn phí ngay.'],
            ['2', 'Chọn mẫu & tên cửa hàng', 'Nhận ngay trang chủ dựng sẵn theo ngành cùng địa chỉ subdomain miễn phí 3 đuôi.'],
            ['3', 'Sửa nội dung & nhận đơn', 'Cập nhật sản phẩm, gắn VietQR/Zalo và chia sẻ link bán hàng trên điện thoại mọi lúc.'],
          ].map(([n, t, d]) => (
            <li key={n} className="card p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">{n}</div>
              <h3 className="mt-3 text-base font-bold">{t}</h3>
              <p className="mt-1 text-sm text-slate-600">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Mẫu Flagship nổi bật */}
      <section id="mau-noi-bat" className="scroll-mt-16 border-y border-slate-200 bg-white px-4 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-indigo-600 uppercase">Thiết kế chuẩn thương mại điện tử</p>
              <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Mẫu giao diện nổi bật (Flagship)</h2>
              <p className="mt-1 text-sm text-slate-600">
                Trang chủ dựng sẵn đầy đủ banner, thanh uy tín, danh mục, giỏ hàng và chốt đơn mượt trên di động. Đổi mẫu bất cứ lúc nào không mất dữ liệu.
              </p>
            </div>
            <a href="#mau" className="text-sm font-semibold text-indigo-700 hover:underline">Xem tất cả {TEMPLATES.length} mẫu ↓</a>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {flagshipTemplates.map((t) => (
              <article key={t.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div
                  className="relative flex h-36 items-center justify-between px-5"
                  style={{ background: `linear-gradient(135deg, ${t.palette.bg} 0%, ${t.palette.surface} 55%, ${t.palette.primary} 145%)` }}
                >
                  <div>
                    <span className="inline-block rounded-full bg-black/10 px-2 py-0.5 text-[11px] font-bold uppercase" style={{ color: t.palette.text }}>
                      Flagship
                    </span>
                    <div className="mt-1 text-2xl font-extrabold" style={{ color: t.palette.text }}>
                      {t.name}
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      {[t.palette.primary, t.palette.accent, t.palette.bg, t.palette.text].map((col, i) => (
                        <span key={i} className="h-4 w-4 rounded-full border border-black/15" style={{ background: col }} />
                      ))}
                    </div>
                  </div>
                  <span className="text-5xl transition group-hover:scale-110">{t.icon}</span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-sm text-slate-600">{t.tagline}</p>
                  <div className="mt-4 flex gap-2 pt-1">
                    <Link to={`/mau/${t.id}`} className="btn-ghost min-h-10 flex-1">Xem thử trực tiếp</Link>
                    <Link to={`${cta}?mau=${t.id}`} className="btn-primary min-h-10 flex-1">Dùng mẫu này</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Tính năng & So sánh gói */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-extrabold sm:text-3xl">Đủ công cụ để bán hàng chuyên nghiệp</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-5">
              <div className="text-2xl">{f.icon}</div>
              <h3 className="mt-2 font-bold text-slate-900">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-10 max-w-2xl">
          <PlanComparison plans={plans} payment={payment} />
        </div>
      </section>

      {/* Thư viện 100 mẫu có bộ lọc & tìm kiếm */}
      <section id="mau" className="scroll-mt-16 border-t border-slate-200 bg-white px-4 py-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-2xl font-extrabold sm:text-3xl">
            {TEMPLATES.length} mẫu giao diện cho {CATEGORIES.length} ngành hàng
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            Lọc nhanh theo ngành hàng hoặc tìm theo tên mẫu. Mỗi mẫu đều có thể xem thử trước khi tạo cửa hàng.
          </p>

          <div className="mx-auto mt-5 max-w-md">
            <input
              type="search"
              className="field"
              placeholder="Tìm ngành hàng hoặc mẫu (vd: cafe, quần áo, hoa tươi...)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Tìm mẫu giao diện"
            />
          </div>

          <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Lọc theo ngành hàng">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              aria-pressed={selectedCat === 'all'}
              className={`min-h-9 shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${selectedCat === 'all' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'}`}
            >
              Tất cả ({TEMPLATES.length})
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                aria-pressed={selectedCat === c.id}
                className={`min-h-9 shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap sm:text-sm ${selectedCat === c.id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'}`}
              >
                {c.icon} {c.name}
              </button>
            ))}
          </div>

          {filteredCategories.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">Không tìm thấy mẫu phù hợp với “{search}”.</p>
          ) : (
            filteredCategories.map(({ cat: c, items }) => (
              <div key={c.id} className="mt-8" data-testid="landing-category">
                <h3 className="text-lg font-bold">{c.icon} {c.name} <span className="text-sm font-normal text-slate-500">· {items.length} mẫu</span></h3>
                <div className="no-scrollbar -mx-4 mt-3 flex snap-x gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
                  {items.map((t) => (
                    <article key={t.id} className="flex w-64 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200 shadow-sm lg:w-auto">
                      <div
                        className="flex h-28 items-center justify-between px-4"
                        style={{ background: `linear-gradient(135deg, ${t.palette.bg} 0%, ${t.palette.surface} 55%, ${t.palette.primary} 140%)` }}
                      >
                        <div>
                          <div className="text-[11px] font-semibold uppercase" style={{ color: t.palette.primary }}>Mẫu</div>
                          <div className="text-xl font-extrabold" style={{ color: t.palette.text }}>{t.name}</div>
                          <div className="mt-1.5 flex gap-1.5">
                            {[t.palette.primary, t.palette.accent, t.palette.bg, t.palette.text].map((col, i) => (
                              <span key={i} className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: col }} />
                            ))}
                          </div>
                        </div>
                        <span className="text-4xl">{t.icon}</span>
                      </div>
                      <div className="flex flex-1 flex-col p-3.5">
                        <p className="text-xs text-slate-600 sm:text-sm">{t.tagline}</p>
                        <div className="mt-auto flex gap-2 pt-3">
                          <Link to={`/mau/${t.id}`} className="btn-ghost min-h-9 flex-1 px-2 py-1.5 text-xs">Xem mẫu</Link>
                          <Link to={`${cta}?mau=${t.id}`} className="btn-primary min-h-9 flex-1 px-2 py-1.5 text-xs">Dùng mẫu</Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))
          )}

          <div className="mt-12 rounded-2xl bg-indigo-50 p-6 text-center">
            <h3 className="text-xl font-extrabold text-indigo-950">Sẵn sàng mở cửa hàng online của riêng bạn?</h3>
            <p className="mt-1 text-sm text-indigo-900/80">
              Chỉ {formatVND(prices.month)}/tháng hoặc {formatVND(prices.year)}/năm · Miễn phí subdomain · Không phí hoa hồng.
            </p>
            <Link to={cta} className="btn-primary mt-4 min-h-11 px-7 py-3 text-base">
              Tạo cửa hàng ngay
            </Link>
          </div>
        </div>
      </section>
    </PlatformShell>
  )
}
