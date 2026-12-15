export type HostMode =
  | { kind: 'platform' }
  | { kind: 'subdomain'; slug: string; root?: string }
  | { kind: 'custom'; domain: string }

/** Subdomains of any root domain that never belong to a customer store. */
export const RESERVED_SLUGS = new Set([
  'www', 'shop', 'app', 'admin', 'api', 'mail', 'email', 'smtp', 'ftp', 'cdn', 'static', 'assets',
  'game', 'qr', 'chat', 'tele', 'muasam', 'thiepmoi', 'xaynha', 'pnt',
  'blog', 'docs', 'help', 'support', 'status', 'dev', 'test', 'staging',
  'quan-tri', 'quan-ly', 'dang-nhap', 'dang-ky', 'mau', 'vhp', 'vhphuoc', 'login', 'register',
  'ns1', 'ns2', 'webmail', 'billing', 'pay', 'demo', 'store', 'stores',
])

export interface HostConfig {
  rootDomain?: string
  rootDomains?: string[]
  appHosts: string[]
}

function getRoots(cfg: HostConfig): string[] {
  const list = cfg.rootDomains?.length ? cfg.rootDomains : cfg.rootDomain ? [cfg.rootDomain] : []
  return Array.from(new Set(list.map((r) => r.trim().toLowerCase().replace(/\.$/, '')).filter(Boolean))).sort(
    (a, b) => b.length - a.length,
  )
}

export function isManagedRootDomain(domain: string, roots: string[]): boolean {
  const d = domain.trim().toLowerCase().replace(/\.$/, '')
  return roots.some((root) => {
    const r = root.trim().toLowerCase().replace(/\.$/, '')
    return d === r || d.endsWith(`.${r}`)
  })
}

export function resolveHost(hostname: string, cfg: HostConfig): HostMode {
  const h = hostname.toLowerCase().replace(/\.$/, '')
  const roots = getRoots(cfg)
  const appHosts = cfg.appHosts.map((x) => x.toLowerCase().replace(/\.$/, ''))
  if (
    h === 'localhost' ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(h) ||
    h.startsWith('[') ||
    h.endsWith('.vercel.app') ||
    h.endsWith('.pages.dev') ||
    appHosts.includes(h) ||
    roots.some((root) => h === root || h === `www.${root}`)
  ) {
    return { kind: 'platform' }
  }
  for (const root of roots) {
    if (h.endsWith(`.${root}`)) {
      const sub = h.slice(0, -root.length - 1)
      if (!sub || sub.includes('.') || RESERVED_SLUGS.has(sub)) return { kind: 'platform' }
      return { kind: 'subdomain', slug: sub, root }
    }
  }
  if (h.endsWith('.localhost')) {
    const sub = h.slice(0, -10)
    if (!sub || sub.includes('.') || RESERVED_SLUGS.has(sub)) return { kind: 'platform' }
    return { kind: 'subdomain', slug: sub }
  }
  return { kind: 'custom', domain: h.replace(/^www\./, '') }
}
