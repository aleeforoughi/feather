import type { LucideIcon, LucideProps } from "lucide-react"
import { cn } from "../../lib/cn"
import { iconName, opticalFor, opticalViewBox } from "../../lib/optical"

/** The icon sizes (docs/visual-system.md section 2). "slot" follows the density: --icon-slot (16 or 24px). */
export type IconSize = 16 | 24 | 32 | "slot"

export interface IconProps extends Omit<LucideProps, "size" | "width" | "height" | "viewBox" | "ref"> {
  /** The lucide icon to draw, for example `PlayIcon`. */
  icon: LucideIcon
  /** A fixed slot, or "slot" (the default) for the density's icon slot. */
  size?: IconSize
}

/** Glyphs that point along the line (next, back, reply, send) or draw its start: they turn with the reading direction.
 * Ones with figures or marks to read (a numbered list, a ticked list) and playback controls stay as they are. */
export const POINTS = /^(?:(?:(?:circle|square)-)?(?:chevrons?|arrow|move|corner)-(?:[a-z]+-)*(?:left|right)(?:-[a-z-]+)?|panels?-(?:left|right)(?:-[a-z-]+)?|(?:message-(?:square|circle)-)?reply(?:-all)?|forward|(?:undo|redo)(?:-2|-dot)?|log-(?:in|out)|send(?:-horizontal)?|list|list-(?:tree|collapse|indent-(?:increase|decrease))|text|text-(?:quote|align-(?:start|end)))$/

/**
 * Draws a lucide icon in a square slot and applies the optical registry (src/lib/optical.ts). The outer box is exactly the
 * slot, so it stays on whole pixels; the calibration moves the glyph inside it. Icons in components render through this,
 * never as a bare lucide component with size classes.
 */
function Icon({ icon: Glyph, size = "slot", className, ...props }: IconProps) {
  const name = iconName(Glyph.displayName)
  const optical = opticalFor(name, size === "slot" ? 24 : size)
  const corrected = optical.scale !== 1 || optical.dx !== 0 || optical.dy !== 0
  return (
    <Glyph
      data-slot="icon"
      data-variant={String(size)}
      {...props}
      {...(size === "slot" ? {} : { width: size, height: size })}
      {...(corrected ? { viewBox: opticalViewBox(optical) } : {})}
      className={cn("shrink-0", size === "slot" && "size-icon-slot", name && POINTS.test(name) && "rtl:-scale-x-100", className)}
    />
  )
}

export { Icon }
