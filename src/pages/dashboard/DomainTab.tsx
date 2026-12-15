import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui'
import { setCustomDomain, setDomainStatus, updateStore } from '../../lib/db'
import { checkDomain, requiredRecords, type DomainCheck } from '../../lib/dns'
import { PLATFORM_ADMIN_ZALO as ADMIN_ZALO, ROOT_DOMAINS } from '../../lib/env'
import { isManagedRootDomain } from '../../lib/host'
import { normalizeDomain } from '../../lib/slug'
import type { DomainStatus } from '../../lib/types'
import { allSubdomainUrls, canonicalStoreUrl, pathStoreLabel, pathStoreUrl, preferredStoreRoot } from '../../lib/urls'
import { zaloLink } from '../../lib/zalo'
import { CONTACT_EMAIL } from '../../version'
import { useDash } from './DashContext'

const STATUS: Record<DomainStatus, { label: string; cls: string; desc: string }> = {
  none: { label: 'Chưa trỏ DNS', cls: 'bg-slate-200 text-slate-700', desc: 'Chưa thấy bản ghi DNS đúng. Hãy thêm bản ghi ở Bước 2 tại nơi bạn mua tên miền.' },
  pending: { label: 'Chờ gắn Vercel & SSL', cls: 'bg-amber-100 text-amber-800', desc: 'DNS đã trỏ đúng. Đang chờ quản trị VHP Shop gắn tên miền vào project Vercel để tự cấp chứng chỉ SSL (HTTPS).' },
  done: { label: 'Đã hoạt động (HTTPS)', cls: 'bg-emerald-100 text-emerald-800', desc: 'Tên miền riêng đã trỏ đúng và hoạt động an toàn với chứng chỉ SSL (HTTPS).' },
}

function CopyButton({ value, label = 'Sao chép' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(
          () => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          },
          () => {},
        )
      }}
    >
      {copied ? '✓ Đã chép' : label}
    </button>
  )
}

