"use client"
import { useId } from "react"
import {
  Label,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Textarea,
} from "../../index"

export type MediaOption = { value: string; label: string; note?: string }

export function MediaChoice({
  label,
  options,
  value,
  choose,
  disabled,
}: {
  label: string
  options: MediaOption[]
  value: string
  choose: (next: string) => void
  disabled?: boolean
}) {
  const id = useId()
  const current = options.find((item) => item.value === value)
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value}
        items={options}
        disabled={disabled}
        onValueChange={(x) => {
          if (x != null) choose(x)
        }}
      >
        <SelectTrigger id={id} aria-label={label} className="w-full min-w-0">
          <SelectValue className="min-w-0">
            <bdi className="truncate">{current?.label}</bdi>
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="w-(--anchor-width)">
          {options.map((o) => (
            <SelectItem
              key={o.value}
              value={o.value}
              className="h-auto py-2 [&_[data-slot=select-item-text]]:min-w-0 [&_[data-slot=select-item-text]]:shrink [&_[data-slot=select-item-text]]:whitespace-normal"
            >
              <span className="flex min-w-0 flex-col text-start">
                <bdi className="break-words">{o.label}</bdi>
                {o.note && (
                  <span className="type-caption text-fg-secondary">
                    {o.note}
                  </span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {current?.note && (
        <p role="status" className="type-caption text-fg-secondary">
          {current.note}
        </p>
      )}
    </div>
  )
}

export function MediaPrompt({
  label,
  placeholder,
  value,
  change,
  disabled,
}: {
  label: string
  placeholder: string
  value: string
  change: (next: string) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        dir="auto"
        rows={2}
        maxLength={2000}
        value={value}
        onChange={(e) => change(e.currentTarget.value)}
        disabled={disabled}
        placeholder={placeholder}
        className="max-h-40 resize-y overflow-auto"
      />
    </div>
  )
}
