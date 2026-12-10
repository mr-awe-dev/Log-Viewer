import type { Lang } from '../i18n'
import { strings } from '../i18n'
import type { ErrorGroup } from '../lib/analyze'

interface ErrorGroupsPanelProps {
  lang: Lang
  groups: ErrorGroup[]
  onSelect: (id: string) => void
}

export function ErrorGroupsPanel({ lang, groups, onSelect }: ErrorGroupsPanelProps) {
  const t = strings[lang]
  if (groups.length === 0) return null
  return (
    <details className="border-b border-zinc-200 dark:border-zinc-800">
      <summary className="cursor-pointer select-none px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800/50">
        {t.errorGroups} ({groups.length})
      </summary>
      <ul className="max-h-48 divide-y divide-zinc-100 overflow-auto dark:divide-zinc-800">
        {groups.map((group) => (
          <li key={group.message}>
            <button
              type="button"
              onClick={() => onSelect(group.firstId)}
              className="flex w-full items-center gap-2 px-4 py-1.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
            >
              <span className="w-9 shrink-0 rounded bg-rose-50 px-1 py-0.5 text-center font-mono text-[10px] font-semibold text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                ×{group.count}
              </span>
              <span
                className={
                  group.level === 'WARN'
                    ? 'shrink-0 text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400'
                    : 'shrink-0 text-[10px] font-semibold uppercase text-rose-600 dark:text-rose-400'
                }
              >
                {group.level}
              </span>
              <span
                className="truncate font-mono text-[11px] text-zinc-700 dark:text-zinc-200"
                title={group.message}
              >
                {group.message}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