export default function DomainTab() {
  const { store, setStore } = useDash()
  const [input, setInput] = useState(store.customDomain)
  const [msg, setMsg] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [rootMsg, setRootMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [rootBusy, setRootBusy] = useState(false)
  const [checkResult, setCheckResult] = useState<DomainCheck | null>(null)

  const currentRoot = preferredStoreRoot(store)
  const subdomains = allSubdomainUrls(store.slug)
  const primaryUrl = canonicalStoreUrl(store)

  const selectRoot = async (root: string) => {
    if (root === currentRoot) return
    setRootMsg(null)
    setRootBusy(true)
    try {
      const theme = { ...store.theme, subdomainRoot: root }
      await updateStore(store.id, { theme })
      setStore({ ...store, theme })
      setRootMsg({ kind: 'success', text: `Đã đổi địa chỉ subdomain hiển thị chính sang ${store.slug}.${root}.` })
    } catch (e2) {
      setRootMsg({ kind: 'error', text: (e2 as Error).message })
    } finally {
      setRootBusy(false)
    }
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(null)
    const d = normalizeDomain(input)
    if (d && (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d) || isManagedRootDomain(d, ROOT_DOMAINS))) {
      return setMsg({ kind: 'error', text: 'Tên miền không hợp lệ hoặc trùng đuôi subdomain miễn phí của hệ thống.' })
    }
    setBusy(true)
    try {
      await setCustomDomain(store, d)
      setStore({ ...store, customDomain: d, domainStatus: 'none' })
      setInput(d)
      setCheckResult(null)
      setMsg({ kind: 'success', text: d ? 'Đã lưu tên miền riêng. Hãy làm tiếp Bước 2 bên dưới.' : 'Đã gỡ tên miền riêng.' })
    } catch (e2) {
      setMsg({ kind: 'error', text: (e2 as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    setMsg(null)
    setBusy(true)
    try {
      const r = await checkDomain(store.customDomain)
      setCheckResult(r)
      if (r.status !== store.domainStatus) {
        await setDomainStatus(store.id, r.status)
        setStore({ ...store, domainStatus: r.status })
      }
    } catch {
      setMsg({ kind: 'error', text: 'Không kiểm tra được DNS, vui lòng thử lại sau vài giây.' })
    } finally {
      setBusy(false)
    }
  }

  const records = store.customDomain ? requiredRecords(store.customDomain) : []
  const st = STATUS[store.domainStatus]
  const dnsOk = checkResult ? checkResult.dnsOk : store.domainStatus === 'pending' || store.domainStatus === 'done'
  const sslOk = checkResult ? checkResult.sslOk : store.domainStatus === 'done'

  return (
    <div className="space-y-5">
      {/* Subdomain miễn phí đa root domain */}
      <section className="card space-y-3" data-testid="subdomain-section">
        <div>
          <h2 className="text-base font-bold">Subdomain miễn phí ({ROOT_DOMAINS.length} đuôi)</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Cùng một cửa hàng tự động mở được trên cả {ROOT_DOMAINS.length} đuôi miễn phí. Chọn 1 đuôi làm địa chỉ chính (canonical SEO) để chia sẻ cho khách:
          </p>
        </div>
        <ul className="space-y-2">
          {subdomains.map((item) => {
            const active = item.root === currentRoot
            return (
              <li
                key={item.root}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm ${active ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-200 bg-white'}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <a href={item.url} target="_blank" rel="noreferrer" className="truncate font-mono font-semibold text-indigo-700 hover:underline">
                      {item.label}
                    </a>
                    {active && <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">Chính</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <CopyButton value={item.url} />
                  {!active && (
                    <button
                      type="button"
                      disabled={rootBusy}
                      onClick={() => selectRoot(item.root)}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Đặt làm chính
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
        {rootMsg && <Alert kind={rootMsg.kind}>{rootMsg.text}</Alert>}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span>
            Đường dẫn dự phòng luôn hoạt động:{' '}
            <a href={pathStoreUrl(store.slug)} target="_blank" rel="noreferrer" className="font-mono font-semibold text-indigo-700" data-testid="free-address">
              {pathStoreLabel(store.slug)}
            </a>
          </span>
          <CopyButton value={primaryUrl} label="Chép link chính" />
        </div>
      </section>

      {/* Bước 1: Nhập tên miền riêng chuyên nghiệp */}
      <form onSubmit={save} className="card space-y-3">
        <div>
          <h2 className="text-base font-bold">Gắn tên miền riêng chuyên nghiệp</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Dùng tên miền thương hiệu của riêng bạn (ví dụ <code>shopabc.vn</code> hoặc <code>www.shopabc.vn</code>) cho cửa hàng.
          </p>
        </div>
        <div>
          <label className="label" htmlFor="domain">Bước 1: Nhập tên miền bạn đã mua</label>
          <div className="flex gap-2">
            <input
              id="domain"
              className="field"
              placeholder="vd: shopabc.vn hoặc www.shopabc.vn"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn-primary min-h-11 shrink-0" disabled={busy}>Lưu</button>
          </div>
          <p className="mt-1 text-xs text-slate-500">Để trống rồi bấm Lưu nếu muốn gỡ tên miền riêng.</p>
        </div>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      </form>

      {/* Bước 2, 3, 4: Hướng dẫn DNS + Kiểm tra DNS/SSL + Bước Admin/Vercel */}
      {store.customDomain && (
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold break-all">{store.customDomain}</h3>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${st.cls}`} data-testid="domain-status">
              {st.label}
            </span>
          </div>
          <p className="text-sm text-slate-600">{st.desc}</p>

          {/* Trạng thái DNS & SSL trực quan */}
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="font-semibold text-slate-500">Trạng thái DNS</div>
              <div className={`mt-1 text-sm font-bold ${dnsOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                {dnsOk ? '✓ Đã trỏ đúng về Vercel' : '⏳ Chưa trỏ hoặc chưa khớp'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="font-semibold text-slate-500">Chứng chỉ SSL (HTTPS)</div>
              <div className={`mt-1 text-sm font-bold ${sslOk ? 'text-emerald-700' : 'text-slate-600'}`}>
                {sslOk ? '✓ Đã cấp SSL & hoạt động HTTPS' : '⏳ Chờ gắn trên Vercel để cấp SSL'}
              </div>
            </div>
          </div>

          {/* Bước 2: Bản ghi DNS */}
          <div>
            <div className="mb-1.5 text-sm font-bold">Bước 2: Thêm bản ghi DNS tại nhà cung cấp tên miền (Cloudflare, Mắt Bão, PA, Tenten...)</div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="p-2.5">Loại</th>
                    <th className="p-2.5">Tên / Host</th>
                    <th className="p-2.5">Giá trị / Trỏ về</th>
                    <th className="p-2.5 text-right">Sao chép</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.type + r.host} className="border-t border-slate-100 font-mono text-xs sm:text-sm">
                      <td className="p-2.5 font-bold">{r.type}</td>
                      <td className="p-2.5">{r.host}</td>
                      <td className="p-2.5 break-all">{r.value}</td>
                      <td className="p-2.5 text-right">
                        <CopyButton value={r.value} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Lưu ý: Nếu dùng Cloudflare, tắt đám mây cam (chọn <b>DNS only</b>) để Vercel cấp SSL. Xoá bản ghi A/CNAME cũ trùng tên, để TTL mặc định (Auto / 3600).
            </p>
          </div>

          {/* Bước 3: Kiểm tra DNS ngay trong app */}
          <div className="space-y-2">
            <div className="text-sm font-bold">Bước 3: Kiểm tra trạng thái DNS & SSL ngay trong ứng dụng</div>
            <button type="button" className="btn-primary min-h-11 w-full" onClick={verify} disabled={busy}>
              {busy ? 'Đang kiểm tra DNS & HTTPS...' : 'Kiểm tra trạng thái DNS & SSL ngay'}
            </button>
            {checkResult && (
              <Alert kind={checkResult.status === 'done' ? 'success' : checkResult.status === 'pending' ? 'info' : 'warn'}>
                {checkResult.detail}
              </Alert>
            )}
          </div>

          {/* Bước 4: Bước quản trị / Vercel nếu chưa tự gắn được */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-xs text-slate-700" data-testid="vercel-admin-note">
            <p className="font-bold text-indigo-950">Bước 4: Kích hoạt trên Vercel (khi DNS đã báo đúng)</p>
            <p className="mt-1">
              Vì tên miền riêng cần được gắn vào dự án <code>vhp-shop</code> trên Vercel để tự động cấp chứng chỉ SSL, nếu trạng thái đang ở <b>“Chờ gắn Vercel & SSL”</b>, hãy nhắn tên miền <b>{store.customDomain}</b> cho quản trị viên qua{' '}
              <a href={zaloLink(ADMIN_ZALO)} target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline">
                Zalo {ADMIN_ZALO}
              </a>{' '}
              hoặc email{' '}
              <a href={`mailto:${CONTACT_EMAIL}?subject=Gan%20ten%20mien%20${encodeURIComponent(store.customDomain)}`} className="font-semibold text-indigo-700 underline">
                {CONTACT_EMAIL}
              </a>
              . Quản trị viên sẽ thêm domain vào Vercel Project → Domains và kiểm tra trạng thái SSL (thường hoàn tất trong vòng 24 giờ).
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
