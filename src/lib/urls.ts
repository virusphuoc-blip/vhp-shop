import { ROOT_DOMAIN, ROOT_DOMAINS } from './env'

export function subdomainUrl(slug: string, root: string = ROOT_DOMAIN): string {
  return `https://${slug}.${root}`
}

export function subdomainLabel(slug: string, root: string = ROOT_DOMAIN): string {
  return `${slug}.${root}`
}

export function allSubdomainUrls(slug: string, roots: readonly string[] = ROOT_DOMAINS): { root: string; url: string; label: string }[] {
  return roots.map((root) => ({
    root,
    url: subdomainUrl(slug, root),
    label: subdomainLabel(slug, root),
  }))
}

/** Đuôi subdomain ưu tiên của cửa hàng (mặc định giữ đuôi đầu tiên để không phá link cũ). */
export function preferredStoreRoot(
  store?: { theme?: { subdomainRoot?: string } } | null,
  roots: readonly string[] = ROOT_DOMAINS,
): string {
  const chosen = store?.theme?.subdomainRoot?.trim().toLowerCase()
  if (chosen && roots.includes(chosen)) return chosen
  return roots[0] || ROOT_DOMAIN
}

/** Một địa chỉ canonical duy nhất cho cửa hàng để tránh trùng lặp SEO giữa 3 đuôi subdomain. */
export function canonicalStoreUrl(
  store: { slug: string; customDomain?: string; domainStatus?: string; theme?: { subdomainRoot?: string } },
  path = '',
  roots: readonly string[] = ROOT_DOMAINS,
): string {
  const cleanPath = path ? (path.startsWith('/') ? path : `/${path}`) : ''
  if (store.customDomain && store.domainStatus === 'done') {
    return `https://${store.customDomain}${cleanPath}`
  }
  return `${subdomainUrl(store.slug, preferredStoreRoot(store, roots))}${cleanPath}`
}

/** Path-based storefront URL on the platform host; works without wildcard DNS. */
export function pathStoreUrl(slug: string): string {
  return `${window.location.origin}/s/${slug}`
}

export function pathStoreLabel(slug: string): string {
  return pathStoreUrl(slug).replace(/^https?:\/\//, '')
}
