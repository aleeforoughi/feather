// Example data for the stories and tests: a turn, an approval, a board. Plain words; no product, no model.
import type { ApprovalRequest, TurnEvent } from "../core/turn"
import type { BoardData, BoardWrite } from "../core/board"

export const stageNames: Record<string, string> = { read: "Reading your message", plan: "Planning", build: "Building", review: "Checking the work" }
export const stageLabel = (s: string) => stageNames[s] ?? s

/** A turn that reads, plans, builds and checks, then answers with a lead and details. */
export const turnEvents: TurnEvent[] = [
  { type: "stage", stage: "read" },
  { type: "caption", text: "Reading your message" },
  { type: "step", step: { kind: "read", title: "Read the brief", detail: "Two pages, one logo" } },
  { type: "stage", stage: "plan" },
  { type: "note", stage: "plan", lines: ["A calm landing page with one clear call to action.", "Warm colours from the logo."] },
  { type: "caption", text: "Choosing the colours" },
  { type: "step", step: { kind: "search", title: "Looked at three references" } },
  { type: "stage", stage: "build" },
  { type: "caption", text: "Drawing the header", target: "home" },
  { type: "movement" },
  { type: "step", step: { kind: "edit", title: "Wrote the header", added: 42, removed: 3 } },
  { type: "step", step: { kind: "edit", title: "Wrote the hero", added: 88 } },
  { type: "movement" },
  { type: "stage", stage: "review" },
  { type: "caption", text: "Checking the spacing" },
  { type: "step", step: { kind: "check", title: "Checked contrast", detail: "All text passes" } },
  { type: "result", text: "Your landing page is ready: a header, a hero and one button to sign up.\n\n---\n\nI used the two warm colours from the logo and kept one call to action. The contrast passes everywhere." },
  { type: "suggest", choices: [{ label: "Add a pricing section", send: "Add a pricing section" }, { label: "Make it darker", send: "Make it darker" }] },
  { type: "end", status: "done" },
]

/** The same turn, cut where it is still building. */
export const runningEvents: TurnEvent[] = turnEvents.slice(0, 13)

export const approvalRequest: ApprovalRequest = {
  subject: "Landing page",
  version: "v3",
  summary: "The hero now leads with the offer, and the button says what happens next.",
  affects: ["The page that goes live", "The link you share"],
  why: "Publishing makes it public, so it waits for you.",
  price: "$4.20",
}

export const board: BoardData = {
  pages: [
    { id: "cast", label: "Cast" },
    { id: "places", label: "Places" },
  ],
  groups: [
    { id: "leads", page: "cast", label: "Leads" },
    { id: "town", page: "places", label: "The town" },
  ],
  nodes: [
    { id: "mara", page: "cast", group: "leads", kind: "person", title: "Mara", fields: [{ key: "role", label: "Role", value: "A baker who wants to leave" }, { key: "traits", label: "Traits", value: ["Patient", "Stubborn", "Funny when tired"] }], steps: [{ key: "look", label: "Look", state: "done" }, { key: "voice", label: "Voice", state: "active" }, { key: "film", label: "Film", state: "pending" }] },
    { id: "ilan", page: "cast", group: "leads", kind: "person", title: "Ilan", fields: [{ key: "role", label: "Role", value: "Her brother, who stays" }], links: ["mara"] },
    { id: "bakery", page: "places", group: "town", kind: "place", title: "The bakery", fields: [{ key: "mood", label: "Mood", value: "Warm light before dawn" }], media: [{ id: "b1", kind: "image", making: { progress: 42 } }] },
  ],
}

export const boardWrites: BoardWrite[] = [
  { node: "mara", op: "add", page: "cast", title: "Mara" },
  { node: "mara", op: "update", page: "cast", fields: { role: "A baker who wants to leave" } },
  { node: "ilan", op: "add", page: "cast", title: "Ilan" },
  { node: "bakery", op: "add", page: "places", title: "The bakery" },
]
