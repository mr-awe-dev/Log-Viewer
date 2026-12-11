import type { TimelineItem } from './parseLogDump'

export type GroupMode = 'off' | 'request' | 'msisdn'

export type Category = 'soa' | 'http' | 'sql' | 'kpi' | 'callback' | 'publish'

export interface HttpCall {
  no: number
  time: string | null
  method?: string
  endpoint?: string
  status?: string
  durationMs?: number
  isError?: boolean
}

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
  source?: string
}

export interface ErrorStats {
  warn: number
  error: number
  failedBlocks: number
  firstId?: string
}

export interface ErrorGroup {
  message: string
  level: string
  count: number
  firstNo: number
  firstId: string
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

export function deltaMap(items: TimelineItem[]): Map<TimelineItem, number> {
  const map = new Map<TimelineItem, number>()
  let previous: number | undefined
  for (const item of items) {
    const time = itemTime(item)
    if (time === undefined) continue
    if (previous !== undefined) map.set(item, time - previous)
    previous = time
  }
  return map
}

export function slowItems(
  items: TimelineItem[],
  deltas: Map<TimelineItem, number>,
  thresholdMs: number,
): TimelineItem[] {
  const keep = new Set<TimelineItem>()
  items.forEach((item, index) => {
    const delta = deltas.get(item)
    if (delta === undefined || delta < thresholdMs) return
    keep.add(item)
    if (index > 0) keep.add(items[index - 1])
  })
  return items.filter((item) => keep.has(item))
}

export function buildErrorGroups(timeline: TimelineItem[]): ErrorGroup[] {
  const map = new Map<string, ErrorGroup>()
  for (const item of timeline) {
    let message: string
    let level: string
    let no: number
    let id: string
    if (item.kind === 'entry') {
      if (item.level !== 'ERROR' && item.level !== 'WARN') continue
      message = item.message.split('\n')[0].trim() || '(empty)'
      level = item.level
      no = item.no
      id = `timeline-item-${item.no}`
    } else if (item.kind === 'trace') {
      message = item.title || '(empty)'
      level = item.level ?? 'ERROR'
      no = item.fromNo
      id = `timeline-item-${item.fromNo}`
    } else {
      continue
    }
    const existing = map.get(message)
    if (existing) existing.count++
    else map.set(message, { message, level, count: 1, firstNo: no, firstId: id })
  }
  return [...map.values()].sort((a, b) => b.count - a.count)
}

function hasRequestResponse(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false
  const candidates = Array.isArray(payload) ? payload : [payload]
  return candidates.some(
    (item) => item !== null && typeof item === 'object' && 'request' in item && 'response' in item,
  )
}

export function categoryOf(item: TimelineItem): Category | undefined {
  if (item.kind === 'block') {
    return /"headerR[qs]"/.test(itemText(item)) ? 'soa' : undefined
  }
  if (item.kind === 'trace') return undefined
  const message = item.message
  const logger = item.logger ?? ''
  if (message.includes('http-client-log') || logger.includes('GenericRestClient') || hasRequestResponse(item.payload)) {
    return 'http'
  }
  if (
    /^SOA-RE[QS]/.test(message) ||
    message.includes('payloadRequest:') ||
    message.includes('payloadResponse:') ||
    logger.includes('CommonSoaRestServiceImpl')
  ) {
    return 'soa'
  }
  if (/^SQL\b/.test(message) || /\b(INSERT INTO|UPDATE\s+TBL_|SELECT\s)/.test(message)) return 'sql'
  if (logger.includes('Callback') || /[Cc]allback/.test(message)) return 'callback'
  if (logger.includes('TopicPublisher') || logger.includes('SolacePublisher') || /PUBLISH|topic-publisher/.test(message)) {
    return 'publish'
  }
  if (logger.includes('KPI') || /KPI/.test(message)) return 'kpi'
  return undefined
}

function parseMaybeJson(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return undefined
  }
}

