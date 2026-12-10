import { useEffect, useMemo, useState } from 'react'
import { Header } from './components/Header'
import { InputPanel } from './components/InputPanel'
import { JsonView } from './components/JsonView'
import { EmptyState, ErrorState } from './components/States'
import { TimelineView } from './components/TimelineView'
import { VoucherTable } from './components/VoucherTable'
import type { Lang } from './i18n'
import { strings } from './i18n'
import { parseInput } from './lib/parse'
import { SAMPLE_DUMP, SAMPLE_LOG } from './sample'

type Theme = 'light' | 'dark'
type Tab = 'json' | 'voucher' | 'timeline'

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return debounced
}

function readTheme(): Theme {
  const stored = localStorage.getItem('theme')
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readStoredLog(): string {
  try {
    return localStorage.getItem('lastLog') ?? ''
  } catch {
    return ''
  }
}

export default function App() {
  const [raw, setRaw] = useState(readStoredLog)
  const [tab, setTab] = useState<Tab>('json')
  const [lang, setLang] = useState<Lang>('id')
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [showInput, setShowInput] = useState(true)

  const debounced = useDebouncedValue(raw, 300)
  const parsed = useMemo(() => parseInput(debounced), [debounced])
  const t = strings[lang]

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem('lastLog', debounced)
    } catch {
      // storage full or unavailable: keep working without persistence
    }
  }, [debounced])

  const tabs: Tab[] =
    parsed.format === 'log-dump' ? ['json', 'timeline', 'voucher'] : ['json', 'voucher']
  const activeTab: Tab = tabs.includes(tab) ? tab : 'json'

  const json = parsed.format === 'log-dump' ? parsed.json : parsed.format === 'voucher' ? parsed.result.json : null
  const vouchers = parsed.format === 'log-dump' ? parsed.vouchers : parsed.format === 'voucher' ? parsed.result.vouchers : []
  const error = parsed.format === 'voucher' ? parsed.result.error : null

  return (
    <div className="flex h-dvh flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <Header
        lang={lang}
        theme={theme}
        showInput={showInput}
        onToggleLang={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onToggleInput={() => setShowInput((prev) => !prev)}
      />
      <main
        className={`grid min-h-0 flex-1 gap-4 p-4 lg:p-6 ${showInput ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}
      >
        {showInput ? (
          <InputPanel
            lang={lang}
            value={raw}
            onChange={setRaw}
            onSample={() => setRaw(SAMPLE_LOG)}
            onSampleDump={() => setRaw(SAMPLE_DUMP)}
            onClear={() => setRaw('')}
          />
        ) : null}

        <section className="flex min-h-0 flex-col rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-1 border-b border-zinc-200 px-2 py-2 dark:border-zinc-800">
            {tabs.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-pressed={activeTab === key}
                className={
                  activeTab === key
                    ? 'rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'rounded-md px-3 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }
              >
                {key === 'json' ? t.tabJson : key === 'voucher' ? t.tabVoucher : t.tabTimeline}
              </button>
            ))}
          </div>

          {parsed.format === 'empty' ? (
            <EmptyState title={t.emptyTitle} hint={t.emptyHint} />
          ) : error ? (
            <ErrorState title={t.errorTitle} message={error} />
          ) : activeTab === 'json' ? (
            <JsonView lang={lang} json={json} />
          ) : activeTab === 'timeline' && parsed.format === 'log-dump' ? (
            <TimelineView lang={lang} timeline={parsed.timeline} />
          ) : vouchers.length === 0 ? (
            <EmptyState title={t.emptyTitle} hint={t.noVouchers} />
          ) : (
            <VoucherTable lang={lang} vouchers={vouchers} />
          )}
        </section>
      </main>
    </div>
  )
}
