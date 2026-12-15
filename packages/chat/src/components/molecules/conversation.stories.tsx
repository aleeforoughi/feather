import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"
import { Check, FilePen, FileText, Search } from "lucide-react"
import { foldTurn } from "../../core/turn"
import { runningEvents, stageLabel, turnEvents } from "../../test/fixtures"
import { AttachmentTray } from "./attachment"
import { LiveCaption } from "./live-caption"
import { MessageActions } from "./message-actions"
import { MessageReactions } from "./message-reactions"
import { OwnAnswer } from "./own-answer"
import { StageRail } from "./stage-rail"
import { StepChips } from "./step-chips"
import { SuggestionChips } from "./suggestion-chips"
import { TurnProgress, TurnRecord } from "./turn-progress"
import { TypeOut } from "./type-out"
import { WaitMeter } from "./wait-meter"

const icons = { read: FileText, search: Search, edit: FilePen, check: Check }

const meta = {
  title: "Chat/Molecules/LiveCaption",
  component: LiveCaption,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "One line that says what the agent does right now: it types in, a light passes through it while the step runs, the line before it stays small, and after a while it says \"Still on it\" with the time. Announced politely, once per line." } } },
  args: { text: "Choosing the colours", seq: 2, prev: "Read the brief", running: true },
} satisfies Meta<typeof LiveCaption>

export default meta
type Story = StoryObj<typeof meta>

export const Running: Story = {}
export const Done: Story = { args: { running: false } }

const running = foldTurn(runningEvents)
const done = foldTurn(turnEvents)

/** The stage at work, a line that changes every few seconds, and its steps as activity cards. */
export const Progress: Story = { render: () => <TurnProgress turn={running} stageLabel={stageLabel} icons={icons} /> }

/** What the agent did, folded under one line so the answer stays in front. */
export const Record: Story = { render: () => <TurnRecord turn={done} stageLabel={stageLabel} icons={icons} defaultOpen /> }

/** The reply arriving at a reading pace. */
export const Typing: Story = { render: () => <p className="type-body text-fg-primary"><TypeOut text="Your landing page is ready: a header, a hero and one button to sign up." /></p> }

export const Suggestions: Story = { render: () => <SuggestionChips choices={[{ label: "Add pricing", send: "Add pricing" }, { label: "Make it darker", send: "Make it darker" }, { label: "Publish", send: "Publish" }]} onPick={fn()} /> }

export const Actions: Story = { render: () => <MessageActions text="Copied text" onRerun={fn()} /> }

export const Reactions: Story = { render: () => <MessageReactions reactions={[{ emoji: "👍", by: "person" }, { emoji: "👍", by: "agent" }, { emoji: "🎉", by: "agent" }]} onToggle={fn()} /> }

export const Attachments: Story = {
  render: () => (
    <AttachmentTray
      max={5}
      onRemove={fn()}
      items={[
        { id: "1", name: "brief.pdf", kind: "file", size: "240 KB" },
        { id: "2", name: "logo.png", kind: "image", size: "18 KB" },
        { id: "3", name: "interview.mp4", kind: "video", reading: true },
      ]}
    />
  ),
}

export const OwnWords: Story = { render: () => <OwnAnswer onSend={fn()} /> }

export const Stages: Story = {
  render: () => (
    <StageRail
      stages={[
        { id: "read", label: "Read", state: "done" },
        { id: "plan", label: "Plan", state: "done" },
        { id: "build", label: "Build", state: "active" },
        { id: "review", label: "Check", state: "pending" },
      ]}
    />
  ),
}

export const Steps: Story = { render: () => <StepChips steps={[{ key: "a", label: "Look", state: "done" }, { key: "b", label: "Voice", state: "active" }, { key: "c", label: "Film", state: "pending" }, { key: "d", label: "Music", state: "skip" }]} /> }

/** An honest wait: a moving percentage that never claims 100% early, and the time left. */
export const Wait: Story = { render: () => <WaitMeter label="Making the video" estimate={90} /> }
export const WaitLonger: Story = { render: () => <WaitMeter label="Making the video" estimate={10} share={0.97} /> }
