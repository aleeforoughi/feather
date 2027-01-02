import type { ComponentProps } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { ArrowRightIcon, CheckIcon, Loader2Icon, Trash2Icon, XIcon, type LucideIcon } from "lucide-react"
import { cn } from "../../lib/cn"
import { FillLight } from "../../lib/fill-light"
import { Icon } from "./icon"

// The control frame (docs/visual-system.md section 3): the height, padding, icon slot and gap come from the density.
// A pinned size sets data-density on the button itself, so its own frame resolves onto tight (xs, sm) or spacious (lg).
// An icon-only size is the square of the same height. The hit area reaches 48 x 48px through an invisible ::after.
// Only the primary and the destructive act are filled at rest; every other variant fills on hover (docs/mindset.md).
// Micro-motion (section 10): the press scales in over `micro` and releases over `hover`; while loading, the label and its
// icons fade to transparent (the box keeps its size) and a spinner in the variant's foreground fades in over them.
const buttonVariants = cva(
  "group/button hit-area inline-flex shrink-0 items-center justify-center gap-2 rounded-control border border-transparent bg-clip-padding type-label whitespace-nowrap focus-control motion-hover select-none not-disabled:not-aria-busy:active:not-aria-[haspopup]:press active:motion-press aria-busy:cursor-progress data-loading:text-transparent disabled:cursor-not-allowed disabled:opacity-disabled aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon-slot",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground not-disabled:hover:bg-primary/80",
        outline:
          "border-line-primary text-fg-primary not-disabled:hover:bg-surface-hover aria-expanded:bg-surface-hover",
        secondary:
          "border-line-secondary text-secondary-foreground not-disabled:hover:bg-secondary aria-expanded:bg-secondary",
        ghost:
          "text-fg-primary not-disabled:hover:bg-surface-hover aria-expanded:bg-surface-hover",
        destructive:
          "bg-destructive-muted text-destructive not-disabled:hover:bg-destructive-muted-hover",
        link: "text-primary underline-offset-4 not-disabled:hover:underline",
      },
      size: {
        default: "h-control px-control label-centred",
        xs: "h-control px-control label-centred",
        sm: "h-control px-control label-centred",
        lg: "h-control px-control label-centred",
        icon: "size-control p-0",
        "icon-xs": "size-control p-0",
        "icon-sm": "size-control p-0",
        "icon-lg": "size-control p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/** The spinner's colour per variant: the foreground the label had, since the label itself goes transparent. */
const SPINNER_TONE: Record<string, string> = {
  default: "text-primary-foreground",
  outline: "text-fg-primary",
  secondary: "text-secondary-foreground",
  ghost: "text-fg-primary",
  destructive: "text-destructive",
  link: "text-primary",
}

/**
 * The semantic density a size pins: xs and sm are tight, lg is spacious, and `icon` is the default 48px square (the visual audit's
 * SIZE_HEIGHT pins it there). `default` follows the surrounding density.
 */
const SIZE_DENSITY: Record<string, "tight" | "default" | "spacious" | undefined> = {
  xs: "tight",
  sm: "tight",
  lg: "spacious",
  "icon-xs": "tight",
  "icon-sm": "tight",
  "icon-lg": "spacious",
}

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  actionIcon,
  disabled,
  focusableWhenDisabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Work is under way: `aria-busy`, presses ignored, still focusable, the size kept, a spinner over the label. */
    loading?: boolean
    /** Choose an action glyph for a translated or specialized label. */
    actionIcon?: LucideIcon
  }) {
  const busy = loading && !disabled
  const glyph = actionIcon ?? (typeof children === "string" && !size?.startsWith("icon")
    ? variant === "destructive" ? Trash2Icon
      : /^(cancel|dismiss|close)$/i.test(children.trim()) ? XIcon
      : /^(save|confirm|approve|accept|done)/i.test(children.trim()) ? CheckIcon
      : ArrowRightIcon
    : null)
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant ?? "default"}
      data-size={size ?? "default"}
      data-density={SIZE_DENSITY[size ?? "default"]}
      data-loading={busy || undefined}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      focusableWhenDisabled={busy || focusableWhenDisabled}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {glyph && <Icon icon={glyph} aria-hidden="true" />}
      {children}
      {(variant ?? "default") === "default" && <FillLight />}
      {busy && (
        <span
          data-slot="button-spinner"
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 grid place-items-center motion-state starting:opacity-0", SPINNER_TONE[variant ?? "default"])}
        >
          <Icon icon={Loader2Icon} className="animate-spin" />
        </span>
      )}
    </ButtonPrimitive>
  )
}

/** Native behavior for custom interaction regions such as a media thumbnail.
 * Standalone labeled actions opt into the same insets via data-feather-label. */
function ButtonSurface({ type = "button", ...props }: ComponentProps<"button">) {
  return <button type={type} data-slot="button-surface" {...props} />
}

export { Button, ButtonSurface, buttonVariants }
