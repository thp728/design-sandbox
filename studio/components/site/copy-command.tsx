"use client"

import * as React from "react"
import { Check, Copy } from "lucide-react"

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(t)
  }, [copied])

  return (
    <div className="flex items-center gap-3 rounded-lg bg-white/[0.04] py-2.5 pr-2.5 pl-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.07)]">
      <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-white/80">{command}</code>
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(command).then(() => setCopied(true))}
        aria-label={copied ? "Copied" : "Copy command"}
        className="grid size-8 shrink-0 place-items-center rounded-md text-white/60 transition-[color,transform] duration-150 hover:text-white active:scale-[0.95]"
      >
        {copied ? <Check className="size-4 text-[#ffc20e]" /> : <Copy className="size-4" />}
      </button>
    </div>
  )
}
