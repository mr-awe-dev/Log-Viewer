import type { Voucher } from './types'

export interface TimelineEntry {
  kind: 'entry'
  no: number
  time: string | null
  type: 'spring' | 'url' | 'plain'
  level?: string
  logger?: string
  thread?: string
  message: string
  payload?: unknown
  payloadStart?: number
}

export interface TimelineBlock {
  kind: 'block'
  fromNo: number
  toNo: number
  time: string | null
  thread?: string
  json: unknown
  error?: string
  duplicateOf?: number
}

export interface TimelineTrace {
  kind: 'trace'
  fromNo: number
  toNo: number
  time: string | null
  thread?: string
  level?: string
  logger?: string
  title: string
  lines: string[]
}

export type TimelineItem = TimelineEntry | TimelineBlock | TimelineTrace

export interface LogDumpJson {
  format: 'log-dump'
  summary: { entries: number; blocks: number }
  timeline: TimelineItem[]
}

export interface LogDumpResult {
  format: 'log-dump'
  json: LogDumpJson
  timeline: TimelineItem[]
  vouchers: Voucher[]
}

interface RawEntry {
  no: number
  receivedAt: string
  content: string
}

interface ParsedEntry {
  raw: RawEntry
  time: string | null
  spring: RegExpExecArray | null
  isJson: boolean
}

const NUMBER_RE = /^[+-]?\d+$/
const RECEIVED_RE = /^(?:\d{2}-\d{2} )?\d{2}:\d{2}:\d{2}\.\d{3}$/
const PREFIX_RE = /^\s*__CONTENT__:\s?/
const ANSI_RE = new RegExp(String.fromCharCode(27) + '\\[[0-9;]*m|\\[[0-9;]*m', 'g')
const SUFFIX_RE = /\s*(?:Hide|Show)\s*$/i
const TS_RE = /^(\d{4}-\d{2}-\d{2}T\S+)/
const SPRING_RE =
  /^(\d{4}-\d{2}-\d{2}T\S+)\s+([A-Z]+)\s+\d+\s+---\s+\[([^\]]*)\]\s+\[([^\]]*)\]\s+(?:\[[^\]]*\]\s+)*(\S+)\s*:\s?([\s\S]*)$/
const JSON_START_CHARS = new Set(['{', '}', '[', ']', '"'])

function cleanLine(line: string): string {
  return line.replace(PREFIX_RE, '').replace(ANSI_RE, '').replace(SUFFIX_RE, '')
}

function splitEntries(input: string): RawEntry[] {
  const lines = input.split(/\r?\n/)
  const entries: RawEntry[] = []
  let current: RawEntry | null = null
  for (let i = 0; i < lines.length; i++) {
    const a = lines[i].trim()
    const b = lines[i + 1]?.trim()
    const c = lines[i + 2]?.trim()
    if (NUMBER_RE.test(a) && b && RECEIVED_RE.test(b) && c?.startsWith('__CONTENT__')) {
      current = { no: Number(a), receivedAt: b, content: cleanLine(c) }
      entries.push(current)
      i += 2
      continue
    }
    if (RECEIVED_RE.test(a) && b?.startsWith('__CONTENT__')) {
      current = { no: entries.length + 1, receivedAt: a, content: cleanLine(b) }
      entries.push(current)
      i += 1
      continue
    }
    if (current && lines[i].trim()) current.content += '\n' + cleanLine(lines[i])
  }
  return entries
}

export function isLogDump(input: string): boolean {
  return splitEntries(input).length >= 1
}

function assignTimes(times: (string | null)[]): (string | null)[] {
  const out = [...times]
  let last: string | null = null
  for (let i = 0; i < out.length; i++) {
    if (out[i]) last = out[i]
    else out[i] = last
  }
  let next: string | null = null
  for (let i = out.length - 1; i >= 0; i--) {
    if (times[i]) next = times[i]
    if (out[i] == null) out[i] = next
  }
  return out
}

function sortKey(time: string | null): number {
  if (!time) return Number.MAX_SAFE_INTEGER
  const value = Date.parse(time)
  return Number.isNaN(value) ? Number.MAX_SAFE_INTEGER : value
}

