import type { Meta, StoryObj } from "@storybook/react-vite"
import { CircleHelp } from "lucide-react"
import { useState } from "react"
import { Button } from "../../components/ui/button"

export default {
  title: "Qooe/Qookie launcher",
  parameters: { layout: "padded" },
} satisfies Meta

function LauncherExamples() {
  const [open, setOpen] = useState(false)
  const props = {
    "aria-expanded": open,
    "aria-controls": "qookie-example",
    onClick: () => setOpen(!open),
  }
  return (
    <main className="grid max-w-sm justify-items-start gap-4">
      <h1 className="type-heading-2">Qookie</h1>
      <p className="type-body">
        One conversation, three ways to open it. The question mark stands in for
        the animated character in this component preview.
      </p>
      <h2 className="type-title">Desktop</h2>
      <button type="button" data-qookie-launcher="desktop" {...props}>
        <span data-qookie-caption="">Here to help!</span>
        <span data-qookie-opening="">
          <CircleHelp aria-hidden="true" />
        </span>
      </button>
      <h2 className="type-title">Phone navigation</h2>
      <Button
        data-feather-example=""
        data-qookie-launcher="mobile"
        variant="ghost"
        size="icon"
        aria-label="Open Qookie"
        {...props}
      >
        <CircleHelp aria-hidden="true" />
      </Button>
      <h2 className="type-title">Phone menu</h2>
      <Button
        data-feather-example=""
        data-qookie-launcher="menu"
        variant="ghost"
        size="icon"
        aria-label="Open Qookie"
        {...props}
      >
        <CircleHelp aria-hidden="true" />
      </Button>
      <p id="qookie-example" className="type-body" role="status">
        {open ? "How can I help?" : "Qookie is closed."}
      </p>
    </main>
  )
}

export const Placements: StoryObj = { render: () => <LauncherExamples /> }
