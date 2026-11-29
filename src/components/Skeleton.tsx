import { cn } from './ui'

/** Neutral placeholder block for content that is loading. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-xl bg-sand-200/70', className)} />
}
