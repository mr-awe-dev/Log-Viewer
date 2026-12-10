import { describe, expect, it } from 'vitest'
import { SAMPLE_DUMP } from '../sample'
import { isLogDump, parseLogDump } from './parseLogDump'

describe('parseLogDump', () => {
  it('detects the numbered dump format', () => {
    expect(isLogDump(SAMPLE_DUMP)).toBe(true)
    expect(isLogDump('just one line')).toBe(false)
  })

  it('merges consecutive JSON fragment lines into one block', () => {
    const result = parseLogDump(SAMPLE_DUMP)
    const blocks = result.timeline.filter((item) => item.kind === 'block')
    expect(blocks).toHaveLength(3)
    const first = blocks.find((item) => item.kind === 'block' && item.fromNo === 3)
    if (!first || first.kind !== 'block') throw new Error('expected block')
    expect(first.toNo).toBe(22)
    const json = first.json as Record<string, { injectVoucherTransaction: { insertVoucherList: { roMsisdn: string } } }>
    expect(json.injectVoucherTransactionsRq.injectVoucherTransaction.insertVoucherList.roMsisdn).toBe('6287787072714')
  })

  it('parses Spring lines into level, thread, logger and message', () => {
    const result = parseLogDump(SAMPLE_DUMP)
    const spring = result.timeline.find((item) => item.kind === 'entry' && item.no === 1)
    if (!spring || spring.kind !== 'entry') throw new Error('expected entry')
    expect(spring.level).toBe('INFO')
    expect(spring.thread).toBe('nio-8080-exec-9')
    expect(spring.logger).toBe('c.x.g.b.s.impl.TembakPaketServiceImpl')
    expect(spring.message).toContain('Call injectPaketDompul')
    expect(spring.time).toBe('2026-12-10T12:18:55.702+07:00')
  })

  it('orders the timeline by timestamp across interleaved threads', () => {
    const result = parseLogDump(SAMPLE_DUMP)
    const times = result.timeline
      .map((item) => item.time)
      .filter((time): time is string => Boolean(time))
    const sorted = [...times].sort((a, b) => Date.parse(a) - Date.parse(b))
    expect(times).toEqual(sorted)
    const first = result.timeline[0]
    expect(first.kind === 'entry' ? first.no : first.fromNo).toBe(26)
  })

  it('extracts vouchers from insertVoucherList without duplicates', () => {
    const result = parseLogDump(SAMPLE_DUMP)
    expect(result.vouchers).toHaveLength(2)
    expect(result.vouchers.map((voucher) => voucher.msisdn)).toEqual(['6287787072714', '6287879121947'])
    expect(result.vouchers[0].voucherTypeCode).toBe('AX-WG77843984B6PR-V')
  })

  it('exposes a structured summary', () => {
    const result = parseLogDump(SAMPLE_DUMP)
    expect(result.json.summary.entries).toBe(48)
    expect(result.json.summary.blocks).toBe(3)
  })

  it('keeps unparsable blocks with an error instead of dropping them', () => {
    const input = ['1', '12-10 12:18:56.012', '__CONTENT__:2026-12-10T12:18:55.702+07:00  INFO 1 --- [a] [b] c.d.E : start{', '2', '12-10 12:18:56.012', '__CONTENT__:   "a" : 1,'].join('\n')
    const result = parseLogDump(input)
    const block = result.timeline.find((item) => item.kind === 'block')
    if (!block || block.kind !== 'block') throw new Error('expected block')
    expect(block.error).toBeDefined()
  })
})
