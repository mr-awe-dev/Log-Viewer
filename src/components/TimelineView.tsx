import type { Lang } from '../i18n'
import { strings } from '../i18n'
import type { TimelineItem } from '../lib/parseLogDump'

interface TimelineViewProps {
  lang: Lang
  timeline: TimelineItem[]
}

const TIME_RE = /T(\d{2}:\d{2}:\d{2}\.\d{3})/

function shortTime(time: string | null): string {
  if (!time) return '--:--:--.---'
  return TIME_RE.exec(time)?.[1] ?? time
}

function levelClass(level?: string): string {
  switch (level) {
    case 'ERROR':
      return 'text-rose-600 dark:text-rose-400'
    case 'WARN':
      return 'text-amber-600 dark:text-amber-400'
    case 'DEBUG':
      return 'text-zinc-400 dark:text-zinc-500'
    default:
      return 'text-emerald-600 dark:text-emerald-400'
  }
}

export function TimelineView({ lang, timeline }: TimelineViewProps) {
  const t = strings[lang]
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {timeline.map((item) => {
          const key = item.kind === 'entry' ? `e-${item.no}` : `b-${item.fromNo}-${item.toNo}`
          if (item.kind === 'block') {
            return (
              <li key={key} className="flex gap-3 px-4 py-2.5">
                <span className="w-20 shrink-0 font-mono text-xs text-zinc-400 dark:text-zinc-500">
                  {shortTime(item.time)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                      JSON
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {t.timelineLines(item.fromNo, item.toNo)}
                    </span>
                  </div>
                  <pre className="mt-1.5 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-zinc-50 p-2.5 font-mono text-xs leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
                    <code>{item.error ? `[${t.blockError}] ${item.error}` : JSON.stringify(item.json, null, 2)}</code>
                  </pre>
                </div>
              </li>
            )
          }
          return (
            <li key={key} className="flex gap-3 px-4 py-2">
              <span className="w-20 shrink-0 font-mono text-xs text-zinc-400 dark:text-zinc-500">
                {shortTime(item.time)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">#{item.no}</span>
                  {item.level ? (
                    <span className={`text-[10px] font-semibold uppercase ${levelClass(item.level)}`}>
                      {item.level}
                    </span>
                  ) : null}
                  {item.thread ? (
                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                      {item.thread}
                    </span>
                  ) : null}
                  {item.logger ? (
                    <span className="truncate font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                      {item.logger}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 break-words font-mono text-xs text-zinc-800 dark:text-zinc-100">
                  {item.payload !== undefined ? item.message.slice(0, item.message.indexOf('[{')).trimEnd() : item.message}
                </p>
                {item.payload !== undefined ? (
                  <pre className="mt-1.5 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-zinc-50 p-2.5 font-mono text-xs leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
                    <code>{JSON.stringify(item.payload, null, 2)}</code>
                  </pre>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
