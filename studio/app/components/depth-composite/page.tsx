import type { Metadata } from "next"

import { DepthCompositeDemo } from "@/components/demo/depth-composite-demo"
import { ComponentPage } from "@/components/site/component-page"

export const metadata: Metadata = { title: "Depth composite" }

const usage = `import { DepthComposite } from "@/components/depth-composite"

// Depth estimated in the browser, the first time it's shown.
<DepthComposite src="/night-street.jpg" alt="A street at night" className="aspect-[4/5] w-full" />

// With a depth map you made already: white near, black far, the photo's framing.
<DepthComposite
  src="/night-street.jpg"
  depthSrc="/night-street-depth.png"
  alt="A street at night"
  defaultFocus={0.12}
  glyphs="一二三十口人入八川工土上下山大小中日月木水火田目石"
  glyphSize={7}
  className="aspect-video w-full"
/>`

export default function Page() {
  return (
    <ComponentPage slug="depth-composite" usage={usage}>
      <DepthCompositeDemo />
    </ComponentPage>
  )
}