function tryParse(text: string): { value: unknown; error?: string } {
  const candidates = [text]
  if (!text.trim().startsWith('{')) candidates.push(`{${text}}`)
  const unescaped = text.replace(/\\"/g, '"').replace(/\\\\/g, '\\')
  candidates.push(unescaped)
  if (!unescaped.trim().startsWith('{')) candidates.push(`{${unescaped}}`)

  let error = 'Invalid JSON'
  for (const candidate of candidates) {
    try {
      return { value: JSON.parse(candidate) }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err)
    }
  }
  return { value: null, error }
}

interface Variant {
  text: string
  map: number[]
}

function variants(message: string): Variant[] {
  const raw: Variant = { text: message, map: message.split('').map((_, index) => index) }
  const chars: string[] = []
  const map: number[] = []
  for (let i = 0; i < message.length; i++) {
    if (message[i] === '\\' && message[i + 1] === '"') {
      chars.push('"')
      map.push(i)
      i++
    } else if (message[i] === '\\' && message[i + 1] === '\\') {
      chars.push('\\')
      map.push(i)
      i++
    } else {
      chars.push(message[i])
      map.push(i)
    }
  }
  const unescaped: Variant = { text: chars.join(''), map }
  return unescaped.text === message ? [raw] : [raw, unescaped]
}

function scanBalanced(text: string, start: number): string | null {
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') inString = true
    else if (ch === '[' || ch === '{') depth++
    else if (ch === ']' || ch === '}') {
      depth--
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return null
}

function isPayload(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length > 0 && value.every((item) => item !== null && typeof item === 'object')
  }
  return value !== null && typeof value === 'object' && Object.keys(value).length > 0
}

function deepParseJsonStrings(value: unknown, depth = 0): unknown {
  if (depth > 6) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value
    try {
      return deepParseJsonStrings(JSON.parse(trimmed), depth + 1)
    } catch {
      return value
    }
  }
  if (Array.isArray(value)) return value.map((item) => deepParseJsonStrings(item, depth + 1))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        deepParseJsonStrings(item, depth + 1),
      ]),
    )
  }
  return value
}

function extractPayload(message: string): { value: unknown; start: number } | undefined {
  for (const variant of variants(message)) {
    const text = variant.text
    for (let start = 0; start < text.length; start++) {
      const ch = text[start]
      if (ch !== '[' && ch !== '{') continue
      const slice = scanBalanced(text, start)
      if (!slice) continue
      try {
        const value: unknown = JSON.parse(slice)
        if (isPayload(value)) return { value: deepParseJsonStrings(value), start: variant.map[start] }
      } catch {
        // not JSON at this position, keep scanning
      }
    }
  }
  return undefined
}

function toVoucher(record: Record<string, unknown>): Voucher {  const msisdn = record.msisdn ?? record.roMsisdn
  return { ...record, msisdn: msisdn === undefined || msisdn === null ? undefined : String(msisdn) }
}

function collectVouchers(blocks: unknown[]): Voucher[] {
  const seen = new Set<string>()
  const out: Voucher[] = []

  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(visit)
      return
    }
    if (!node || typeof node !== 'object') return
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (key === 'insertVoucherList' || key === 'voucherInfo') {
        const items = Array.isArray(value) ? value : [value]
        for (const item of items) {
          if (!item || typeof item !== 'object') continue
          const record = item as Record<string, unknown>
          const dedupeKey = JSON.stringify(record)
          if (seen.has(dedupeKey)) continue
          seen.add(dedupeKey)
          out.push(toVoucher(record))
        }
      }
      visit(value)
    }
  }

  blocks.forEach(visit)
  return out
}

const EXCEPTION_RE = /^[\w.$]+(?:Exception|Error)(?::|$)/
const CONTINUATION_RE = /^(?:at\s|Caused by:|Suppressed:|\.\.\. \d+ more)/

function sameThread(a?: string, b?: string): boolean {
  return !a || !b || a === b
}

function foldStackTraces(timeline: TimelineItem[]): TimelineItem[] {
  const out: TimelineItem[] = []
  for (const item of timeline) {
    if (item.kind === 'entry' && CONTINUATION_RE.test(item.message.trim())) {
      const last = out[out.length - 1]
      if (last && last.kind === 'trace' && sameThread(last.thread, item.thread)) {
        last.lines.push(item.message.trim())
        last.toNo = item.no
        continue
      }
      if (
        last &&
        last.kind === 'entry' &&
        sameThread(last.thread, item.thread) &&
        (last.level === 'ERROR' || last.level === 'WARN' || EXCEPTION_RE.test(last.message.trim()))
      ) {
        out[out.length - 1] = {
          kind: 'trace',
          fromNo: last.no,
          toNo: item.no,
          time: last.time,
          ...(last.thread ? { thread: last.thread } : {}),
          ...(last.level ? { level: last.level } : {}),
          ...(last.logger ? { logger: last.logger } : {}),
          title: last.message.trim(),
          lines: [item.message.trim()],
        }
        continue
      }
    }
    out.push(item)
  }
  return out
}

