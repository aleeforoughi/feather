import * as React from "react"
import { directionOf, localeAttributes } from "@aleeforoughi/feather-direction"
import { DirectionProvider } from "@base-ui/react/direction-provider"
import { cn } from "../../lib/cn"

export interface LocaleProps extends Omit<React.ComponentProps<"div">, "lang" | "dir"> {
  /** The language of what is inside, as a BCP 47 tag: "fa-IR", "ar-AE", "en-US". */
  locale: string
}

/**
 * Sets everything inside in one language: which way it runs, the letter spacing, line heights and face its script needs,
 * and which way menus open and arrow keys move. Use it around an app, or around a passage in another language.
 */
function Locale({ locale, className, ...props }: LocaleProps) {
  return (
    <DirectionProvider direction={directionOf(locale)}>
      <div data-slot="locale" {...localeAttributes(locale)} className={cn("font-sans", className)} {...props} />
    </DirectionProvider>
  )
}

export { DirectionProvider, Locale }
