export interface Voucher {
  msisdn?: string
  subscriberNo?: string
  voucherTypeCode?: string
  voucherPrice?: string
  voucherDescription?: string
  effectiveDate?: string
  expirationDate?: string
  voucherBalance?: string
  [key: string]: unknown
}

export interface ParseResult {
  json: unknown | null
  vouchers: Voucher[]
  error: string | null
}

const PREFIX_RE = /^\s*__?CONTENT__?\s*:\s*/i
const SUFFIX_RE = /\s*(?:Hide|Show)\s*$/i

function stripWrapper(input: string): string {
  return input.replace(PREFIX_RE, '').replace(SUFFIX_RE, '').trim()
}

function unescapeJson(text: string): string {
  return text.replace(/\\"/g, '"').replace(/\\\\/g, '\\')
}

function findVoucherInfo(node: unknown): Voucher[] | null {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findVoucherInfo(item)
      if (found) return found
    }
    return null
  }
  if (node && typeof node === 'object') {
    const record = node as Record<string, unknown>
    for (const [key, value] of Object.entries(record)) {
      if (key === 'voucherInfo' && Array.isArray(value)) return value as Voucher[]
      const found = findVoucherInfo(value)
      if (found) return found
    }
  }
  return null
}

export function parseLog(input: string): ParseResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { json: null, vouchers: [], error: null }
  }

  const payload = stripWrapper(trimmed)
  const candidates = payload.startsWith('{') ? [payload] : [`{${payload}}`, payload]

  let lastError = 'Invalid JSON'
  for (const candidate of candidates) {
    for (const text of [candidate, unescapeJson(candidate)]) {
      try {
        const json = JSON.parse(text)
        const vouchers = findVoucherInfo(json) ?? []
        return { json, vouchers, error: null }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
      }
    }
  }

  return { json: null, vouchers: [], error: lastError }
}
