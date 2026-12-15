import * as React from "react"
import { ImagePlus, ListChecks, Sparkles } from "lucide-react"
import { Button, Icon, Textarea, cn } from "@aleeforoughi/feather-react"
import type { Choice } from "../../core/turn"
import { useChat } from "../../context"
import { OwnAnswer } from "../molecules/own-answer"
import { WidgetActions, WidgetCard } from "../molecules/widget-card"

export type NextStepKind = "text" | "choices" | "image" | "approve"

export interface NextStepCardProps {
  /** Which step of how many ("Step 2 of 5"). */
  step: number
  of: number
  /** What is asked, in plain words. */
  title: string
  /** Why it is asked, or what it is for. */
  lead?: string
  kind: NextStepKind
  /** For "choices". */
  choices?: readonly Choice[]
  /** For "text": the value so far. */
  defaultValue?: string
  /** For "image": the picture already chosen. */
  image?: string
  /** Saved: the text, a choice's `send`, or "approve". */
  onSave?: (value: string) => void
  /** For "image": the person chose a file. */
  onFile?: (file: File) => void
  onSkip?: () => void
  /** The agent fills it in for the person. */
  onSuggest?: () => void
  saving?: boolean
  className?: string
}

/**
 * One thing at a time: the step a guided flow needs from the person now, with where it stands ("Step 2 of 5"), one field
 * of the right kind (words, a choice, a picture, an approval), Save and next, and the ways out (Skip for now, Suggest it
 * for me). The flow's order and storage are the host's.
 */
export function NextStepCard({ step, of, title, lead, kind, choices = [], defaultValue = "", image, onSave, onFile, onSkip, onSuggest, saving = false, className }: NextStepCardProps) {
  const { words } = useChat()
  const n = words.next
  const [text, setText] = React.useState(defaultValue)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [over, setOver] = React.useState(false)
  const take = (f?: File | null) => {
    if (f) onFile?.(f)
  }
  const ways = (
    <div data-slot="chat-next-ways" className="flex flex-wrap gap-2">
      {onSuggest ? (
        <Button variant="ghost" onClick={onSuggest} data-slot="chat-next-suggest">
          <Icon icon={Sparkles} size={16} />
          {n.suggest}
        </Button>
      ) : null}
      {onSkip ? (
        <Button variant="ghost" onClick={onSkip} data-slot="chat-next-skip">
          {n.skip}
        </Button>
      ) : null}
    </div>
  )
  const save =
    kind === "approve" ? (
      <WidgetActions>
        <Button onClick={() => onSave?.("approve")} loading={saving} data-slot="chat-next-approve" className="w-full">{n.approve}</Button>
        <Button variant="secondary" onClick={onSkip} data-slot="chat-next-later" className="w-full">{n.later}</Button>
      </WidgetActions>
    ) : kind === "choices" ? (
      <WidgetActions>
        {choices.map((c) => (
          <Button key={c.send} variant="secondary" onClick={() => onSave?.(c.send)} data-slot="chat-next-choice" className="w-full">{c.label}</Button>
        ))}
      </WidgetActions>
    ) : (
      <WidgetActions>
        <Button onClick={() => onSave?.(kind === "text" ? text.trim() : (image ?? ""))} disabled={kind === "text" ? !text.trim() : !image} loading={saving} data-slot="chat-next-save" className="w-full">
          {saving ? n.saving : n.save}
        </Button>
      </WidgetActions>
    )
  return (
    <WidgetCard icon={ListChecks} title={n.title} needs lead={lead} className={className} actions={save}>
      <div data-slot="chat-next-head" className="flex flex-col gap-1">
        <p data-slot="chat-next-step" className="type-caption text-fg-secondary tabular-nums">{n.step(step, of)}</p>
        <p data-slot="chat-next-title" className="type-body font-medium text-fg-primary">{title}</p>
      </div>
      {kind === "text" ? <Textarea value={text} onChange={(e) => setText(e.target.value)} aria-label={title} data-slot="chat-next-text" className="max-h-(--chat-composer-max)" /> : null}
      {kind === "image" ? (
        <button
          type="button"
          data-slot="chat-next-drop"
          data-variant={over ? "over" : image ? "chosen" : "empty"}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            take(e.dataTransfer.files[0])
          }}
          className={cn("flex min-h-32 flex-col items-center justify-center gap-2 overflow-hidden rounded-control border border-dashed type-body-sm text-fg-secondary motion-hover", over ? "border-chat-agent bg-chat-agent-soft" : "border-line-primary hover:bg-surface-hover")}
        >
          {image ? (
            <img data-slot="chat-next-image" src={image} alt="" className="max-h-(--chat-still-max) w-full object-contain" />
          ) : (
            <>
              <Icon icon={ImagePlus} size={24} />
              <span data-slot="chat-next-drop-label">{n.addPhoto}</span>
              <span data-slot="chat-next-drop-hint" className="type-caption text-fg-secondary">{n.drop}</span>
            </>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => take(e.target.files?.[0])} />
        </button>
      ) : null}
      {kind === "choices" && onSave ? <OwnAnswer onSend={onSave} className="order-last" /> : null}
      {onSuggest || onSkip ? ways : null}
    </WidgetCard>
  )
}
