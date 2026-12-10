import type { TimelineItem } from './parseLogDump'

export type GroupMode = 'off' | 'request' | 'msisdn'

export interface TimelineGroup {
  key: string
  items: TimelineItem[]
}

export interface SummaryRow {
  requestId?: string
  msisdn?: string
  voucherTypeCode?: string
  voucherPrice?: string
  aoName?: string
  responseCode?: string
  responseMessage?: string
  status?: string
  durationMs?: number
}

export interface ErrorStats {
  warn: number
  error: number
  failedBlocks: number
  firstId?: string
}

const REQUEST_ID_RE = /requestId["']?\s*[:=]\s*["']?([A-Za-z0-9\-_.]{6,})/
const MSISDN_RE = /\b(628\d{8,12})\b/

export function extractRequestId(text: string): string | undefined {
  return REQUEST_ID_RE.exec(text)?.[1]
}

export function extractMsisdn(text: string): string | undefined {
  return MSISDN_RE.exec(text)?.[1]
}

export function itemText(item: TimelineItem): string {
  if (item.kind === 'entry') {
    return item.payload !== undefined ? `${item.message} ${JSON.stringify(item.payload)}` : item.message
  }
  if (item.kind === 'trace') return [item.title, ...item.lines].join('\n')
  return JSON.stringify(item.json) ?? ''
}

export function isProblem(item: TimelineItem): boolean {
  if (item.kind === 'trace') return true
  if (item.kind === 'entry') return item.level === 'ERROR' || item.level === 'WARN'
  return Boolean(item.error)
}

function walkJson(node: unknown, visit: (record: Record<string, unknown>) => void): void {
  if (Array.isArray(node)) {
    node.forEach((item) => walkJson(item, visit))
    return
  }
  if (!node || typeof node !== 'object') return
  const record = node as Record<string, unknown>
  visit(record)
  Object.values(record).forEach((value) => walkJson(value, visit))
}

function itemTime(item: TimelineItem): number | undefined {
  if (!item.time) return undefined
  const value = Date.parse(item.time)
  return Number.isNaN(value) ? undefined : value
}

export function groupTimeline(timeline: TimelineItem[], mode: GroupMode): TimelineGroup[] {
  if (mode === 'off') return [{ key: '', items: timeline }]
  const map = new Map<string, TimelineItem[]>()
  for (const item of timeline) {
    const text = itemText(item)
    const key = (mode === 'request' ? extractRequestId(text) : undefined) ?? extractMsisdn(text) ?? ''
    const list = map.get(key)
    if (list) list.push(item)
    else map.set(key, [item])
  }
  const groups: TimelineGroup[] = []
  for (const [key, items] of map) {
    if (key) groups.push({ key, items })
  }
  const rest = map.get('')
  if (rest) groups.push({ key: '', items: rest })
  return groups
}

export function buildSummary(timeline: TimelineItem[]): SummaryRow[] {
  const rows: SummaryRow[] = []
  const seen = new Set<string>()
  const responses: (Pick<SummaryRow, 'msisdn' | 'responseCode' | 'responseMessage' | 'status'> & {
    time?: number
  })[] = []
  const spans = new Map<string, { first: number; last: number }>()

  const track = (key: string | undefined, time: number | undefined): void => {
    if (!key || time === undefined) return
    const span = spans.get(key)
    if (!span) spans.set(key, { first: time, last: time })
    else {
      span.first = Math.min(span.first, time)
      span.last = Math.max(span.last, time)
    }
  }

  for (const item of timeline) {
    const text = itemText(item)
    const requestId = extractRequestId(text)
    const msisdn = extractMsisdn(text)
    const time = itemTime(item)
    track(requestId, time)
    track(msisdn, time)

    const json = item.kind === 'block' ? item.json : item.kind === 'entry' ? item.payload : undefined
    if (!json) continue

    let voucher: Record<string, unknown> | undefined
    walkJson(json, (record) => {
      const list = record.insertVoucherList
      if (list && !voucher) {
        const first = Array.isArray(list) ? list[0] : list
        if (first && typeof first === 'object') voucher = first as Record<string, unknown>
      }
      const headerRs = record.headerRs
      if (headerRs && typeof headerRs === 'object') {
        const rs = headerRs as Record<string, unknown>
        const transaction = record.injectVoucherTransaction
        responses.push({
          msisdn,
          time,
          responseCode: rs.responseCode === undefined ? undefined : String(rs.responseCode),
          responseMessage: rs.responseMessage === undefined ? undefined : String(rs.responseMessage),
          status:
            transaction && typeof transaction === 'object'
              ? ((transaction as Record<string, unknown>).status as string | undefined)
              : undefined,
        })
      }
    })

    if (!voucher && !requestId) continue
    const row: SummaryRow = {
      requestId,
      msisdn: voucher?.roMsisdn != null ? String(voucher.roMsisdn) : msisdn,
      voucherTypeCode: voucher?.voucherTypeCode != null ? String(voucher.voucherTypeCode) : undefined,
      voucherPrice: voucher?.voucherPrice != null ? String(voucher.voucherPrice) : undefined,
      aoName: voucher?.aoName != null ? String(voucher.aoName) : undefined,
    }
    const dedupe = row.requestId ?? `${row.msisdn}-${row.voucherTypeCode}`
    if (seen.has(dedupe)) continue
    seen.add(dedupe)
    rows.push(row)
  }

  const spanOf = (row: SummaryRow): { first: number; last: number } | undefined => {
    const byRequest = row.requestId ? spans.get(row.requestId) : undefined
    const byMsisdn = row.msisdn ? spans.get(row.msisdn) : undefined
    if (!byRequest) return byMsisdn
    if (!byMsisdn) return byRequest
    return { first: Math.min(byRequest.first, byMsisdn.first), last: Math.max(byRequest.last, byMsisdn.last) }
  }

  for (const response of responses) {
    let target = rows.findIndex(
      (row) =>
        row.responseCode === undefined &&
        row.status === undefined &&
        response.msisdn &&
        row.msisdn === response.msisdn,
    )
    if (target === -1 && response.time !== undefined) {
      let bestFirst = -Infinity
      rows.forEach((row, index) => {
        if (row.responseCode !== undefined || row.status !== undefined) return
        const span = spanOf(row)
        if (!span || response.time === undefined) return
        if (span.first <= response.time && response.time <= span.last && span.first > bestFirst) {
          target = index
          bestFirst = span.first
        }
      })
    }
    if (target === -1) continue
    const row = rows[target]
    row.responseCode = response.responseCode
    row.responseMessage = response.responseMessage
    row.status = response.status
  }

  for (const row of rows) {
    const span = spanOf(row)
    if (span) row.durationMs = span.last - span.first
  }

  return rows
}

export function errorStats(timeline: TimelineItem[]): ErrorStats {
  const stats: ErrorStats = { warn: 0, error: 0, failedBlocks: 0 }
  for (const item of timeline) {
    if (item.kind === 'entry' || item.kind === 'trace') {
      const id = `timeline-item-${item.kind === 'entry' ? item.no : item.fromNo}`
      if (item.level === 'ERROR') {
        stats.error++
        stats.firstId ??= id
      } else if (item.level === 'WARN') {
        stats.warn++
      }
    } else if (item.error) {
      stats.failedBlocks++
      stats.firstId ??= `timeline-block-${item.fromNo}`
    }
  }
  if (stats.firstId === undefined) {
    for (const item of timeline) {
      if ((item.kind === 'entry' || item.kind === 'trace') && item.level === 'WARN') {
        stats.firstId = `timeline-item-${item.kind === 'entry' ? item.no : item.fromNo}`
        break
      }
    }
  }
  return stats
}
