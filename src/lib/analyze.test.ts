import { describe, expect, it } from 'vitest'
import { SAMPLE_DUMP } from '../sample'
import { buildSummary, errorStats, extractMsisdn, extractRequestId, groupTimeline, isProblem } from './analyze'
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
})
