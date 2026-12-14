"use client"

import * as React from "react"

import { DepthComposite } from "@/components/depth-composite"
import { Button } from "@/components/ui/button"

// "Karaköy at night" by Tolga Ahmetler, Unsplash License, served from Unsplash's CDN.
const ALLEY = "https://images.unsplash.com/photo-1707999464758-0ad86b14290f?fm=jpg&q=85&w=2048"
// Its depth from Depth Anything V2 Large, made once in experiments/depth-composite.
const ALLEY_DEPTH = "/demo/karakoy-depth.png"

export function DepthCompositeDemo() {
  const [own, setOwn] = React.useState<{ url: string; name: string } | null>(null)
  const input = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (own) return () => URL.revokeObjectURL(own.url)
  }, [own])

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) setOwn({ url: URL.createObjectURL(file), name: file.name })
    e.target.value = ""
  }

  return (
    <div className="grid gap-5 rounded-2xl bg-[#0d0d0f] p-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.07)] sm:p-6">
      <DepthComposite
        key={own?.url ?? "alley"}
        src={own?.url ?? ALLEY}
        depthSrc={own ? undefined : ALLEY_DEPTH}
        alt={own ? `Your photo, ${own.name}, restyled by its depth` : "A night alley in Istanbul, restyled by distance"}
        className="mx-auto aspect-[4/5] w-full max-w-xl rounded-xl"
      />
      <div className="mx-auto flex w-full max-w-xl flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/55">
        <span>Point at the photo to move the focal plane.</span>
        <span className="ml-auto flex gap-2">
          {own && (
            <Button variant="ghost" onClick={() => setOwn(null)}>
              Back to the alley
            </Button>
          )}
          <Button variant="outline" onClick={() => input.current?.click()}>
            Use your own photo
          </Button>
        </span>
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />
      </div>
      <p className="mx-auto w-full max-w-xl text-[13px] leading-relaxed text-white/40">
        Your photo stays in this browser, and so does the depth estimate: Depth Anything V2 Small runs on your GPU
        through WebGPU, or on the CPU where WebGPU isn&apos;t available. The model, 27 to 50 MB, downloads from
        Hugging Face the first time.
      </p>
    </div>
  )
}
