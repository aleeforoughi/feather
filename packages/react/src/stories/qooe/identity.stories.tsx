import type { Meta, StoryObj } from "@storybook/react-vite"
import { QooeLogo } from "./identity"
import "./identity.css"

export default {
  title: "Qooe/Service names",
  component: QooeLogo,
  parameters: { layout: "padded" },
} satisfies Meta<typeof QooeLogo>

const names = [
  "Qooe One",
  "Qooe Avatar",
  "Qooe Film",
  "Qooe Echo",
  "Qooe Tune",
  "Qooe Design",
  "Qooe 360",
  "Qookie",
]
function Examples({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {names.map((name) => (
        <div key={name} role="img" aria-label={name}>
          <QooeLogo name={name} q={compact} />
        </div>
      ))}
    </div>
  )
}
export const Full: StoryObj = { render: () => <Examples /> }
export const Compact: StoryObj = { render: () => <Examples compact /> }
