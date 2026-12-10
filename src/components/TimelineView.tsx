import { useEffect, useMemo, useState } from 'react'
import type { Lang } from '../i18n'
import { strings } from '../i18n'
import type { Category, GroupMode } from '../lib/analyze'
import {
  buildErrorGroups,
  buildHttpCalls,
  buildSummary,
  categoryOf,
  deltaMap,
  errorStats,
  groupTimeline,
  isProblem,
  itemText,
  slowItems,
} from '../lib/analyze'
import type { TimelineItem } from '../lib/parseLogDump'
import { ErrorGroupsPanel } from './ErrorGroupsPanel'
import { HttpCallsPanel } from './HttpCallsPanel'
import { SummaryPanel } from './SummaryPanel'

interface TimelineViewProps {
  lang: Lang
  timeline: TimelineItem[]
}

type LevelFilter = 'ALL' | 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
type CategoryFilter = 'ALL' | Category

const TIME_RE = /T(\d{2}:\d{2}:\d{2}\.\d{3})/
const LEVELS: LevelFilter[] = ['ALL', 'INFO', 'WARN', 'ERROR', 'DEBUG']
const CONTEXT_LINES = 8

const CATEGORY_LABEL: Record<Category, string> = {
  soa: 'SOA',
  http: 'HTTP',
  sql: 'SQL',
  kpi: 'KPI',
  callback: 'Callback',
  publish: 'Publish',
}

const CATEGORY_CLASS: Record<Category, string> = {
  soa: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
  http: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400',
  sql: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400',
  kpi: 'bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400',
  callback: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
  publish: 'bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400',
}

const CONTROL =
  'rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 outline-none transition focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-indigo-500'

function shortTime(time: string | null): string {
  if (!time) return '--:--:--.---'
  return TIME_RE.exec(time)?.[1] ?? time
}

