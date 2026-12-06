import type { Metadata } from "next"

import { SplitFlapDemo } from "@/components/demo/split-flap-demo"
import { ComponentPage } from "@/components/site/component-page"

export const metadata: Metadata = { title: "Split flap" }

const usage = `import { SplitFlap, SplitFlapText } from "@/components/ui/split-flap"

// One cell. Change value and it flips.
<SplitFlap value="7" className="h-16 w-12 text-4xl font-semibold" />

// A row, padded to a fixed width, rolling over left to right.
<SplitFlapText
  value="BOARDING"
  length={9}
  staggerMs={40}
  cellClassName="h-10 w-7 rounded text-2xl font-semibold"
/>

// Colours come from --flap-top, --flap-bottom and --flap-fg.`

export default function Page() {
  return (
    <ComponentPage slug="split-flap" usage={usage}>
      <SplitFlapDemo />
    </ComponentPage>
  )
}