export function buildHttpCalls(timeline: TimelineItem[]): HttpCall[] {
  const calls: HttpCall[] = []
  for (const item of timeline) {
    if (item.kind !== 'entry' || item.payload === undefined) continue
    const candidates = Array.isArray(item.payload) ? item.payload : [item.payload]
    for (const candidate of candidates) {
      if (!candidate || typeof candidate !== 'object') continue
      const record = candidate as Record<string, unknown>
      if (!('request' in record) || (!('response' in record) && !('durationMillis' in record))) continue
      const call: HttpCall = { no: item.no, time: item.time }
      if (typeof record.durationMillis === 'number') call.durationMs = record.durationMillis
      if (record.isError === true) call.isError = true

      const request = parseMaybeJson(record.request)
      if (request && typeof request === 'object') {
        const rq = request as Record<string, unknown>
        if (typeof rq.endpoint === 'string') call.endpoint = rq.endpoint
        if (typeof rq.httpMethod === 'string') call.method = rq.httpMethod
      }

      const response = parseMaybeJson(record.response)
      if (response && typeof response === 'object') {
        const rs = response as Record<string, unknown>
        const body = rs.body
        const code =
          body && typeof body === 'object' ? (body as Record<string, unknown>).code : undefined
        const parts = [typeof rs.status === 'string' ? rs.status : undefined, code != null ? String(code) : undefined]
        const status = parts.filter(Boolean).join(' ')
        if (status) call.status = status
      }

      calls.push(call)
    }
  }
  return calls
}

const SOURCE_BY_KEY: Record<string, string> = {
  insertVoucherList: 'Inject',
  voucherInfo: 'List',
  sellVoucherIrRq: 'IR',
}

function walkSource(
  node: unknown,
  source: string,
  visit: (record: Record<string, unknown>, source: string) => void,
): void {
  if (Array.isArray(node)) {
    node.forEach((item) => walkSource(item, source, visit))
    return
  }
  if (!node || typeof node !== 'object') return
  const record = node as Record<string, unknown>
  visit(record, source)
  const isHttpEnvelope = 'request' in record && 'response' in record
  for (const [key, value] of Object.entries(record)) {
    if (isHttpEnvelope && (key === 'request' || key === 'response')) continue
    walkSource(value, SOURCE_BY_KEY[key] ?? source, visit)
  }
}

function asString(value: unknown): string | undefined {
  return value === undefined || value === null || value === '' ? undefined : String(value)
}

function rowFromRecord(record: Record<string, unknown>, source: string): SummaryRow | undefined {
  let voucherTypeCode = asString(record.voucherTypeCode)
  let msisdn = asString(record.msisdn ?? record.roMsisdn ?? record.targetMsisdn ?? record.targetPrimaryResourceValue)
  let voucherPrice = asString(record.voucherPrice ?? record.grosirPrice)
  let requestId = asString(record.requestId ?? record.masterTrxId ?? record.referenceId ?? record.bcReferenceId)
  const aoName = asString(record.aoName ?? record.voucherDescription ?? record.grosirTypeDescription)
  let rowSource = source

  const params = record.param
  if (Array.isArray(params)) {
    const map: Record<string, string> = {}
    for (const entry of params) {
      if (!entry || typeof entry !== 'object') continue
      const pair = entry as Record<string, unknown>
      if (typeof pair.paramname !== 'string') continue
      map[pair.paramname] = pair.paramvalue === undefined || pair.paramvalue === null ? '' : String(pair.paramvalue)
    }
    if (map['Request.voucherTypeCode']) {
      voucherTypeCode ??= map['Request.voucherTypeCode']
      msisdn ??= map['Request.MSISDN'] ?? map['Request.ROMSISDN']
      voucherPrice ??= map['Request.voucherPrice']
      requestId ??= map['Request.requestId']
      if (!rowSource) rowSource = 'Callback'
    }
  }

  if (!voucherTypeCode && !(msisdn && requestId)) return undefined
  return {
    requestId,
    msisdn,
    voucherTypeCode,
    voucherPrice,
    aoName,
    source: rowSource || 'JSON',
  }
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

    walkSource(json, '', (record, source) => {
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

      const row = rowFromRecord(record, source)
      if (!row) return
      row.requestId ??= requestId
      row.msisdn ??= msisdn
      const dedupe = `${row.requestId ?? ''}|${row.msisdn ?? ''}|${row.voucherTypeCode ?? ''}`
      if (dedupe === '||' || seen.has(dedupe)) return
      seen.add(dedupe)
      rows.push(row)
    })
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
