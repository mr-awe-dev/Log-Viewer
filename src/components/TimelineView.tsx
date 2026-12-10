import { useMemo, useState } from 'react'
import type { Lang } from '../i18n'
import { strings } from '../i18n'
import type { GroupMode } from '../lib/analyze'
import { buildSummary, errorStats, groupTimeline, isProblem, itemText } from '../lib/analyze'
import type { TimelineItem } from '../lib/parseLogDump'
import { SummaryPanel } from './SummaryPanel'

interface TimelineViewProps {
  lang: Lang
  timeline: TimelineItem[]
}

type LevelFilter = 'ALL' | 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'

const TIME_RE = /T(\d{2}:\d{2}:\d{2}\.\d{3})/
const LEVELS: LevelFilter[] = ['ALL', 'INFO', 'WARN', 'ERROR', 'DEBUG']

const CONTROL =
  'rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 outline-none transition focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-indigo-500'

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

function levelBorder(level?: string): string {
  switch (level) {
    case 'ERROR':
      return 'border-l-2 border-l-rose-500'
    case 'WARN':
      return 'border-l-2 border-l-amber-500'
    default:
      return 'border-l-2 border-l-transparent'
  }
}

export function TimelineView({ lang, timeline }: TimelineViewProps) {
  const t = strings[lang]
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<LevelFilter>('ALL')
  const [thread, setThread] = useState('ALL')
  const [logger, setLogger] = useState('ALL')
  const [groupMode, setGroupMode] = useState<GroupMode>('off')
  const [onlyProblems, setOnlyProblems] = useState(false)

  const threads = useMemo(() => {
    const set = new Set<string>()
    for (const item of timeline) if (item.kind === 'entry' && item.thread) set.add(item.thread)
    return [...set].sort()
  }, [timeline])

  const loggers = useMemo(() => {
    const set = new Set<string>()
    for (const item of timeline) if (item.kind === 'entry' && item.logger) set.add(item.logger)
    return [...set].sort()
  }, [timeline])

  const summary = useMemo(() => buildSummary(timeline), [timeline])
  const stats = useMemo(() => errorStats(timeline), [timeline])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return timeline.filter((item) => {
      if (needle && !itemText(item).toLowerCase().includes(needle)) return false
      if (onlyProblems && !isProblem(item)) return false
      if (item.kind === 'entry') {
        if (level !== 'ALL' && item.level !== level) return false
        if (thread !== 'ALL' && item.thread !== thread) return false
        if (logger !== 'ALL' && item.logger !== logger) return false
        return true
      }
      if (level !== 'ALL' || logger !== 'ALL') return false
      if (thread !== 'ALL' && item.thread !== thread) return false
      return true
    })
  }, [timeline, query, level, thread, logger, onlyProblems])

  const groups = useMemo(() => groupTimeline(filtered, groupMode), [filtered, groupMode])

  function jump(id: string) {
    setQuery('')
    setLevel('ALL')
    setThread('ALL')
    setLogger('ALL')
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 60)
  }

  function focus(key: string) {
    if (!key) return
    setQuery(key)
    setLevel('ALL')
    setThread('ALL')
    setLogger('ALL')
    document.getElementById('timeline-scroll')?.scrollTo({ top: 0 })
  }

  function renderItem(item: TimelineItem) {
    if (item.kind === 'trace') {
      return (
        <li
          key={`t-${item.fromNo}`}
          id={`timeline-item-${item.fromNo}`}
          className="border-l-2 border-l-rose-500"
        >
          <details>
            <summary className="flex cursor-pointer select-none flex-wrap items-center gap-2 px-4 py-2 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
              <span className="w-20 shrink-0 font-mono text-zinc-400 dark:text-zinc-500">
                {shortTime(item.time)}
              </span>
              <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                TRACE
              </span>
              <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                #{item.fromNo}-{item.toNo}
              </span>
              {item.thread ? (
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  {item.thread}
                </span>
              ) : null}
              <span className="truncate font-mono text-rose-700 dark:text-rose-300">{item.title}</span>
              <span className="ml-auto shrink-0 text-[10px] text-zinc-400 dark:text-zinc-500">
                {t.traceLines(item.lines.length)}
              </span>
            </summary>
            <pre className="overflow-y-auto whitespace-pre-wrap break-words bg-zinc-50 px-4 py-2 font-mono text-xs leading-relaxed text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
              <code>{item.lines.join('\n')}</code>
            </pre>
          </details>
        </li>
      )
    }
    if (item.kind === 'block') {
      return (
        <li key={`b-${item.fromNo}-${item.toNo}`} id={`timeline-block-${item.fromNo}`} className="flex gap-3 px-4 py-2.5">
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
              {item.thread ? (
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  {item.thread}
                </span>
              ) : null}
            </div>
            <pre className="mt-1.5 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-zinc-50 p-2.5 font-mono text-xs leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
              <code>{item.error ? `[${t.blockError}] ${item.error}` : JSON.stringify(item.json, null, 2)}</code>
            </pre>
          </div>
        </li>
      )
    }
    return (
      <li
        key={`e-${item.no}`}
        id={`timeline-item-${item.no}`}
        className={`flex gap-3 px-4 py-2 ${levelBorder(item.level)}`}
      >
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
            {item.payload !== undefined ? item.message.slice(0, item.payloadStart).trimEnd() : item.message}
          </p>
          {item.payload !== undefined ? (
            <pre className="mt-1.5 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-zinc-50 p-2.5 font-mono text-xs leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
              <code>{JSON.stringify(item.payload, null, 2)}</code>
            </pre>
          ) : null}
        </div>
      </li>
    )
  }

  const issueCount = stats.warn + stats.error + stats.failedBlocks

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.search}
          spellCheck={false}
          className={`${CONTROL} min-w-40 flex-1 font-mono`}
        />
        <select
          value={level}
          onChange={(event) => setLevel(event.target.value as LevelFilter)}
          aria-label={t.filterLevel}
          className={CONTROL}
        >
          {LEVELS.map((value) => (
            <option key={value} value={value}>
              {value === 'ALL' ? t.all : value}
            </option>
          ))}
        </select>
        <select
          value={thread}
          onChange={(event) => setThread(event.target.value)}
          aria-label={t.filterThread}
          className={CONTROL}
        >
          <option value="ALL">{`${t.filterThread}: ${t.all}`}</option>
          {threads.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          value={logger}
          onChange={(event) => setLogger(event.target.value)}
          aria-label={t.filterLogger}
          className={CONTROL}
        >
          <option value="ALL">{`${t.filterLogger}: ${t.all}`}</option>
          {loggers.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          value={groupMode}
          onChange={(event) => setGroupMode(event.target.value as GroupMode)}
          aria-label={t.groupBy}
          className={CONTROL}
        >
          <option value="off">{`${t.groupBy}: ${t.groupOff}`}</option>
          <option value="request">{`${t.groupBy}: ${t.groupRequest}`}</option>
          <option value="msisdn">{`${t.groupBy}: ${t.groupMsisdn}`}</option>
        </select>
        <button
          type="button"
          onClick={() => setOnlyProblems((prev) => !prev)}
          aria-pressed={onlyProblems}
          disabled={issueCount === 0}
          className={
            onlyProblems
              ? 'rounded-md border border-rose-300 bg-rose-50 px-2 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950'
              : `${CONTROL} disabled:cursor-not-allowed disabled:opacity-40`
          }
        >
          {t.onlyProblems} ({issueCount})
        </button>
      </div>

      {issueCount > 0 ? (
        <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <span>{t.issues(stats.warn, stats.error, stats.failedBlocks)}</span>
          {stats.firstId ? (
            <button
              type="button"
              onClick={() => jump(stats.firstId!)}
              className="rounded px-1.5 py-0.5 font-medium underline-offset-2 hover:underline"
            >
              {t.jumpToError}
            </button>
          ) : null}
        </div>
      ) : null}

      <SummaryPanel lang={lang} rows={summary} onFocus={focus} />

      <div id="timeline-scroll" className="min-h-0 flex-1 overflow-auto">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">{t.noResults}</p>
        ) : groupMode === 'off' ? (
          <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">{filtered.map(renderItem)}</ol>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {groups.map((group) => (
              <details key={group.key || 'other'} open className="group">
                <summary className="cursor-pointer select-none bg-zinc-50/60 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:bg-zinc-800/40 dark:text-zinc-200 dark:hover:bg-zinc-800">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault()
                      focus(group.key)
                    }}
                    title={t.focusHint}
                    className="font-mono hover:underline"
                  >
                    {group.key || t.groupOther}
                  </button>
                  <span className="ml-2 font-normal text-zinc-400 dark:text-zinc-500">
                    {t.itemsCount(group.items.length)}
                  </span>
                </summary>
                <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {group.items.map(renderItem)}
                </ol>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
