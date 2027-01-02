import { observeCursor } from "./cursor-guide"
import { observeTilt } from "./tilt"
import { observeGestures } from "./gestures"
import { observeLayout } from "./adaptive-layout"
import { followPrimary } from "./primary-action"
import { observeTextRows } from "./text-rows"
import { FillLight } from "./fill-light"
import * as React from "react"
import { directionOf, localeAttributes } from "@aleeforoughi/feather-direction"
import { DirectionProvider } from "@base-ui/react/direction-provider"

const PortalContainerContext = React.createContext<HTMLElement | null | undefined>(undefined)

/**
 * Where Feather's popups (select, menus, popover, tooltip, dialog, sheet, navigation menu) portal to. Without a provider
 * it is `undefined`, which keeps Base UI's default (document.body). A host that renders Feather inside a page it does
 * not own passes its own element, so the popups stay inside the styles it scoped.
 */
function FeatherPortalProvider({ container, children }: { container: HTMLElement | null | undefined; children: React.ReactNode }) {
  React.useEffect(() => followPrimary(container?.ownerDocument ?? document), [container])
  React.useEffect(() => observeTextRows(container?.ownerDocument ?? document), [container])
  React.useEffect(() => observeLayout(container?.ownerDocument ?? document), [container])
  React.useEffect(() => observeGestures(container?.ownerDocument ?? document), [container])
  React.useEffect(() => observeTilt(container?.ownerDocument ?? document), [container])
  React.useEffect(() => observeCursor(container?.ownerDocument ?? document), [container])
  return <PortalContainerContext.Provider value={container}><FillLight />{children}</PortalContainerContext.Provider>
}

/** The portal container to pass as `container` to a Base UI Portal. `undefined` means the default. */
function usePortalContainer(): HTMLElement | null | undefined {
  return React.useContext(PortalContainerContext)
}

const LocaleContext = React.createContext<string | undefined>(undefined)

/**
 * The language of what is inside, for the parts that do not read it from the page: which way menus open and arrow keys
 * move, and the popups, which are drawn elsewhere in the document. The element itself takes `localeAttributes`.
 */
function LocaleProvider({ locale, children }: { locale: string; children: React.ReactNode }) {
  return (
    <LocaleContext.Provider value={locale}>
      <DirectionProvider direction={directionOf(locale)}>{children}</DirectionProvider>
    </LocaleContext.Provider>
  )
}

/** What every popup's Portal takes: its container, and the language of the place it was opened from. */
function usePortalProps() {
  const container = usePortalContainer()
  const locale = React.useContext(LocaleContext)
  return { container, ...(locale === undefined ? {} : localeAttributes(locale)) }
}

export { FeatherPortalProvider, LocaleProvider, usePortalContainer, usePortalProps }
