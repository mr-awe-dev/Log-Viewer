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
      <button
        type="button"
        onClick={copy}
        className="absolute right-3 top-3 z-10 rounded-md border border-zinc-200 bg-white/90 px-2 py-1 text-xs font-medium text-zinc-600 backdrop-blur transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        {copied ? t.copied : t.copy}
      </button>
      <pre className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-100">
        <code>{pretty}</code>
      </pre>
    </div>
  )
}
