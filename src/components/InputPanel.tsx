import type { Lang } from '../i18n'
import { strings } from '../i18n'

interface InputPanelProps {
  lang: Lang
  value: string
  onChange: (value: string) => void
  onSample: () => void
  onSampleDump: () => void
  onClear: () => void
}

export function InputPanel({ lang, value, onChange, onSample, onSampleDump, onClear }: InputPanelProps) {
  const t = strings[lang]
  return (
    <section className="flex min-h-0 flex-col rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2.5 dark:border-zinc-800">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">{t.input}</h2>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={onSample}
            className="rounded-md px-2 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
          >
            {t.sample}
          </button>
          <button
            type="button"
            onClick={onSampleDump}
            className="rounded-md px-2 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
          >
            {t.sampleDump}
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={!value}
            className="rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            {t.clear}
          </button>
        </div>
      </div>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t.placeholder}
        spellCheck={false}
        className="min-h-[240px] flex-1 resize-none bg-transparent p-4 font-mono text-xs leading-relaxed text-zinc-800 outline-none placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-600"
      />
    </section>
  )
}
