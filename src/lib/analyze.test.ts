import { describe, expect, it } from 'vitest'
import { SAMPLE_DUMP } from '../sample'
import {
  buildErrorGroups,
  buildHttpCalls,
  buildSummary,
  categoryOf,
  deltaMap,
  errorStats,
  extractMsisdn,
  extractRequestId,
  groupTimeline,
  isProblem,
  slowItems,
} from './analyze'
import type { TimelineItem } from './parseLogDump'
import { parseLogDump } from './parseLogDump'

describe('analyze', () => {
  const { timeline } = parseLogDump(SAMPLE_DUMP)

  it('extracts request ids and msisdns from text', () => {
    expect(extractRequestId('requestId : ISI735761261210121855704')).toBe('ISI735761261210121855704')
    expect(extractRequestId('"requestId":"TEMBAK980111261209183857371-491-6283856938257"')).toBe(
      'TEMBAK980111261209183857371-491-6283856938257',
    )
    expect(extractMsisdn('SOA-REQ::[6287787072714]:{')).toBe('6287787072714')
    expect(extractMsisdn('no number here')).toBeUndefined()
  })

  it('builds a transaction summary with response and duration', () => {
    const rows = buildSummary(timeline)
    expect(rows).toHaveLength(2)
    const first = rows.find((row) => row.msisdn === '6287787072714')
    expect(first?.voucherTypeCode).toBe('AX-WG77843984B6PR-V')
    expect(first?.responseCode).toBe('00')
    expect(first?.status).toBe('Success')
    expect(first?.durationMs).toBe(38)
    const second = rows.find((row) => row.msisdn === '6287879121947')
    expect(second?.durationMs).toBe(35)
  })

  it('groups the timeline by msisdn, keeping order', () => {
    const groups = groupTimeline(timeline, 'msisdn')
    const keys = groups.map((group) => group.key)
    expect(keys).toContain('6287787072714')
    expect(keys).toContain('6287879121947')
    expect(keys[keys.length - 1]).toBe('')
    const voucherGroup = groups.find((group) => group.key === '6287787072714')
    expect(voucherGroup?.items.length).toBeGreaterThan(1)
  })

  it('groups the timeline by request id', () => {
    const groups = groupTimeline(timeline, 'request')
    const keys = groups.map((group) => group.key)
    expect(keys).toContain('ISI735761261210121855704')
    expect(keys).toContain('ISI615514261210121855621')
  })

  it('returns the whole timeline when grouping is off', () => {
    const groups = groupTimeline(timeline, 'off')
    expect(groups).toHaveLength(1)
    expect(groups[0].items).toHaveLength(timeline.length)
  })

  it('counts WARN and ERROR entries and finds the first one', () => {
    const synthetic: TimelineItem[] = [
      { kind: 'entry', no: 1, time: null, type: 'spring', level: 'INFO', message: 'ok' },
      { kind: 'entry', no: 2, time: null, type: 'spring', level: 'WARN', message: 'careful' },
      { kind: 'entry', no: 3, time: null, type: 'spring', level: 'ERROR', message: 'boom' },
      { kind: 'block', fromNo: 4, toNo: 5, time: null, json: null, error: 'bad json' },
    ]
    const stats = errorStats(synthetic)
    expect(stats.warn).toBe(1)
    expect(stats.error).toBe(1)
    expect(stats.failedBlocks).toBe(1)
    expect(stats.firstId).toBe('timeline-item-3')
  })

  it('reports no issues for a clean timeline', () => {
    const stats = errorStats(timeline)
    expect(stats).toEqual({ warn: 0, error: 0, failedBlocks: 0 })
  })

  it('classifies problem items', () => {
    expect(isProblem({ kind: 'entry', no: 1, time: null, type: 'spring', level: 'ERROR', message: '' })).toBe(true)
    expect(isProblem({ kind: 'entry', no: 1, time: null, type: 'spring', level: 'WARN', message: '' })).toBe(true)
    expect(isProblem({ kind: 'entry', no: 1, time: null, type: 'spring', level: 'INFO', message: '' })).toBe(false)
    expect(isProblem({ kind: 'block', fromNo: 1, toNo: 2, time: null, json: {}, error: 'bad' })).toBe(true)
    expect(isProblem({ kind: 'block', fromNo: 1, toNo: 2, time: null, json: {} })).toBe(false)
    expect(isProblem({ kind: 'trace', fromNo: 1, toNo: 2, time: null, title: 'boom', lines: [] })).toBe(true)
  })

  it('computes deltas between consecutive timestamps', () => {
    const items: TimelineItem[] = [
      { kind: 'entry', no: 1, time: '2026-12-10T12:18:55.700+07:00', type: 'spring', message: 'a' },
      { kind: 'entry', no: 2, time: '2026-12-10T12:18:55.750+07:00', type: 'spring', message: 'b' },
      { kind: 'entry', no: 3, time: null, type: 'plain', message: 'c' },
      { kind: 'entry', no: 4, time: '2026-12-10T12:18:56.050+07:00', type: 'spring', message: 'd' },
    ]
    const map = deltaMap(items)
    expect(map.get(items[1])).toBe(50)
    expect(map.get(items[2])).toBeUndefined()
    expect(map.get(items[3])).toBe(300)
  })

  it('classifies entries by category', () => {
    const make = (message: string, logger?: string): TimelineItem => ({
      kind: 'entry',
      no: 1,
      time: null,
      type: 'spring',
      message,
      ...(logger ? { logger } : {}),
    })
    expect(categoryOf(make('SQL savePhysicalVoucherDetail::INSERT INTO ...'))).toBe('sql')
    expect(categoryOf(make('SOA-REQ::[628]:{'))).toBe('soa')
    expect(categoryOf(make('payloadResponse:'))).toBe('soa')
    expect(categoryOf(make('x', 'i.c.x.s.delivery.CallbackController'))).toBe('callback')
    expect(categoryOf(make('PUBLISH SOLACE TOPIC soa_web_grosir_v2'))).toBe('publish')
    expect(categoryOf(make('REQ KPI DYNAMIC'))).toBe('kpi')
    expect(categoryOf(make('hello world'))).toBeUndefined()
    expect(
      categoryOf({
        kind: 'block',
        fromNo: 1,
        toNo: 2,
        time: null,
        json: { headerRq: { requestId: 'x' } },
      }),
    ).toBe('soa')
  })

  it('extracts HTTP calls from http-client-log payloads', () => {
    const item: TimelineItem = {
      kind: 'entry',
      no: 7,
      time: '2026-12-10T12:18:55.700+07:00',
      type: 'spring',
      logger: 'i.c.x.l.r.config.GenericRestClient',
      message: '[trx-std-outlog][http-client-log][...]',
      payload: [
        {
          request: JSON.stringify({ endpoint: 'http://x/api', httpMethod: {} }),
          response: JSON.stringify({ status: 'OK', headers: {}, body: { code: '00' } }),
          durationMillis: 9,
          isError: false,
        },
      ],
    }
    const calls = buildHttpCalls([item])
    expect(calls).toHaveLength(1)
    expect(calls[0].endpoint).toBe('http://x/api')
    expect(calls[0].durationMs).toBe(9)
    expect(calls[0].status).toBe('OK 00')
    expect(calls[0].isError).toBeUndefined()
  })

  it('keeps slow items with their predecessor', () => {
    const items: TimelineItem[] = [
      { kind: 'entry', no: 1, time: '2026-12-10T12:18:55.000+07:00', type: 'spring', message: 'a' },
      { kind: 'entry', no: 2, time: '2026-12-10T12:18:55.100+07:00', type: 'spring', message: 'b' },
      { kind: 'entry', no: 3, time: '2026-12-10T12:18:57.100+07:00', type: 'spring', message: 'c' },
    ]
    const deltas = deltaMap(items)
    const slow = slowItems(items, deltas, 1000)
    expect(slow.map((item) => (item.kind === 'entry' ? item.no : 0))).toEqual([2, 3])
    expect(slowItems(items, deltas, 5000)).toEqual([])
  })

  it('groups error messages with counts', () => {    const items: TimelineItem[] = [
      { kind: 'entry', no: 1, time: null, type: 'spring', level: 'ERROR', message: 'boom' },
      { kind: 'entry', no: 2, time: null, type: 'spring', level: 'ERROR', message: 'boom' },
      { kind: 'entry', no: 3, time: null, type: 'spring', level: 'WARN', message: 'careful' },
      { kind: 'trace', fromNo: 4, toNo: 6, time: null, level: 'ERROR', title: 'boom', lines: [] },
      { kind: 'entry', no: 7, time: null, type: 'spring', level: 'INFO', message: 'ok' },
    ]
    const groups = buildErrorGroups(items)
    expect(groups).toHaveLength(2)
    expect(groups[0]).toMatchObject({ message: 'boom', count: 3, firstNo: 1, firstId: 'timeline-item-1' })
    expect(groups[1]).toMatchObject({ message: 'careful', count: 1, level: 'WARN' })
  })

  it('collects transaction rows from multiple sources and dedupes them', () => {
    const timeline: TimelineItem[] = [
      {
        kind: 'block',
        fromNo: 1,
        toNo: 1,
        time: null,
        json: { voucherInfo: [{ msisdn: '6281', voucherTypeCode: 'T1', voucherPrice: '1000' }] },
      },
      {
        kind: 'block',
        fromNo: 2,
        toNo: 2,
        time: null,
        json: {
          sellVoucherIrRq: {
            msisdn: '6282',
            targetMsisdn: '6283',
            voucherTypeCode: 'T2',
            voucherPrice: 2000,
            referenceId: 'REF2',
          },
        },
      },
      {
        kind: 'block',
        fromNo: 3,
        toNo: 3,
        time: null,
        json: [
          {
            action: 'GENERICFULFILLMENT',
            param: [
              { paramname: 'Request.voucherTypeCode', paramvalue: 'T3' },
              { paramname: 'Request.MSISDN', paramvalue: '6284' },
              { paramname: 'Request.requestId', paramvalue: 'R3' },
            ],
          },
        ],
      },
      {
        kind: 'block',
        fromNo: 4,
        toNo: 4,
        time: null,
        json: { voucherInfo: [{ msisdn: '6281', voucherTypeCode: 'T1', voucherPrice: '1000' }] },
      },
    ]
    const rows = buildSummary(timeline)
    expect(rows).toHaveLength(3)
    expect(rows.map((row) => row.source)).toEqual(['List', 'IR', 'Callback'])
    const callback = rows.find((row) => row.source === 'Callback')
    expect(callback).toMatchObject({ voucherTypeCode: 'T3', msisdn: '6284', requestId: 'R3' })
    const ir = rows.find((row) => row.source === 'IR')
    expect(ir).toMatchObject({ msisdn: '6282', voucherTypeCode: 'T2', requestId: 'REF2' })
  })
})
