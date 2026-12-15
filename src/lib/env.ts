const e = import.meta.env

export const DEFAULT_ROOT_DOMAINS = ['vhphuoc.io.vn', 'locninhcity.io.vn', 'locninhcity.ap.vn'] as const

const PROTECTED_PLATFORM_HOSTS = [
  'shop.vhphuoc.io.vn',
  'www.locninhcity.io.vn',
  'locninhcity.io.vn',
  'www.locninhcity.ap.vn',
  'locninhcity.ap.vn',
]

function parseList(v: string | undefined): string[] {
  if (!v) return []
  return Array.from(
    new Set(
      v
        .split(',')
        .map((s) => s.trim().toLowerCase().replace(/\.$/, ''))
        .filter(Boolean),
    ),
  )
}

function resolveRootDomains(): string[] {
  const fromMulti = parseList(e.VITE_ROOT_DOMAINS)
  if (fromMulti.length) return fromMulti
  const single = (e.VITE_ROOT_DOMAIN || '').trim().toLowerCase().replace(/\.$/, '')
  if (single) return Array.from(new Set([single, ...DEFAULT_ROOT_DOMAINS]))
  return [...DEFAULT_ROOT_DOMAINS]
}

function resolveAppHosts(primaryRoot: string): string[] {
  const fromEnv = parseList(e.VITE_APP_HOSTS)
  const base = fromEnv.length ? fromEnv : [`shop.${primaryRoot}`, 'shop.vhphuoc.shop', 'muasam.vhphuoc.shop']
  return Array.from(new Set([...base, ...PROTECTED_PLATFORM_HOSTS]))
}

/** Danh sách tên miền gốc hỗ trợ subdomain cửa hàng miễn phí (ưu tiên theo thứ tự). */
export const ROOT_DOMAINS = resolveRootDomains()
/** Tên miền gốc chính (tương thích ngược với VITE_ROOT_DOMAIN cũ). */
export const ROOT_DOMAIN = ROOT_DOMAINS[0]
export const APP_HOSTS = resolveAppHosts(ROOT_DOMAIN)
export const CNAME_TARGET = e.VITE_CNAME_TARGET || 'cname.vercel-dns-0.com'
export const APEX_IP = e.VITE_APEX_IP || '76.76.21.21'
export const PLATFORM_ADMIN_EMAIL = 'virusphuoc@gmail.com'
export const PLATFORM_ADMIN_ZALO = '0988474228'
export const USE_EMULATOR = e.VITE_FIREBASE_EMULATOR === '1'

/** Domain where the platform app (đăng ký, quản lý) is reachable for links. */
export const PRIMARY_APP_HOST = APP_HOSTS[0]
