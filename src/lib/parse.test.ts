import { describe, expect, it } from 'vitest'
import { SAMPLE_LOG } from '../sample'
import { parseLog } from './parse'

describe('parseLog', () => {
  it('parses the sample log into 8 vouchers', () => {
    const result = parseLog(SAMPLE_LOG)
    expect(result.error).toBeNull()
    expect(result.vouchers).toHaveLength(8)
    expect(result.vouchers[0].msisdn).toBe('6281914570172')
    expect(result.vouchers[2].voucherTypeCode).toBe('XL-WG2SPFLMX10G28DMR2RB')
    expect(result.vouchers[7].voucherBalance).toBe('0')
  })

  it('returns empty result for blank input', () => {
    const result = parseLog('   ')
    expect(result).toEqual({ json: null, vouchers: [], error: null })
  })

  it('accepts a plain JSON object without the wrapper prefix', () => {
    const result = parseLog('{"checkVoucherRs":{"voucherInfo":[{"msisdn":"1"}]}}')
    expect(result.error).toBeNull()
    expect(result.vouchers).toHaveLength(1)
  })

  it('handles escaped quotes', () => {
    const escaped = String.raw`__CONTENT__:  \"checkVoucherRs\": {\"voucherInfo\":[{\"msisdn\":\"628\"}]}Hide`
    const result = parseLog(escaped)
    expect(result.error).toBeNull()
    expect(result.vouchers[0].msisdn).toBe('628')
  })

  it('finds voucherInfo nested at any depth', () => {
    const result = parseLog('{"a":{"b":{"voucherInfo":[{"msisdn":"9"}]}}}')
    expect(result.vouchers[0].msisdn).toBe('9')
  })

  it('keeps valid JSON but returns no vouchers when voucherInfo is missing', () => {
    const result = parseLog('{"foo":"bar"}')
    expect(result.error).toBeNull()
    expect(result.json).toEqual({ foo: 'bar' })
    expect(result.vouchers).toEqual([])
  })

  it('reports an error for broken payloads', () => {
    const result = parseLog('__CONTENT__: this is not json Hide')
    expect(result.error).not.toBeNull()
    expect(result.json).toBeNull()
  })
})
