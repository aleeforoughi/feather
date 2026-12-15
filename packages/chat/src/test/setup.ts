// jsdom lacks a few browser APIs Feather's components touch; stub them so tests see real behavior, not missing APIs.
import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

afterEach(() => cleanup())

if (typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({ matches: false, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }),
  })
}
if (!("ResizeObserver" in window)) {
  Object.defineProperty(window, "ResizeObserver", { writable: true, value: class { observe() {} unobserve() {} disconnect() {} } })
}
if (!("getAnimations" in Element.prototype)) {
  Object.defineProperty(Element.prototype, "getAnimations", { writable: true, value: () => [] })
}
if (!("CSS" in window) || typeof (window as { CSS?: { escape?: unknown } }).CSS?.escape !== "function") {
  Object.defineProperty(window, "CSS", { writable: true, value: { ...(window as { CSS?: object }).CSS, escape: (s: string) => s.replace(/["\\]/g, "\\$&") } })
}
if (typeof Element.prototype.scrollIntoView !== "function") {
  Object.defineProperty(Element.prototype, "scrollIntoView", { writable: true, value: () => {} })
}
