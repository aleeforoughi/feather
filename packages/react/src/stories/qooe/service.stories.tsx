import type { Meta, StoryObj } from "@storybook/react-vite"
import layout from "./service.html?raw"
import "./service.css"
import "./showcase.css"

export default {
  title: "Qooe/Service introduction",
  parameters: { layout: "fullscreen" },
} satisfies Meta

const example: Record<string, string> = {
  name: "Qooe Echo",
  headline: "Your song.",
  accent: "In motion.",
  lead: "Turn your recording into a music video.",
  action: "Explore Qooe Echo",
  url: "#how",
  poster:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 5'%3E%3Cpath d='M0 2.5h1L1.5 1 2 4 2.5 2 3 2.5H4' stroke='gray' stroke-width='.03' fill='none'/%3E%3C/svg%3E",
  alt: "Audio preview",
  guide: "From song to screen",
  title1: "Add a song",
  detail1: "Choose a section or the whole recording.",
  title2: "Shape the story",
  detail2: "Review the words and the shots.",
  title3: "Check the cut",
  detail3: "Listen as the scene changes.",
  example: "Bring the band in on the chorus.",
  back: "Back to Qooe Echo",
}

export const Introduction: StoryObj = {
  render: () => (
    <div
      className="product-page home"
      dangerouslySetInnerHTML={{
        __html: layout.replace(
          /\{\{(\w+)\}\}/g,
          (_, name: string) => example[name] ?? ""
        ),
      }}
    />
  ),
}

/** Public service tiles reflow as equal peers, maintaining reading order. */
export const ServiceGrid: StoryObj = {
  render: () => (
    <div className="home">
      <section
        className="services"
        aria-label="Explore services"
        data-feather-safe=""
      >
        <div className="collection" data-feather-flow="">
          {[
            "One",
            "Avatar",
            "Film",
            "Echo",
            "Tune",
            "Design",
            "360",
            "Qookie",
          ].map((name) => (
            <article key={name} data-feather-card="">
              <h2>{name === "Qookie" ? name : `Qooe ${name}`}</h2>
            </article>
          ))}
        </div>
      </section>
    </div>
  ),
}
