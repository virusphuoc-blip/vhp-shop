import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { AdminZaloLink, FreeClosedNotice, PlanBadge } from '../../components/PlanBits'
import { PlatformShell } from '../../components/PlatformShell'
import { Alert, Spinner } from '../../components/ui'
import { createStore, getDisabledTemplates, isSlugTaken } from '../../lib/db'
import { ROOT_DOMAIN, ROOT_DOMAINS } from '../../lib/env'
import { canChangeTemplate, canCreateStore, effectivePlan, limitsFor } from '../../lib/plans'
import { applySeo } from '../../lib/seo'
import { slugify, validateSlug } from '../../lib/slug'
import type { TemplateId } from '../../lib/types'
import { allSubdomainUrls, pathStoreLabel, subdomainLabel } from '../../lib/urls'
import { usePlatformConfig } from '../../lib/usePlatformConfig'
import { CATEGORIES, isTemplateId, TEMPLATES } from '../../templates'

type SlugState = 'idle' | 'checking' | 'free' | 'taken' | 'invalid'

export default function CreateStore() {
  const { user, account, accountLoading } = useAuth()
  const { plans, settings, loading: cfgLoading } = usePlatformConfig()
  const plan = effectivePlan(account)
  const limits = limitsFor(plans, plan)
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const initial = sp.get('mau') || ''
  const [step, setStep] = useState<1 | 2>(isTemplateId(initial) ? 2 : 1)
  const [template, setTemplate] = useState<TemplateId>(isTemplateId(initial) ? initial : 'quan-ao')
  const [disabled, setDisabled] = useState<string[]>([])
  const [catFilter, setCatFilter] = useState<string>('all')
  const [tplSearch, setTplSearch] = useState('')
  const [name, setName] = useState('')
  const [slugInput, setSlugInput] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [subdomainRoot, setSubdomainRoot] = useState<string>(ROOT_DOMAIN)
  const [phone, setPhone] = useState('')
  const [zalo, setZalo] = useState('')
  const [zaloSame, setZaloSame] = useState(true)
  const [address, setAddress] = useState('')
  const [samples, setSamples] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    applySeo({ title: 'Tạo cửa hàng – VHP Shop', description: 'Chọn mẫu và tạo website bán hàng riêng của bạn với trang chủ dựng sẵn và subdomain miễn phí.' })
    getDisabledTemplates().then(setDisabled)
  }, [])

  const slug = slugEdited ? slugInput : slugify(name)
  const slugError = slug ? validateSlug(slug) : null
  const [check, setCheck] = useState<{ slug: string; state: SlugState; error?: string } | null>(null)
  useEffect(() => {
    if (!slug || slugError) return
    let cancelled = false
    const t = setTimeout(async () => {
      try {
        const taken = await isSlugTaken(slug)
        if (!cancelled) setCheck({ slug, state: taken ? 'taken' : 'free' })
      } catch {
        if (!cancelled) setCheck({ slug, state: 'invalid', error: 'Không kiểm tra được tên miền phụ, vui lòng thử lại.' })
      }
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [slug, slugError])
  const slugState: SlugState = !slug ? 'idle' : slugError ? 'invalid' : check?.slug === slug ? check.state : 'checking'
  const slugMsg = slugError || (check?.slug === slug ? check.error : '') || ''

  const visibleGroups = useMemo(() => {
    const q = tplSearch.trim().toLowerCase()
    return CATEGORIES.filter((c) => catFilter === 'all' || c.id === catFilter)
      .map((c) => ({
        cat: c,
        list: TEMPLATES.filter(
          (t) =>
            t.category === c.id &&
            !disabled.includes(t.id) &&
            (!q || t.name.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)),
        ),
      }))
      .filter((g) => g.list.length > 0)
  }, [catFilter, tplSearch, disabled])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setErr('')
    if (slugState !== 'free') return setErr('Vui lòng chọn tên miền phụ hợp lệ và chưa được sử dụng.')
    if (!/^[0-9+ .]{8,15}$/.test(phone.trim())) return setErr('Số điện thoại không hợp lệ.')
    setBusy(true)
    try {
      const id = await createStore(
        user,
        { name, slug, template, phone, zalo: zaloSame ? phone : zalo, address, subdomainRoot },
        samples,
        limits?.maxProducts,
      )
      nav(`/quan-ly/${id}?moi=1`, { replace: true })
    } catch (e2) {
      const code = (e2 as { code?: string }).code
      const blocked = code === 'permission-denied' && !canCreateStore(settings, account)
      setErr(
        blocked
          ? 'Hiện chỉ mở đăng ký VIP — liên hệ quản trị qua Zalo 0988474228'
          : code === 'permission-denied'
            ? 'Tên miền phụ vừa có người dùng, vui lòng chọn tên khác.'
            : (e2 as Error).message,
      )
      if (code === 'permission-denied' && !blocked) setCheck({ slug, state: 'taken' })
    } finally {
      setBusy(false)
    }
  }

  if (cfgLoading || accountLoading) return <PlatformShell><Spinner full /></PlatformShell>
  if (!canCreateStore(settings, account))
    return (
      <PlatformShell>
        <div className="mx-auto max-w-lg px-4 py-10">
          <div className="card space-y-2 text-center">
            <div className="text-4xl">👑</div>
            <h1 className="text-xl font-bold">Tạo cửa hàng mới</h1>
            <Alert kind="warn"><FreeClosedNotice /></Alert>
          </div>
        </div>
      </PlatformShell>
    )

  const selectedTpl = TEMPLATES.find((t) => t.id === template)

  return (
    <PlatformShell>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-indigo-600">Bước {step}/2</p>
            <h1 className="text-2xl font-extrabold">{step === 1 ? 'Chọn mẫu giao diện' : 'Thông tin cửa hàng'}</h1>
          </div>
          <PlanBadge plan={plan} vipExpiresAt={account?.vipExpiresAt} />
        </div>

        {step === 1 && (
          <>
            <p className="mt-1 text-sm text-slate-600">
              {TEMPLATES.length} mẫu · {CATEGORIES.length} ngành hàng — có sẵn trang chủ hoàn chỉnh, bạn có thể xem thử trước khi chọn.
            </p>
            {!canChangeTemplate(limits) && (
              <div className="mt-3" data-testid="template-lock-note">
                <Alert kind="info">
                  Gói Thường chọn 1 giao diện cho cửa hàng – sau khi tạo sẽ khoá. Đổi giao diện cần VIP (liên hệ <AdminZaloLink />).
                </Alert>
              </div>
            )}

            <div className="mt-4 space-y-3">
              <input
                type="search"
                className="field"
                placeholder="Tìm nhanh ngành hàng hoặc tên mẫu..."
                value={tplSearch}
                onChange={(e) => setTplSearch(e.target.value)}
                aria-label="Tìm mẫu giao diện"
              />
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Lọc ngành hàng">
                <button
                  type="button"
                  onClick={() => setCatFilter('all')}
                  aria-pressed={catFilter === 'all'}
                  className={`min-h-9 shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${catFilter === 'all' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                >
                  Tất cả
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCatFilter(c.id)}
                    aria-pressed={catFilter === c.id}
                    className={`min-h-9 shrink-0 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${catFilter === c.id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                  >
                    {c.icon} {c.name}
                  </button>
                ))}
              </div>
            </div>

            {visibleGroups.map(({ cat: c, list }) => (
              <section key={c.id} className="mt-5" data-testid="template-group">
                <h2 className="text-sm font-bold text-slate-700">
                  {c.icon} {c.name} <span className="font-normal text-slate-500">· {list.length} mẫu</span>
                </h2>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {list.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-center gap-3 rounded-xl border-2 p-3 transition ${template === t.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                    >
                      <button
                        type="button"
                        onClick={() => setTemplate(t.id)}
                        aria-pressed={template === t.id}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-3xl"
                          style={{ background: t.palette.bg, border: `3px solid ${t.palette.primary}` }}
                        >
                          {t.icon}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-bold">{t.name}</span>
                          <span className="block line-clamp-2 text-xs text-slate-600">{t.tagline}</span>
                        </span>
                      </button>
                      <Link
                        to={`/mau/${t.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                      >
                        Xem thử ↗
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            ))}

            <div className="sticky bottom-3 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
              <div className="min-w-0 text-sm">
                <span className="text-slate-500">Đang chọn:</span>{' '}
                <b className="truncate">{selectedTpl?.icon} {selectedTpl?.name}</b>
              </div>
              <button type="button" className="btn-primary min-h-11 shrink-0 px-6" onClick={() => setStep(2)}>
                Tiếp tục →
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <form onSubmit={submit} className="card mt-5 space-y-4 p-5">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">
              <span>
                Mẫu đã chọn: <b>{selectedTpl?.icon} {selectedTpl?.name}</b>
              </span>
              <button type="button" className="font-semibold text-indigo-600 hover:underline" onClick={() => setStep(1)}>
                Đổi mẫu
              </button>
            </div>
            {err && <Alert>{err}</Alert>}
            <div>
              <label className="label" htmlFor="store-name">Tên cửa hàng</label>
              <input id="store-name" className="field" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} required placeholder="VD: Tiệm Xe Minh Phát" />
            </div>
            <div>
              <label className="label" htmlFor="store-slug">Tên miền phụ miễn phí (slug)</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="store-slug"
                  className="field flex-1"
                  value={slug}
                  maxLength={30}
                  placeholder="tiem-xe-minh-phat"
                  onChange={(e) => {
                    setSlugEdited(true)
                    setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                  }}
                  required
                />
                <select
                  aria-label="Chọn đuôi subdomain ưu tiên"
                  className="field sm:w-52"
                  value={subdomainRoot}
                  onChange={(e) => setSubdomainRoot(e.target.value)}
                >
                  {ROOT_DOMAINS.map((r) => (
                    <option key={r} value={r}>.{r}</option>
                  ))}
                </select>
              </div>
              <p className="mt-1.5 text-sm" aria-live="polite">
                {slugState === 'checking' && <span className="text-slate-500">Đang kiểm tra...</span>}
                {slugState === 'free' && (
                  <span className="text-emerald-700">
                    ✓ Có thể sử dụng: <b>{subdomainLabel(slug, subdomainRoot)}</b>
                  </span>
                )}
                {slugState === 'taken' && <span className="text-rose-600">✗ Tên này đã có cửa hàng sử dụng, hãy sửa lại.</span>}
                {slugState === 'invalid' && <span className="text-rose-600">{slugMsg}</span>}
              </p>
              {slugState === 'free' && (
                <div className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                  <p className="font-semibold text-slate-700">Cùng 1 cửa hàng mở được trên cả {ROOT_DOMAINS.length} đuôi miễn phí:</p>
                  <ul className="mt-1 space-y-0.5 font-mono">
                    {allSubdomainUrls(slug).map((x) => (
                      <li key={x.root}>
                        • {x.label} {x.root === subdomainRoot && <span className="font-sans font-semibold text-indigo-700">(địa chỉ chính)</span>}
                      </li>
                    ))}
                    <li>• {pathStoreLabel(slug)} <span className="font-sans text-slate-500">(đường dẫn dự phòng)</span></li>
                  </ul>
                </div>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="store-phone">Số điện thoại</label>
                <input id="store-phone" type="tel" inputMode="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="0912345678" />
              </div>
              <div>
                <label className="label" htmlFor="store-zalo">Số Zalo</label>
                <input id="store-zalo" type="tel" inputMode="tel" className="field" value={zaloSame ? phone : zalo} disabled={zaloSame} onChange={(e) => setZalo(e.target.value)} />
                <label className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                  <input type="checkbox" checked={zaloSame} onChange={(e) => setZaloSame(e.target.checked)} /> Giống số điện thoại
                </label>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="store-address">Địa chỉ cửa hàng</label>
              <textarea id="store-address" className="field" rows={2} maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} required placeholder="Số nhà, đường, phường/xã, tỉnh/thành" />
            </div>
            <label className="flex items-start gap-2.5 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 text-sm">
              <input type="checkbox" className="mt-1" checked={samples} onChange={(e) => setSamples(e.target.checked)} />
              <span>
                <b className="block text-slate-900">Tạo sẵn trang chủ hoàn chỉnh + 6 sản phẩm mẫu theo ngành</b>
                <span className="text-xs text-slate-600">
                  Cửa hàng có ngay banner, danh mục, sản phẩm mẫu và thông tin liên hệ để bán ngay. Có thể sửa hoặc xoá nhanh toàn bộ sản phẩm mẫu trong 1 bấm ở mục Sản phẩm.
                </span>
              </span>
            </label>
            <button type="submit" disabled={busy || slugState !== 'free'} className="btn-primary min-h-12 w-full py-3 text-base">
              {busy ? 'Đang tạo cửa hàng...' : 'Tạo cửa hàng ngay'}
            </button>
          </form>
        )}
      </div>
    </PlatformShell>
  )
}
