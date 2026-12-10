import type { Lang } from '../i18n'
import { strings } from '../i18n'

interface HeaderProps {
  lang: Lang
  theme: 'light' | 'dark'
  showInput: boolean
  onToggleLang: () => void
  onToggleTheme: () => void
  onToggleInput: () => void
}

export function Header({ lang, theme, showInput, onToggleLang, onToggleTheme, onToggleInput }: HeaderProps) {
  const t = strings[lang]
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80 sm:px-6">
      <div>
        <h1 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{t.title}</h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.subtitle}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleInput}
          aria-pressed={showInput}
          aria-label={t.panelLog}
          className={
            showInput
              ? 'rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
              : 'rounded-md border border-zinc-200 bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'
          }
        >
          {t.panelLog}
        </button>
        <button
          type="button"
          onClick={onToggleLang}
          aria-label={`${t.lang}: ${lang.toUpperCase()}`}
          className="rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {lang.toUpperCase()}
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={t.theme}
          className="rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </header>
  )
}
