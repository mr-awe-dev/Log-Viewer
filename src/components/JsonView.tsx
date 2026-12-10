import { useEffect, useState } from 'react'
import type { Lang } from '../i18n'
import { strings } from '../i18n'

interface JsonViewProps {
  lang: Lang
  json: unknown
}

export function JsonView({ lang, json }: JsonViewProps) {
  const t = strings[lang]
  const [copiedValue, setCopiedValue] = useState<string | null>(null)
  const [wrap, setWrap] = useState(true)
  const pretty = JSON.stringify(json, null, 2)
  const copied = copiedValue === pretty

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopiedValue(null), 1500)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(pretty)
      setCopiedValue(pretty)
    } catch {
      setCopiedValue(null)
    }
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="absolute right-3 top-3 z-10 flex gap-1.5">
        <button
          type="button"
          onClick={() => setWrap((prev) => !prev)}
          aria-pressed={wrap}
          className={
            wrap
              ? 'rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950'
              : 'rounded-md border border-zinc-200 bg-white/90 px-2 py-1 text-xs font-medium text-zinc-600 backdrop-blur transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:bg-zinc-800'
          }
        >
          {t.wrap}
        </button>
        <button
          type="button"
          onClick={copy}
          className="rounded-md border border-zinc-200 bg-white/90 px-2 py-1 text-xs font-medium text-zinc-600 backdrop-blur transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {copied ? t.copied : t.copy}
        </button>
      </div>
      <pre
        className={
          wrap
            ? 'min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-100'
            : 'min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-100'
        }
      >
        <code>{pretty}</code>
      </pre>
    </div>
  )
}
