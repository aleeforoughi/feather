"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { motion, type HTMLMotionProps } from "motion/react"
import { cn } from "../../lib/cn"
import { pressMotion, errorMotion } from "../../lib/micro"
import { themeMotion, themeSpring, toggleTransition, useThemeMotion } from "../../lib/motion"

/** How far the thumb travels, in px: the track's width less its own. */
const TRAVEL = { default: 16, sm: 16 } as const

// The track is 40 x 24px (32 x 16px small). The thumb is as tall as the track, with a 2px ring in the track's colour,
// so every measurement is on the 8px grid. Right to left, the thumb is mirrored, which turns its travel around. The hit area reaches 48 x 48px through the ::after of `hit-area`. The thumb's travel is the `switch` role: on the
// one curve, or a spring with a slight overshoot in a brand that turns overshoot on (section 10, "Micro-motion"). It is
// interruptible: a second toggle mid-travel reverses from where the thumb is. The theme is read as the thumb renders for a
// change, so a theme applied after mount (or switched live) is the one the travel follows.
function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  const { reduced } = useThemeMotion("switch")
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch hit-area focus-control inline-flex shrink-0 items-center rounded-full motion-switch aria-invalid:bg-destructive data-[size=default]:h-6 data-[size=default]:w-10 data-[size=sm]:h-4 data-[size=sm]:w-8 data-checked:bg-primary data-unchecked:bg-line-primary data-disabled:cursor-not-allowed data-disabled:opacity-disabled",
        pressMotion,
        errorMotion,
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block rtl:-scale-x-100 rounded-full bg-surface-base motion-switch-tone ring-2 ring-line-primary ring-inset group-data-invalid/switch:ring-destructive group-aria-invalid/switch:ring-destructive data-checked:ring-primary group-data-[size=default]/switch:size-6 group-data-[size=sm]/switch:size-4 data-checked:bg-primary-foreground"
        render={(thumbProps, state) => (
          <motion.span
            {...(thumbProps as HTMLMotionProps<"span">)}
            initial={false}
            animate={{ x: state.checked ? TRAVEL[size] : 0 }}
            transition={toggleTransition({ ...themeMotion("switch"), reduced }, reduced ? { overshoot: false, bounce: 0 } : themeSpring())}
          />
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
