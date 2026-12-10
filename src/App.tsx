import { useEffect, useMemo, useState } from 'react'
import { Header } from './components/Header'
import { InputPanel } from './components/InputPanel'
import { JsonView } from './components/JsonView'
import { EmptyState, ErrorState } from './components/States'
import { VoucherTable } from './components/VoucherTable'
import type { Lang } from './i18n'
import { strings } from './i18n'
import { parseLog } from './lib/parse'
import { SAMPLE_LOG } from './sample'

type Theme = 'light' | 'dark'
type Tab = 'json' | 'voucher'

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

export default function App() {
  const [raw, setRaw] = useState('')
  const [tab, setTab] = useState<Tab>('json')
  const [lang, setLang] = useState<Lang>('id')
  const [theme, setTheme] = useState<Theme>(readTheme)

  const debounced = useDebouncedValue(raw, 300)
  const result = useMemo(() => parseLog(debounced), [debounced])
  const t = strings[lang]

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const hasInput = debounced.trim().length > 0

  return (
    <div className="flex h-dvh flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <Header
        lang={lang}
        theme={theme}
        onToggleLang={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
      />
      <main className="grid min-h-0 flex-1 gap-4 p-4 lg:grid-cols-2 lg:p-6">
        <InputPanel
          lang={lang}
          value={raw}
          onChange={setRaw}
          onSample={() => setRaw(SAMPLE_LOG)}
          onClear={() => setRaw('')}
        />

        <section className="flex min-h-0 flex-col rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-1 border-b border-zinc-200 px-2 py-2 dark:border-zinc-800">
            {(['json', 'voucher'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-pressed={tab === key}
                className={
                  tab === key
                    ? 'rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'rounded-md px-3 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }
              >
                {key === 'json' ? t.tabJson : t.tabVoucher}
              </button>
            ))}
          </div>

          {!hasInput ? (
            <EmptyState title={t.emptyTitle} hint={t.emptyHint} />
          ) : result.error ? (
            <ErrorState title={t.errorTitle} message={result.error} />
          ) : tab === 'json' ? (
            <JsonView lang={lang} json={result.json} />
          ) : result.vouchers.length === 0 ? (
            <EmptyState title={t.emptyTitle} hint={t.noVouchers} />
          ) : (
            <VoucherTable lang={lang} vouchers={result.vouchers} />
          )}
        </section>
      </main>
    </div>
  )
}
