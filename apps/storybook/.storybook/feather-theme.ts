// Storybook's own chrome and docs pages in Feather's default theme: black, grey and white, in Outfit, with code in JetBrains Mono.
import { create } from "storybook/theming"

const SANS = '"Outfit Variable", ui-sans-serif, sans-serif'
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace'

export const featherTheme = create({
  base: "light",
  brandTitle: "Feather",
  brandImage: "./brand/feather-logo.svg",
  fontBase: SANS,
  fontCode: MONO,
  colorPrimary: "#171717",
  colorSecondary: "#171717",
  appBg: "#F7F7F7",
  appContentBg: "#FFFFFF",
  textColor: "#171717",
})
