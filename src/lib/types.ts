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
