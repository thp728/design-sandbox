/** Where the registry JSON is served. Set NEXT_PUBLIC_REGISTRY_URL once the studio is deployed. */
export const REGISTRY_URL = process.env.NEXT_PUBLIC_REGISTRY_URL ?? "http://localhost:3000"

export type Entry = {
  slug: string
  title: string
  summary: string
  experiment?: string
}

export const catalog: Entry[] = [
  {
    slug: "depth-composite",
    title: "Depth composite",
    summary:
      "A photo restyled by its depth: sharp at the focal plane, then grain, kanji and a halftone pixel matrix with distance. Point at it to refocus. Depth is estimated in the browser.",
    experiment: "experiments/depth-composite",
  },
  {
    slug: "captive-portal",
    title: "Captive portal",
    summary:
      "A Wi-Fi login in three steps (number, texted code, online), where every digit and the departures-style board are split-flap cells.",
    experiment: "experiments/captive-portal",
  },
  {
    slug: "split-flap",
    title: "Split flap",
    summary: "A split-flap cell and a row of them. Each flip falls to the hinge, then lands, after a few characters pass by.",
    experiment: "experiments/captive-portal",
  },
]

export const installCommand = (slug: string) => `pnpm dlx shadcn@latest add ${REGISTRY_URL}/r/${slug}.json`
