import type { Meta, StoryObj } from "@storybook/react-vite"
import { Palette } from "lucide-react"
import { Button } from "@aleeforoughi/feather-react"
import { WidgetActions, WidgetCard } from "./widget-card"

const meta = {
  title: "Chat/Molecules/WidgetCard",
  component: WidgetCard,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "The one surface every widget sits on: a soft card one region deep, an icon chip, the title, an optional \"Needs your answer\" badge, the body and the answer row. Answers fill rows of two; with an odd count the main answer takes a whole row." } } },
  args: { icon: Palette, title: "Pick a colour direction", children: <p className="type-body text-fg-primary">Both work with your logo.</p> },
} satisfies Meta<typeof WidgetCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Needs: Story = {
  args: {
    needs: true,
    actions: (
      <WidgetActions>
        <Button className="w-full">Warm</Button>
        <Button variant="secondary" className="w-full">Cool</Button>
      </WidgetActions>
    ),
  },
}
/** Three answers: the main one takes a whole row, so the grid never leaves a hole. */
export const ThreeAnswers: Story = {
  args: {
    needs: true,
    actions: (
      <WidgetActions>
        <Button className="w-full">Warm (recommended)</Button>
        <Button variant="secondary" className="w-full">Cool</Button>
        <Button variant="secondary" className="w-full">Neutral</Button>
      </WidgetActions>
    ),
  },
}
