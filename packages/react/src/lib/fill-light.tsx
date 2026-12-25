"use client"

import * as React from "react"
import { fillGlide } from "@aleeforoughi/feather-expression/core"

/** Keeps the page's moving light on while a primary fill is mounted (a gradient primary, docs/visual-system.md section 5).
 * It draws nothing, so a component that server components render can hold it. */
export function FillLight() {
  React.useEffect(() => fillGlide(), [])
  return null
}
