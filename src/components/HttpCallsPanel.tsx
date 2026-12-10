import type { Lang } from '../i18n'
import { strings } from '../i18n'
import type { HttpCall } from '../lib/analyze'

interface HttpCallsPanelProps {
  lang: Lang
  calls: HttpCall[]
}

const CELL = 'px-3 py-1.5 text-left whitespace-nowrap font-mono text-[11px]'

function ok(call: HttpCall): boolean {
  if (call.isError) return false
  if (!call.status) return true
  return call.status.includes('OK') || call.status.includes('00')
}

export function HttpCallsPanel({ lang, calls }: HttpCallsPanelProps) {
  const t = strings[lang]
  if (calls.length === 0) return null
  return (
    <details className="border-b border-zinc-200 dark:border-zinc-800">
      <summary className="cursor-pointer select-none px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800/50">
        {t.httpTitle} ({calls.length})
      </summary>
      <div className="max-h-56 overflow-auto">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-white text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className={CELL}>{t.colTime}</th>
              <th className={CELL}>{t.colEndpoint}</th>
              <th className={CELL}>{t.colStatus}</th>
              <th className={CELL}>{t.colDuration}</th>
            </tr>
          </thead>
          <tbody>
            {calls.map((call, index) => (
              <tr
                key={index}
                className="border-t border-zinc-100 text-zinc-800 dark:border-zinc-800 dark:text-zinc-100"
              >
                <td className={CELL}>#{call.no}</td>
                <td className={`${CELL} max-w-72`}>
                  <span className="block truncate" title={call.endpoint}>
                    {call.endpoint ?? '-'}
                  </span>
                </td>
                <td className={CELL}>
                  <span
                    className={
                      ok(call)
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {call.status ?? (call.isError ? 'ERROR' : '-')}
                  </span>
                </td>
                <td className={CELL}>{call.durationMs !== undefined ? t.ms(call.durationMs) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
