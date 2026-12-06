import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

/** A macOS-style captive network window, for framing demos. Not part of the registry. */
export function MacWindow({
  title,
  host,
  action,
  children,
  className,
}: {
  title: string
  host: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "grid w-full grid-rows-[40px_1fr_44px] overflow-hidden rounded-xl bg-[#0d0d0f] shadow-[0_0_0_1px_rgb(0_0_0/0.6),inset_0_0_0_1px_rgb(255_255_255/0.09),0_28px_70px_-10px_rgb(0_0_0/0.65),0_10px_24px_-6px_rgb(0_0_0/0.45)]",
        className,
      )}
    >
      <div className="flex items-center gap-[18px] border-b border-black/60 bg-[#1d1d20] px-4 text-[13px] font-semibold text-white/85">
        <span aria-hidden className="flex gap-2">
          <i className="size-3 rounded-full bg-[#ff5f57]" />
          <i className="size-3 rounded-full bg-[#48484c]" />
          <i className="size-3 rounded-full bg-[#48484c]" />
        </span>
        <span className="truncate">{title}</span>
      </div>
      <div className="relative min-w-0">{children}</div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center border-t border-white/[0.06] bg-[#18181a] px-[18px] text-[13px]">
        <span aria-hidden className="flex gap-3.5 text-white/25">
          <ChevronLeft className="size-4" />
          <ChevronRight className="size-4" />
        </span>
        <span className="truncate text-[#a3a3a9]">{host}</span>
        <span className="justify-self-end font-medium">{action}</span>
      </div>
    </div>
  )
}
