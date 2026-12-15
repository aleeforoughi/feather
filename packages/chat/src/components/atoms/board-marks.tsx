import { cn } from "@aleeforoughi/feather-react"

/**
 * Where something flows in or out of a board card: a ring on the card's edge in the colour of what flows (the item's identity
 * tone, from the nearest `data-tone`). Decorative: the links are also named on the card.
 */
export function BoardPort({ side, className }: { side: "start" | "end"; className?: string }) {
  return (
    <span
      data-slot="chat-port"
      data-variant={side}
      aria-hidden="true"
      className={cn("absolute top-1/2 flex size-4 -translate-y-1/2 items-center justify-center rounded-full border border-chat-id bg-chat-node", side === "start" ? "start-0 -translate-x-1/2 rtl:translate-x-1/2" : "end-0 translate-x-1/2 rtl:-translate-x-1/2", className)}
    >
      <span data-slot="chat-port-core" className="size-2 rounded-full bg-chat-id" />
    </span>
  )
}

/** An item's identity tone as a small square, beside its name wherever it shows. */
export function ToneMark({ className }: { className?: string }) {
  return <span data-slot="chat-tone-mark" aria-hidden="true" className={cn("inline-block size-2 shrink-0 rounded-full bg-chat-id", className)} />
}
