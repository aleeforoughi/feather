import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@aleeforoughi/feather-react"
import { AgentCursor, ClickRipple, SelectionFrame } from "./agent-cursor"

const meta = {
  title: "Chat/Atoms/AgentCursor",
  component: AgentCursor,
  tags: ["autodocs"],
  parameters: { layout: "padded", docs: { description: { component: "The agent's cursor, like a collaborator's: a curved, eased glide on the theme's curve to where the latest real event points, a click ring on arrival, and a name tag in the agent's colour. It moves at once and never clicks under reduced motion." } } },
  args: { to: { x: 120, y: 60 }, click: 1, note: "Drawing the header" },
  decorators: [(Story) => <div className="relative h-64 w-full rounded-card bg-surface-subtle">{Story()}</div>],
} satisfies Meta<typeof AgentCursor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Quiet: Story = { args: { quiet: true, note: "Looking" } }

const spots = [{ x: 60, y: 40 }, { x: 320, y: 120 }, { x: 180, y: 190 }]
/** Press Move: it glides on a curve and clicks where it lands. */
export const Moving: Story = {
  render: function Moving() {
    const [i, setI] = React.useState(0)
    return (
      <>
        <Button size="sm" className="absolute end-2 top-2" onClick={() => setI((n) => n + 1)}>Move</Button>
        <AgentCursor to={spots[i % spots.length]!} click={i} note="Placing the button" />
      </>
    )
  },
}

/** What the agent selected, and where it clicked. */
export const Selection: Story = {
  render: () => (
    <>
      <SelectionFrame rect={{ x: 40, y: 40, w: 200, h: 80 }} />
      <ClickRipple at={{ x: 140, y: 80 }} />
    </>
  ),
}
