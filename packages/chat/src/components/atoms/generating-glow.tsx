import { cn } from "@aleeforoughi/feather-react"

/**
 * Work being made: a soft glow that drifts slowly across its parent (which should be `relative` and clip its corners). One seamless
 * loop from the theme's durations; still under reduced motion. Decorative.
 */
export function GeneratingGlow({ className }: { className?: string }) {
  return <span data-slot="chat-generating" aria-hidden="true" className={cn("pointer-events-none absolute inset-0 rounded-[inherit] chat-generating", className)} />
}