function formatDelta(ms: number, deltaMs: (n: number) => string, deltaSec: (n: number) => string): string {
  return ms >= 1000 ? deltaSec(Math.round(ms / 100) / 10) : deltaMs(ms)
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
  const [category, setCategory] = useState<CategoryFilter>('ALL')
  const [groupMode, setGroupMode] = useState<GroupMode>('off')
  const [onlyProblems, setOnlyProblems] = useState(false)
  const [contextOn, setContextOn] = useState(false)
  const [slowThreshold, setSlowThreshold] = useState(0)
  const [errorCursor, setErrorCursor] = useState(0)

  const threads = useMemo(() => {
    const set = new Set<string>()
    for (const item of timeline) if (item.kind === 'entry' && item.thread) set.add(item.thread)
    return [...set].sort()
  }, [timeline])

  const categories = useMemo(() => {
    const set = new Set<Category>()
    for (const item of timeline) {
      const value = categoryOf(item)
      if (value) set.add(value)
    }
    return [...set].sort()
  }, [timeline])

  const summary = useMemo(() => buildSummary(timeline), [timeline])
  const httpCalls = useMemo(() => buildHttpCalls(timeline), [timeline])
  const errorGroups = useMemo(() => buildErrorGroups(timeline), [timeline])
  const stats = useMemo(() => errorStats(timeline), [timeline])

  const baseAll = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return timeline.filter((item) => {
      if (needle && !itemText(item).toLowerCase().includes(needle)) return false
      if (category !== 'ALL' && categoryOf(item) !== category) return false
      if (item.kind === 'entry') {
        if (level !== 'ALL' && item.level !== level) return false
        if (thread !== 'ALL' && item.thread !== thread) return false
        return true
      }
      if (level !== 'ALL') return false
      if (thread !== 'ALL' && item.thread !== thread) return false
      return true
    })
  }, [timeline, query, level, thread, category])

  const baseDeltas = useMemo(() => deltaMap(baseAll), [baseAll])

  const base = useMemo(
    () => (slowThreshold > 0 ? slowItems(baseAll, baseDeltas, slowThreshold) : baseAll),
    [baseAll, baseDeltas, slowThreshold],
  )

  const shown = useMemo(() => {
    const visible = onlyProblems ? base.filter(isProblem) : base
    if (!contextOn || !onlyProblems) return visible
    const indexByItem = new Map(base.map((item, index) => [item, index]))
    const keep = new Set<TimelineItem>()
    for (const item of visible) {
      const index = indexByItem.get(item)
      if (index === undefined) continue
      for (let j = Math.max(0, index - CONTEXT_LINES); j <= index; j++) keep.add(base[j])
    }
    return base.filter((item) => keep.has(item))
  }, [base, onlyProblems, contextOn])

  const deltas = baseDeltas
  const groups = useMemo(() => groupTimeline(shown, groupMode), [shown, groupMode])

  const problemAnchors = useMemo(
    () =>
      shown
        .filter(isProblem)
        .map((item) =>
          item.kind === 'block'
            ? `timeline-block-${item.fromNo}`
            : `timeline-item-${item.kind === 'entry' ? item.no : item.fromNo}`,
        ),
    [shown],
  )

  function scrollToAnchor(id: string) {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    jump(id)
  }

  function step(direction: 1 | -1) {
    if (problemAnchors.length === 0) return
    const next = (errorCursor + direction + problemAnchors.length) % problemAnchors.length
    setErrorCursor(next)
    scrollToAnchor(problemAnchors[next])
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      const direction = event.key === 'n' ? 1 : event.key === 'p' ? -1 : 0
      if (direction === 0) return
      event.preventDefault()
      if (problemAnchors.length === 0) return
      const next = (errorCursor + direction + problemAnchors.length) % problemAnchors.length
      setErrorCursor(next)
      document.getElementById(problemAnchors[next])?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [problemAnchors, errorCursor])

  function jump(id: string) {
    setQuery('')
    setLevel('ALL')
    setThread('ALL')
    setCategory('ALL')
    setOnlyProblems(false)
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 60)
  }

  function focus(key: string) {
    if (!key) return
    setQuery(key)
    setLevel('ALL')
    setThread('ALL')
    setCategory('ALL')
    document.getElementById('timeline-scroll')?.scrollTo({ top: 0 })
  }

  function timeCell(item: TimelineItem) {
    const delta = deltas.get(item)
    return (
      <span className="flex w-20 shrink-0 flex-col font-mono text-xs text-zinc-400 dark:text-zinc-500">
        <span>{shortTime(item.time)}</span>
        {delta !== undefined ? (
          <span
            className={
              delta >= 500
                ? 'text-[10px] text-amber-600 dark:text-amber-400'
                : 'text-[10px] text-zinc-400 dark:text-zinc-500'
            }
          >
            {formatDelta(delta, t.deltaMs, t.deltaSec)}
          </span>
        ) : null}
      </span>
    )
  }

  function categoryBadge(item: TimelineItem) {
    const value = categoryOf(item)
    if (!value) return null
    return (
      <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${CATEGORY_CLASS[value]}`}>
        {CATEGORY_LABEL[value]}
      </span>
    )
  }

  function renderItem(item: TimelineItem) {
    const dim = onlyProblems && contextOn && !isProblem(item) ? 'opacity-60' : ''

    if (item.kind === 'trace') {
      return (
        <li
          key={`t-${item.fromNo}`}
          id={`timeline-item-${item.fromNo}`}
          className="border-l-2 border-l-rose-500"
        >
          <details>
            <summary className="flex cursor-pointer select-none flex-wrap items-center gap-2 px-4 py-2 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
              {timeCell(item)}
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
      const pre = (
        <pre className="mt-1.5 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-zinc-50 p-2.5 font-mono text-xs leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
          <code>{item.error ? `[${t.blockError}] ${item.error}` : JSON.stringify(item.json, null, 2)}</code>
        </pre>
      )
      return (
        <li
          key={`b-${item.fromNo}-${item.toNo}`}
          id={`timeline-block-${item.fromNo}`}
          className={`flex gap-3 px-4 py-2.5 ${dim}`}
        >
          {timeCell(item)}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                JSON
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {t.timelineLines(item.fromNo, item.toNo)}
              </span>
              {categoryBadge(item)}
              {item.thread ? (
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  {item.thread}
                </span>
              ) : null}
              {item.duplicateOf !== undefined ? (
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  {t.duplicate(item.duplicateOf)}
                </span>
              ) : null}
            </div>
            {item.duplicateOf !== undefined ? (
              <details className="mt-1.5">
                <summary className="cursor-pointer select-none text-[10px] text-zinc-400 dark:text-zinc-500">
                  JSON
                </summary>
                {pre}
              </details>
            ) : (
              pre
            )}
          </div>
        </li>
      )
    }

    return (
      <li
        key={`e-${item.no}`}
        id={`timeline-item-${item.no}`}
        className={`flex gap-3 px-4 py-2 ${levelBorder(item.level)} ${dim}`}
      >
        {timeCell(item)}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">#{item.no}</span>
            {item.level ? (
              <span className={`text-[10px] font-semibold uppercase ${levelClass(item.level)}`}>
                {item.level}
              </span>
            ) : null}
            {categoryBadge(item)}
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
          value={category}
          onChange={(event) => setCategory(event.target.value as CategoryFilter)}
          aria-label={t.category}
          className={CONTROL}
        >
          <option value="ALL">{`${t.category}: ${t.all}`}</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABEL[value]}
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
          value={groupMode}
          onChange={(event) => setGroupMode(event.target.value as GroupMode)}
          aria-label={t.groupBy}
          className={CONTROL}
        >
          <option value="off">{`${t.groupBy}: ${t.groupOff}`}</option>
          <option value="request">{`${t.groupBy}: ${t.groupRequest}`}</option>
          <option value="msisdn">{`${t.groupBy}: ${t.groupMsisdn}`}</option>
        </select>
        <select
          value={slowThreshold}
          onChange={(event) => setSlowThreshold(Number(event.target.value))}
          aria-label={t.slow}
          className={CONTROL}
        >
          <option value={0}>{`${t.slow}: ${t.slowOff}`}</option>
          <option value={500}>{`${t.slow}: ≥ 500 ms`}</option>
          <option value={1000}>{`${t.slow}: ≥ 1 s`}</option>
          <option value={5000}>{`${t.slow}: ≥ 5 s`}</option>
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
        <button
          type="button"
          onClick={() => setContextOn((prev) => !prev)}
          aria-pressed={contextOn}
          className={
            contextOn
              ? 'rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950'
              : CONTROL
          }
        >
          {t.context}
        </button>
      </div>

      {issueCount > 0 ? (
        <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <span>{t.issues(stats.warn, stats.error, stats.failedBlocks)}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={t.prevError}
              className="rounded px-1.5 py-0.5 font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={t.nextError}
              className="rounded px-1.5 py-0.5 font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40"
            >
              ›
            </button>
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
        </div>
      ) : null}

      <SummaryPanel lang={lang} rows={summary} onFocus={focus} />
      <HttpCallsPanel lang={lang} calls={httpCalls} />
      <ErrorGroupsPanel lang={lang} groups={errorGroups} onSelect={scrollToAnchor} />

      <div id="timeline-scroll" className="min-h-0 flex-1 overflow-auto">
        {shown.length === 0 ? (
          <p className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">{t.noResults}</p>
        ) : groupMode === 'off' ? (
          <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">{shown.map(renderItem)}</ol>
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
