"use client"

import * as React from "react"

import { SplitFlapText } from "@/components/ui/split-flap"

const CODES = ["PNQ", "BOM", "DEL", "BLR", "GOI", "CCU"]
const CITIES = ["PUNE", "MUMBAI", "DELHI", "BENGALURU", "GOA", "KOLKATA"]

export function SplitFlapDemo() {
  const [i, setI] = React.useState(0)
  React.useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % CODES.length), 2600)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="grid place-items-center gap-8 rounded-2xl bg-[#0d0d0f] px-6 py-16 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.07)]">
      <SplitFlapText
        value={CODES[i]}
        cycles={(n) => 3 + n}
        staggerMs={60}
        className="gap-1.5"
        cellClassName="h-24 w-16 rounded-lg text-6xl font-semibold"
      />
      <SplitFlapText
        value={CITIES[i]}
        length={9}
        cycles={(n) => 2 + (n % 3)}
        className="gap-[3px]"
        cellClassName="h-10 w-7 rounded text-2xl font-semibold"
      />
    </div>
  )
}
