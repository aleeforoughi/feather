import type { Meta, StoryObj } from "@storybook/react-vite"
import type { BrandTokens } from "@aleeforoughi/feather-tokens"
import { FeatherPage } from "../render"
import { validatePage } from "../core/validate"
import kiln from "../../../../conformance/compose/valid/cinematic-kiln.page.json"
import halcyon from "../../../../conformance/compose/valid/sheet-halcyon-a.page.json"
import saltline from "../../../../conformance/compose/valid/kit-saltline-a.page.json"
import ombre from "../../../../conformance/compose/valid/sheet-ombre-a.page.json"

// Composed pages (feather.compose/0): real pilot sheets written by a design studio's writer, and a cinematic page that
// uses every kind once. The assets are the fixtures' own; a scene keeps its poster in a story (deterministic).
// A root path (media is a path or an https URL): the bundler's URL for the file, without its origin.
const asset = (file: string) => new URL(`../../../../conformance/compose/assets/${file}`, import.meta.url).pathname

/** A fixture with its asset paths resolved for the browser, its scenes on their poster. */
function prepare(doc: unknown): Record<string, unknown> {
  const text = JSON.stringify(doc)
    .replace(/"\.\.\/assets\/([\w.-]+)"/g, (_, f: string) => JSON.stringify(asset(f)))
    .replace(/"kind":"scene","type":"shader"/g, '"kind":"scene","quality":"poster","type":"shader"')
  return JSON.parse(text) as Record<string, unknown>
}

function Page({ doc }: { doc: unknown }) {
  const r = validatePage(prepare(doc))
  if (!r.ok) throw new Error(r.issues.map((i) => `${i.path} ${i.code}: ${i.message}`).join("\n"))
  return <FeatherPage page={r.page} tokens={r.page.brand as unknown as BrandTokens} />
}

const meta = {
  title: "Pages/Compose",
  parameters: {
    layout: "fullscreen",
    docs: { description: { component: "Sections composed from Feather's atoms and molecules (docs/compose.md): the writer's own layouts and components, rendered on the brand's tokens with the floors kept." } },
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Cinematic: Story = { render: () => <Page doc={kiln} /> }
export const PilotSheetWithPicture: Story = { render: () => <Page doc={halcyon} /> }
export const PilotSheetOnDark: Story = { render: () => <Page doc={ombre} /> }
export const KitWithoutPicture: Story = { render: () => <Page doc={saltline} /> }
