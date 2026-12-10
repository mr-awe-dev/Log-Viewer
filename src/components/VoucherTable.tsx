import type { Lang } from '../i18n'
import { strings } from '../i18n'
import type { Voucher } from '../lib/parse'

interface VoucherTableProps {
  lang: Lang
  vouchers: Voucher[]
}

const CELL = 'px-3 py-2 text-left whitespace-nowrap'

function text(value: unknown): string {
  return value === undefined || value === null || value === '' ? '-' : String(value)
}

function msisdnOf(voucher: Voucher): unknown {
  return voucher.msisdn ?? voucher.roMsisdn
}

export function VoucherTable({ lang, vouchers }: VoucherTableProps) {
  const t = strings[lang]
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <p className="px-4 pt-3 text-xs text-zinc-500 dark:text-zinc-400">{t.voucherCount(vouchers.length)}</p>
      <table className="mt-2 w-full border-collapse font-mono text-xs">
        <thead>
          <tr className="text-zinc-500 dark:text-zinc-400">
            <th className={CELL}>{t.colMsisdn}</th>
            <th className={CELL}>{t.colType}</th>
            <th className={CELL}>{t.colPrice}</th>
            <th className={CELL}>{t.colEffective}</th>
            <th className={CELL}>{t.colExpiration}</th>
            <th className={CELL}>{t.colBalance}</th>
          </tr>
        </thead>
        <tbody>
          {vouchers.map((voucher, index) => (
            <tr
              key={index}
              className="border-t border-zinc-100 text-zinc-800 odd:bg-zinc-50/60 dark:border-zinc-800 dark:text-zinc-100 dark:odd:bg-zinc-800/30"
            >
              <td className={CELL}>{text(msisdnOf(voucher))}</td>
              <td className={CELL}>{text(voucher.voucherTypeCode)}</td>
              <td className={CELL}>{text(voucher.voucherPrice)}</td>
              <td className={CELL}>{text(voucher.effectiveDate)}</td>
              <td className={CELL}>{text(voucher.expirationDate)}</td>
              <td className={CELL}>{text(voucher.voucherBalance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
