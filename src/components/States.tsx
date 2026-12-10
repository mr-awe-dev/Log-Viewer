interface EmptyStateProps {
  title: string
  hint: string
}

export function EmptyState({ title, hint }: EmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1 p-8 text-center">
      <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">{title}</p>
      <p className="text-xs text-zinc-400 dark:text-zinc-500">{hint}</p>
    </div>
  )
}

interface ErrorStateProps {
  title: string
  message: string
}

export function ErrorState({ title, message }: ErrorStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{title}</p>
      <p className="max-w-md break-words font-mono text-xs text-zinc-500 dark:text-zinc-400">{message}</p>
    </div>
  )
}
