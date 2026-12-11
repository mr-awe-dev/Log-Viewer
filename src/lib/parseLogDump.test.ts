import { describe, expect, it } from 'vitest'
import { SAMPLE_DUMP } from '../sample'
import { isLogDump, parseLogDump } from './parseLogDump'

function entries(lines: [number, string][]): string {
  return lines
    .map(([no, content]) => [String(no), '12-10 12:18:56.012', `__CONTENT__:${content}`].join('\n'))
    .join('\n')
}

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

  it('strips ANSI color codes and the Hide suffix', () => {
    const input = [
      '1',
      '12-09 18:46:11.012',
      '__CONTENT__:[2m2026-12-09T18:46:10.642+07:00[0;39m [32m INFO[0;39m [35m1[0;39m [2m--- [sell-voucher] [nio-8080-exec-6] [71ae1a4e902a2e27a91f9388bf1f9d1c-5f83c65c27ad3263] [0;39m[36mi.c.x.s.delivery.CallbackController     [0;39m [2m:[0;39m  ====== RECEIVED START ====== [36c32609-bdfd-48c5-b54f-1bc776462b4d] [{"action":"GENERICFULFILLMENT"}]Hide',
    ].join('\n')
    const result = parseLogDump(input)
    const entry = result.timeline[0]
    if (entry.kind !== 'entry') throw new Error('expected entry')
    expect(entry.level).toBe('INFO')
    expect(entry.thread).toBe('nio-8080-exec-6')
    expect(entry.logger).toBe('i.c.x.s.delivery.CallbackController')
    expect(entry.message).toContain('RECEIVED START')
    expect(entry.message).not.toContain('[2m')
    expect(entry.message).not.toContain('Hide')
    expect(entry.time).toBe('2026-12-09T18:46:10.642+07:00')
  })

  it('parses WARN lines with ANSI codes', () => {
    const input = [
      '1',
      '12-09 18:46:11.012',
      '__CONTENT__:[2m2026-12-09T18:46:10.504+07:00[0;39m [33m WARN[0;39m [35m1[0;39m [2m--- [sell-voucher] [ Thread-1138725] [                                                 ] [0;39m[36mid.co.xl.sellvoucher.utils.CommonUtils  [0;39m [2m:[0;39m failed parse yyyy-MM-dd HH:mm:ss : ',
    ].join('\n')
    const result = parseLogDump(input)
    const entry = result.timeline[0]
    if (entry.kind !== 'entry') throw new Error('expected entry')
    expect(entry.level).toBe('WARN')
    expect(entry.logger).toBe('id.co.xl.sellvoucher.utils.CommonUtils')
    expect(entry.message).toContain('failed parse')
  })

  it('extracts an embedded JSON payload from the message', () => {
    const input = [
      '1',
      '12-09 18:46:11.012',
      '__CONTENT__:2026-12-09T18:46:10.642+07:00  INFO 1 --- [sell-voucher] [nio-8080-exec-6] i.c.x.s.delivery.CallbackController     :  ====== RECEIVED START ====== [cf64803b-f08e-4dd1-be27-64fd27b5d0b9] [{"action":"GENERICFULFILLMENT","param":[{"paramname":"Request.MSISDN","paramvalue":"6283843449368"}]}]',
    ].join('\n')
    const result = parseLogDump(input)
    const entry = result.timeline[0]
    if (entry.kind !== 'entry') throw new Error('expected entry')
    expect(entry.payload).toEqual([
      { action: 'GENERICFULFILLMENT', param: [{ paramname: 'Request.MSISDN', paramvalue: '6283843449368' }] },
    ])
    expect(entry.message).toContain('RECEIVED START')
  })

  it('extracts an embedded payload with escaped quotes', () => {
    const input = [
      '1',
      '12-09 18:46:11.012',
      '__CONTENT__:2026-12-09T18:46:10.642+07:00  INFO 1 --- [sell-voucher] [nio-8080-exec-6] i.c.x.s.delivery.CallbackController     :  ====== RECEIVED START ====== [cf64803b-f08e-4dd1-be27-64fd27b5d0b9] [{\\"action\\":\\"GENERICFULFILLMENT\\",\\"param\\":[{\\"paramname\\":\\"Request.MSISDN\\",\\"paramvalue\\":\\"6283843449368\\"}]}]',
    ].join('\n')
    const result = parseLogDump(input)
    const entry = result.timeline[0]
    if (entry.kind !== 'entry') throw new Error('expected entry')
    expect(entry.payload).toEqual([
      { action: 'GENERICFULFILLMENT', param: [{ paramname: 'Request.MSISDN', paramvalue: '6283843449368' }] },
    ])
    expect(entry.payloadStart).toBe(entry.message.indexOf('[{'))
  })

  it('does not treat bracket text without JSON as a payload', () => {
    const input = [
      '1',
      '12-09 18:46:11.012',
      '__CONTENT__:2026-12-09T18:46:10.504+07:00  INFO 1 --- [sell-voucher] [ Thread-1138725] i.co.xl.sellvoucher.usecase.BaseUsecase : Check Have Offer \'US\' : True; [Total Offer 0]',
    ].join('\n')
    const result = parseLogDump(input)
    const entry = result.timeline[0]
    if (entry.kind !== 'entry') throw new Error('expected entry')
    expect(entry.payload).toBeUndefined()
  })

  it('folds stack trace lines into one trace item', () => {
    const input = entries([
      [1, '2026-12-10T12:18:55.700+07:00  ERROR 1 --- [app] [exec-1] c.x.Foo : java.lang.NullPointerException: boom'],
      [2, '    at com.xl.Foo.bar(Foo.java:10)'],
      [3, '    at com.xl.Foo.main(Foo.java:5)'],
      [4, '    Caused by: java.lang.IllegalStateException: inner'],
    ])
    const result = parseLogDump(input)
    const traces = result.timeline.filter((item) => item.kind === 'trace')
    expect(traces).toHaveLength(1)
    const trace = traces[0]
    if (trace.kind !== 'trace') throw new Error('expected trace')
    expect(trace.fromNo).toBe(1)
    expect(trace.toNo).toBe(4)
    expect(trace.level).toBe('ERROR')
    expect(trace.lines).toHaveLength(3)
    expect(trace.title).toContain('NullPointerException')
    expect(result.timeline).toHaveLength(1)
  })

  it('does not fold continuation lines into non-error entries', () => {
    const input = entries([
      [1, '2026-12-10T12:18:55.700+07:00  INFO 1 --- [app] [exec-1] c.x.Foo : hello world'],
      [2, '    at com.xl.Foo.bar(Foo.java:10)'],
    ])
    const result = parseLogDump(input)
    expect(result.timeline.filter((item) => item.kind === 'trace')).toHaveLength(0)
    expect(result.timeline).toHaveLength(2)
  })

  it('parses entries without the leading number line', () => {
    const input = [
      '12-10 21:37:20.148',
      '__CONTENT__:{"data":{"RequestID":"65755443-0d64-46c8-86fa-69af297624cd","StatusCode":200},"level":"info","msg":"apps"}Hide ',
    ].join('\n')
    expect(isLogDump(input)).toBe(true)
    const result = parseLogDump(input)
    expect(result.timeline).toHaveLength(1)
    const block = result.timeline[0]
    if (block.kind !== 'block') throw new Error('expected block')
    const json = block.json as { data: { RequestID: string } }
    expect(json.data.RequestID).toBe('65755443-0d64-46c8-86fa-69af297624cd')
  })

  it('collects voucherInfo vouchers in dump mode', () => {
    const input = [
      '12-10 21:37:20.148',
      '__CONTENT__:  "checkVoucherRs": {"voucherInfo":[{"msisdn":"628111","voucherTypeCode":"T1"}]}Hide',
    ].join('\n')
    const result = parseLogDump(input)
    expect(result.vouchers).toHaveLength(1)
    expect(result.vouchers[0].msisdn).toBe('628111')
  })

  it('parses entries with signed numbers and time-only received lines', () => {
    const input = [
      '-21',
      '11:58:11.016',
      '__CONTENT__:2026-12-11T11:58:10.859+07:00  INFO 1 --- [subscriber-profile-xbox] [io-8080-exec-45] .s.s.d.XBOXSubscriberProfilingController : {"XBOXResponse": {',
      '-20',
      '11:58:11.016',
      '__CONTENT__:    "Subscriber_Number": 239685400,',
      '-19',
      '11:58:11.016',
      '__CONTENT__:    "Result_Code": 0',
      '-18',
      '11:58:11.016',
      '__CONTENT__:}}',
      '+1',
      '11:58:11.016',
      '__CONTENT__:2026-12-11T11:58:10.899+07:00  INFO 1 --- [subscriber-profile-xbox] [io-8080-exec-65] okhttp3.OkHttpClient : <-- 500 http://amdocs-cm.apim-prod.svc.cluster.local:8080/invoke (19ms)',
    ].join('\n')
    expect(isLogDump(input)).toBe(true)
    const result = parseLogDump(input)
    const block = result.timeline.find((item) => item.kind === 'block')
    if (!block || block.kind !== 'block') throw new Error('expected block')
    expect(block.fromNo).toBe(-21)
    expect(block.toNo).toBe(-18)
    const json = block.json as { XBOXResponse: { Subscriber_Number: number; Result_Code: number } }
    expect(json.XBOXResponse.Subscriber_Number).toBe(239685400)
    expect(json.XBOXResponse.Result_Code).toBe(0)
    const positive = result.timeline.find((item) => item.kind === 'entry' && item.no === 1)
    expect(positive).toBeDefined()
  })

  it('marks duplicate JSON blocks', () => {
    const input = entries([
      [1, '{'],
      [2, '  "a" : 1'],
      [3, '}'],
      [4, 'separator'],
      [5, '{'],
      [6, '  "a" : 1'],
      [7, '}'],
    ])
    const result = parseLogDump(input)
    const blocks = result.timeline.filter((item) => item.kind === 'block')
    expect(blocks).toHaveLength(2)
    const [first, second] = blocks
    if (first.kind !== 'block' || second.kind !== 'block') throw new Error('expected blocks')
    expect(first.duplicateOf).toBeUndefined()
    expect(second.duplicateOf).toBe(first.fromNo)
  })

  it('deep-parses JSON strings inside the payload', () => {
    const payload = [
      {
        request: JSON.stringify({ requestId: 'R1', endpoint: 'http://x/api' }),
        response: JSON.stringify({
          code: 'CLIENT_ERROR',
          responseBody: JSON.stringify({ status: 'failed', message: 'Already Have SP package' }),
          durationMillis: 71,
        }),
        durationMillis: 71,
        isError: true,
      },
    ]
    const line = `2026-12-10T20:33:04.932+07:00  INFO 1 --- [sell-voucher] [ Thread-1] i.c.x.l.r.config.RestClientException : [trx-std-outlog][http-client-log]${JSON.stringify(payload)}`
    const result = parseLogDump(entries([[1, line]]))
    const entry = result.timeline[0]
    if (entry.kind !== 'entry') throw new Error('expected entry')
    const first = (entry.payload as Record<string, unknown>[])[0]
    expect(first.request).toEqual({ requestId: 'R1', endpoint: 'http://x/api' })
    const response = first.response as Record<string, unknown>
    expect(response.code).toBe('CLIENT_ERROR')
    expect(response.responseBody).toEqual({ status: 'failed', message: 'Already Have SP package' })
  })
})
