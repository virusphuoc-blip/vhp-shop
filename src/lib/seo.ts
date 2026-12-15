import { PRIMARY_APP_HOST } from './env'

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function setCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = href
}

export interface SeoInput {
  title: string
  description: string
  image?: string
  canonical?: string
}

export function applySeo({ title, description, image, canonical }: SeoInput) {
  document.title = title
  const canonicalUrl = canonical || `https://${PRIMARY_APP_HOST}${window.location.pathname}`
  setCanonical(canonicalUrl)
  setMetaTag('name', 'description', description)
  setMetaTag('property', 'og:title', title)
  setMetaTag('property', 'og:description', description)
  setMetaTag('property', 'og:url', canonicalUrl)
  setMetaTag('name', 'twitter:title', title)
  setMetaTag('name', 'twitter:description', description)
  if (image && /^https?:/.test(image)) {
    setMetaTag('property', 'og:image', image)
    setMetaTag('name', 'twitter:image', image)
  }
}
