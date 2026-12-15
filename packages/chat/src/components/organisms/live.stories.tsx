import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@aleeforoughi/feather-react"
import { MapPin, User } from "lucide-react"
import { applyWrites, type BoardData } from "../../core/board"
import { board, boardWrites } from "../../test/fixtures"
import { LiveCaption } from "../molecules/live-caption"
import { StageRail } from "../molecules/stage-rail"
import { CheckOverlay } from "./check-overlay"
import { LiveBoard } from "./live-board"
import { LiveCard, LiveFullscreen } from "./live-card"
import { LiveWorkspace, type Artboard } from "./live-workspace"

function Page({ tone }: { tone: string }) {
  return (
    <div className="flex size-full flex-col gap-4 p-6">
      <div className={`h-8 w-32 rounded-control ${tone}`} />
      <div className="h-4 w-3/4 rounded-full bg-surface-hover" />
      <div className="h-4 w-1/2 rounded-full bg-surface-hover" />
      <div className="mt-auto h-10 w-40 rounded-control bg-primary" />
    </div>
  )
}

const artboards: Artboard[] = [
  { id: "home", label: "Home · Desktop", rect: { x: 0, y: 0, w: 1280, h: 800 }, content: <Page tone="bg-chart-1" /> },
  { id: "phone", label: "Home · Phone", rect: { x: 1360, y: 0, w: 390, h: 800 }, content: <Page tone="bg-chart-2" /> },
  { id: "about", label: "About", rect: { x: 0, y: 880, w: 1280, h: 800 }, content: <Page tone="bg-chart-3" /> },
]

const meta = {
  title: "Chat/Organisms/LiveWorkspace",
  component: LiveWorkspace,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", docs: { description: { component: "The live design surface: artboards on a dot-grid canvas under a camera that follows the agent's board until the person pans or zooms (drag, wheel, pinch, the toolbar). Fit shows everything; Follow hands the camera back." } } },
  args: { artboards, focus: "home", cursor: { at: { x: 220, y: 120 }, click: 1, note: "Drawing the header" }, selection: { x: 24, y: 24, w: 128, h: 32 } },
  decorators: [(Story) => <div className="h-dvh min-h-96 w-full">{Story()}</div>],
} satisfies Meta<typeof LiveWorkspace>

export default meta
type Story = StoryObj<typeof meta>

export const Following: Story = {}
export const Free: Story = { args: { defaultFollow: false, cursor: null, selection: null } }

/** Press Next: the camera glides to the next board and the cursor follows the work. */
export const Moving: Story = {
  render: function Moving(args) {
    const [i, setI] = React.useState(0)
    const focus = artboards[i % artboards.length]!.id
    return (
      <div className="relative size-full">
        <LiveWorkspace {...args} focus={focus} cursor={{ at: { x: 200, y: 140 }, click: i, note: "Working here" }} />
        <Button className="absolute start-3 top-3" onClick={() => setI((n) => n + 1)}>Next board</Button>
      </div>
    )
  },
}

/** The agent checks its work where the person can see it. */
export const Checking: Story = { args: { cursor: null, selection: null, overlay: <CheckOverlay state="scanning" /> } }
export const Found: Story = {
  args: {
    cursor: null,
    selection: null,
    overlay: <CheckOverlay state="found" k={0.4} issues={[{ n: 1, label: "Button too close to the edge", rect: { x: 24, y: 700, w: 200, h: 60 } }, { n: 2, label: "Low contrast title", rect: { x: 24, y: 20, w: 160, h: 48 } }]} />,
  },
}

/** The live card in the conversation: it opens when something moves and folds to a still when nothing has for a while. */
export const Card: Story = {
  parameters: { layout: "padded" },
  render: function Card() {
    const [movement, setMovement] = React.useState(1)
    const [full, setFull] = React.useState(false)
    const status = <LiveCaption text="Drawing the header" seq={movement} running />
    return (
      <div className="flex max-w-3xl flex-col gap-4">
        <Button className="w-fit" onClick={() => setMovement((m) => m + 1)}>Move</Button>
        <LiveCard title="Landing page" movement={movement} status={status} onFullscreen={() => setFull(true)} still={<Page tone="bg-chart-1" />}>
          <LiveWorkspace artboards={artboards} focus="home" />
        </LiveCard>
        <LiveFullscreen open={full} onOpenChange={setFull} title="Landing page" aside={<StageRail stages={[{ id: "a", label: "Plan", state: "done" }, { id: "b", label: "Build", state: "active" }, { id: "c", label: "Check", state: "pending" }]} />}>
          <LiveWorkspace artboards={artboards} focus="home" />
        </LiveFullscreen>
      </div>
    )
  },
}

const icons = { person: User, place: MapPin }

/** The live film board, playing the agent's work as a person would: cards appear, titles and fields type, lists grow. */
export const Board: Story = { render: () => <LiveBoard data={board} writes={boardWrites} icons={icons} /> }
/** The stored board at once (history). */
export const BoardStill: Story = { render: () => <LiveBoard data={board} writes={boardWrites} icons={icons} play={false} /> }

/** The board grows as writes stream in. */
export const BoardStreaming: Story = {
  render: function Streaming() {
    const [data, setData] = React.useState<BoardData>({ pages: board.pages, groups: board.groups, nodes: [] })
    const [n, setN] = React.useState(0)
    const writes = [
      ...boardWrites,
      { node: "mara", op: "update" as const, page: "cast", fields: { traits: ["Patient", "Stubborn", "Funny when tired"] } },
      { node: "ilan", op: "update" as const, page: "cast", links: ["mara"], fields: { role: "Her brother, who stays" } },
    ]
    return (
      <div className="flex size-full flex-col gap-2">
        <Button className="m-3 w-fit" disabled={n >= writes.length} onClick={() => (setData((d) => applyWrites(d, [writes[n]!])), setN(n + 1))}>Next write</Button>
        <LiveBoard data={data} writes={writes.slice(0, n)} icons={icons} />
      </div>
    )
  },
}