function markDuplicates(timeline: TimelineItem[]): TimelineItem[] {
  const seen = new Map<string, number>()
  return timeline.map((item) => {
    if (item.kind !== 'block' || item.error || item.json == null) return item
    const key = JSON.stringify(item.json)
    const first = seen.get(key)
    if (first === undefined) {
      seen.set(key, item.fromNo)
      return item
    }
    return { ...item, duplicateOf: first }
  })
}

interface BlockDraft {
  from: number
  to: number
  order: number
  time: string | null
  thread?: string
  json: unknown
  error?: string
}

export function parseLogDump(input: string): LogDumpResult {
  const raws = splitEntries(input)
  const times = assignTimes(
    raws.map((raw) => TS_RE.exec(raw.content.trim())?.[1] ?? null),
  )

  const info: ParsedEntry[] = raws.map((raw, index) => {
    const trimmed = raw.content.trim()
    const spring = SPRING_RE.exec(trimmed)
    return {
      raw,
      time: times[index],
      spring,
      isJson: !spring && JSON_START_CHARS.has(trimmed.charAt(0)),
    }
  })

  const blocks: BlockDraft[] = []
  let i = 0
  let lastThread: string | undefined
  while (i < info.length) {
    if (!info[i].isJson) {
      const spring = info[i].spring
      if (spring) lastThread = spring[4]
      i++
      continue
    }
    let prefix = ''
    let fromNo = info[i].raw.no
    let blockTime = info[i].time
    const previous = info[i - 1]
    if (previous && !previous.isJson) {
      const content = previous.raw.content
      const brace = content.indexOf('{')
      if (brace !== -1 && content.trimEnd().endsWith('{')) {
        prefix = content.slice(brace)
        fromNo = previous.raw.no
        blockTime = previous.time ?? blockTime
      }
    }
    let j = i
    while (j + 1 < info.length && info[j + 1].isJson) j++
    const text =
      prefix + info.slice(i, j + 1).map((entry) => entry.raw.content).join('\n')
    const parsed = tryParse(text)
    blocks.push({
      from: fromNo,
      to: info[j].raw.no,
      order: i,
      time: blockTime,
      ...(lastThread ? { thread: lastThread } : {}),
      json: parsed.value,
      ...(parsed.error ? { error: parsed.error } : {}),
    })
    i = j + 1
  }

  const units: { key: number; order: number; item: TimelineItem }[] = []

  for (const block of blocks) {
    units.push({
      key: sortKey(block.time),
      order: block.order,
      item: {
        kind: 'block',
        fromNo: block.from,
        toNo: block.to,
        time: block.time,
        ...(block.thread ? { thread: block.thread } : {}),
        json: block.json,
        ...(block.error ? { error: block.error } : {}),
      },
    })
  }

  info.forEach((entry, index) => {
    if (entry.isJson) return
    const content = entry.raw.content.trim()
    const spring = entry.spring
    const message = spring ? spring[6] : content
    const payload = extractPayload(message)
    const item: TimelineEntry = {
      kind: 'entry',
      no: entry.raw.no,
      time: entry.time,
      type: spring ? 'spring' : /^https?:\/\//.test(content) ? 'url' : 'plain',
      message,
      ...(payload ? { payload: payload.value, payloadStart: payload.start } : {}),
      ...(spring ? { level: spring[2], thread: spring[4], logger: spring[5] } : {}),
    }
    units.push({ key: sortKey(entry.time), order: index, item })
  })

  units.sort((a, b) => a.key - b.key || a.order - b.order)
  const timeline = markDuplicates(foldStackTraces(units.map((unit) => unit.item)))

  return {
    format: 'log-dump',
    json: {
      format: 'log-dump',
      summary: { entries: raws.length, blocks: blocks.length },
      timeline,
    },
    timeline,
    vouchers: collectVouchers(blocks.map((block) => block.json)),
  }
}
