"use client"

import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import { cn } from "../../lib/cn"

/**
 * How the bar shows: "always" (the default), or "quiet": hidden until the area is hovered or scrolled, so long content (a
 * conversation, a rail) reads without a bar beside it. The bar's lane is kept either way, so nothing shifts when it shows.
 */
type ScrollbarMode = "always" | "quiet"

function ScrollArea({
  className,
  children,
  scrollbar = "always",
  ...props
}: ScrollAreaPrimitive.Root.Props & { scrollbar?: ScrollbarMode }) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      data-variant={scrollbar}
      className={cn("group/scroll-area relative", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="motion-focus size-full rounded-[inherit]"
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "motion-state flex touch-none p-1 select-none group-data-[variant=quiet]/scroll-area:opacity-0 group-data-[variant=quiet]/scroll-area:data-hovering:opacity-100 group-data-[variant=quiet]/scroll-area:data-scrolling:opacity-100 data-horizontal:h-4 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-4 data-vertical:border-l data-vertical:border-l-transparent",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-line-primary"
      />
    </ScrollAreaPrimitive.Scrollbar>
  )
}

export { ScrollArea, ScrollBar }
