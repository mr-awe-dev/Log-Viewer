import type { Lang } from '../i18n'
import { strings } from '../i18n'
import type { SummaryRow } from '../lib/analyze'

interface SummaryPanelProps {
  lang: Lang
  rows: SummaryRow[]
  onFocus?: (key: string) => void
}

const CELL = 'px-3 py-1.5 text-left whitespace-nowrap font-mono text-[11px]'

export function SummaryPanel({ lang, rows, onFocus }: SummaryPanelProps) {
  const t = strings[lang]
  if (rows.length === 0) return null
  return (
    <details
      open={rows.length <= 5}
      className="border-b border-zinc-200 dark:border-zinc-800"
    >
      <summary className="cursor-pointer select-none px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800/50">
        {t.summaryTitle} ({rows.length})
      </summary>
      <div className="max-h-56 overflow-auto">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-white text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className={CELL}>{t.colSource}</th>
              <th className={CELL}>{t.colRequest}</th>
              <th className={CELL}>{t.colMsisdn}</th>
              <th className={CELL}>{t.colType}</th>
              <th className={CELL}>{t.colPrice}</th>
              <th className={CELL}>{t.colResponse}</th>
              <th className={CELL}>{t.colDuration}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const ok = row.responseCode === '00' || row.status === 'Success'
              return (
                <tr
                  key={index}
                  className="border-t border-zinc-100 text-zinc-800 dark:border-zinc-800 dark:text-zinc-100"
                >
                  <td className={CELL}>
                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {row.source ?? 'JSON'}
                    </span>
                  </td>
                  <td className={CELL}>
                    {row.requestId ? (
                      <button
                        type="button"
                        onClick={() => onFocus?.(row.requestId!)}
                        title={t.focusHint}
                        className="hover:underline"
                      >
                        {row.requestId}
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className={CELL}>
                    {row.msisdn ? (
                      <button
                        type="button"
                        onClick={() => onFocus?.(row.msisdn!)}
                        title={t.focusHint}
                        className="hover:underline"
                      >
                        {row.msisdn}
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className={CELL}>{row.voucherTypeCode ?? '-'}</td>
                  <td className={CELL}>{row.voucherPrice ?? '-'}</td>
                  <td className={CELL}>
                    {row.responseCode || row.status ? (
                      <span className={ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                        {[row.responseCode, row.responseMessage, row.status].filter(Boolean).join(' · ')}
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className={CELL}>{row.durationMs !== undefined ? t.ms(row.durationMs) : '-'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </details>
  )
}
