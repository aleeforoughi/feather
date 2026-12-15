import type { Meta, StoryObj } from "@storybook/react-vite"
import { Hourglass, MessageCircleQuestion, Sparkles } from "lucide-react"
import { BoardPort, ToneMark } from "./board-marks"
import { GeneratingGlow } from "./generating-glow"
import { HonestPercent } from "./honest-percent"
import { IconChip } from "./icon-chip"
import { NeedsBadge } from "./needs-badge"
import { StateMark } from "./state-mark"

const meta = {
  title: "Chat/Atoms/IconChip",
  component: IconChip,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "A widget's icon in a soft square: neutral, or in the agent's colour when the widget waits for the person (attention) or shows live work." } } },
  args: { icon: Sparkles },
} satisfies Meta<typeof IconChip>

export default meta
type Story = StoryObj<typeof meta>

export const Neutral: Story = {}
export const Attention: Story = { args: { icon: MessageCircleQuestion, tone: "attention" } }
export const Live: Story = { args: { icon: Hourglass, tone: "live" } }

/** "Needs your answer": breathes gently; a dot on a phone, its words kept for screen readers. */
export const Needs: Story = { render: () => <NeedsBadge /> }

/** Where a step stands. */
export const StateMarks: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {(["done", "active", "pending", "blocked", "skip"] as const).map((s) => (
        <span key={s} className="flex items-center gap-2 type-caption text-fg-secondary">
          <StateMark state={s} />
          {s}
        </span>
      ))}
    </div>
  ),
}

/** A percentage that moves without jumping: two decimals, tabular figures. */
export const Percent: Story = { render: () => <p className="type-body text-fg-primary"><HonestPercent value={86.56} /> · <HonestPercent value={0} done /></p> }

/** Work being made: the glow drifting across a tile (still under reduced motion). */
export const Generating: Story = { render: () => <div className="relative h-24 w-48 overflow-hidden rounded-card bg-surface-subtle"><GeneratingGlow /></div> }

/** An item's identity tone on its ports and its mark. */
export const Ports: Story = {
  render: () => (
    <div className="flex gap-8">
      {[1, 2, 3, 4, 5, 6].map((t) => (
        <div key={t} data-tone={t} className="relative flex h-16 w-24 items-center justify-center rounded-card border border-line-secondary bg-surface-raised">
          <BoardPort side="start" />
          <ToneMark />
          <BoardPort side="end" />
        </div>
      ))}
    </div>
  ),
}
