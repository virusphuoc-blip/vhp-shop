import { APEX_IP, CNAME_TARGET } from './env'
import { isApexDomain } from './slug'
import type { DomainStatus } from './types'

export interface DnsRecord {
  type: 'A' | 'CNAME'
  host: string
  value: string
}

const VALID_VERCEL_CNAMES = new Set(['cname.vercel-dns.com', 'cname.vercel-dns-0.com'])

/** DNS records the store owner must add at their domain registrar. */
export function requiredRecords(domain: string): DnsRecord[] {
  if (isApexDomain(domain)) {
    return [
      { type: 'A', host: '@', value: APEX_IP },
      { type: 'CNAME', host: 'www', value: CNAME_TARGET },
    ]
  }
  const parts = domain.split('.')
  const apexLen = isApexDomain(parts.slice(-3).join('.')) && parts.length > 3 ? 3 : 2
  return [{ type: 'CNAME', host: parts.slice(0, parts.length - apexLen).join('.'), value: CNAME_TARGET }]
}

interface DohAnswer {
  type: number
  data: string
}

async function doh(name: string, type: 'A' | 'CNAME'): Promise<string[]> {
  const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`)
  if (!res.ok) throw new Error('Không kiểm tra được DNS.')
  const json = (await res.json()) as { Answer?: DohAnswer[] }
  return (json.Answer || []).map((a) => a.data.toLowerCase().replace(/\.$/, ''))
}

export interface DomainCheck {
  status: DomainStatus
  dnsOk: boolean
  sslOk: boolean
  detail: string
}

export function isValidCnameTarget(answer: string): boolean {
  const clean = answer.toLowerCase().replace(/\.$/, '')
  return clean === CNAME_TARGET.toLowerCase() || VALID_VERCEL_CNAMES.has(clean) || /^cname\.vercel-dns(?:-\d+)?\.com$/.test(clean)
}

/**
 * none    = chưa trỏ DNS về hệ thống
 * pending = DNS đã đúng nhưng tên miền chưa được gắn trên hosting / chưa có SSL
 * done    = tên miền đã mở được cửa hàng qua HTTPS
 */
export async function checkDomain(domain: string): Promise<DomainCheck> {
  const apex = isApexDomain(domain)
  const answers = apex ? await doh(domain, 'A') : await doh(domain, 'CNAME')
  const pointed = apex
    ? answers.includes(APEX_IP)
    : answers.some(isValidCnameTarget) || (await doh(domain, 'A')).includes(APEX_IP)
  if (!pointed) {
    return {
      status: 'none',
      dnsOk: false,
      sslOk: false,
      detail: answers.length
        ? `Đang trỏ tới ${answers.join(', ')} – chưa đúng bản ghi yêu cầu (${apex ? `A → ${APEX_IP}` : `CNAME → ${CNAME_TARGET}`}).`
        : 'Chưa tìm thấy bản ghi DNS. DNS có thể mất 5 phút đến vài giờ để cập nhật.',
    }
  }
  try {
    const res = await fetch(`https://${domain}/version.json`, { cache: 'no-store' })
    const json = (await res.json()) as { app?: string }
    if (json.app === 'vhp-shop') {
      return { status: 'done', dnsOk: true, sslOk: true, detail: 'DNS chính xác và chứng chỉ SSL (HTTPS) đang hoạt động.' }
    }
  } catch {
    /* not attached yet or SSL provisioning */
  }
  return {
    status: 'pending',
    dnsOk: true,
    sslOk: false,
    detail: 'DNS đã trỏ đúng về Vercel. Đang chờ quản trị viên gắn tên miền vào project VHP Shop và cấp SSL tự động.',
  }
}
