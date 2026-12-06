"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const DIGITS = "0123456789"
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

type Halves = {
  top: HTMLSpanElement
  bottom: HTMLSpanElement
  flapTop: HTMLSpanElement
  flapBottom: HTMLSpanElement
}

function setChar(half: HTMLSpanElement, ch: string) {
  const text = half.firstElementChild?.firstChild
  if (text && text.nodeValue !== ch) text.nodeValue = ch
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

type SplitFlapProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** One character. A space shows a blank flap. */
  value: string
  /** How many characters pass by before the new one lands. */
  cycles?: number
  /** Length of one flip, top half and bottom half together. */
  flipMs?: number
  /** Wait before the first flip, for staggering a row of cells. */
  delayMs?: number
  /** Characters to cycle through. Defaults to digits for digits and letters for everything else. */
  charset?: string
}

/**
 * One split-flap cell. Each flip has two halves: the top flap, still showing the old character,
 * falls to the hinge with ease-in, and the bottom flap, showing the new one, lands with ease-out.
 * Size it with width, height, font size and radius classes. Colour it with --flap-top,
 * --flap-bottom and --flap-fg, or a text colour class.
 */
function SplitFlap({
  value,
  cycles = 2,
  flipMs = 110,
  delayMs = 0,
  charset,
  className,
  style,
  ...props
}: SplitFlapProps) {
  const target = value.slice(0, 1) || " "
  const [initial] = React.useState(target)
  const shown = React.useRef(initial)
  const topRef = React.useRef<HTMLSpanElement>(null)
  const bottomRef = React.useRef<HTMLSpanElement>(null)
  const flapTopRef = React.useRef<HTMLSpanElement>(null)
  const flapBottomRef = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    if (!topRef.current || !bottomRef.current || !flapTopRef.current || !flapBottomRef.current) return
    const h: Halves = {
      top: topRef.current,
      bottom: bottomRef.current,
      flapTop: flapTopRef.current,
      flapBottom: flapBottomRef.current,
    }
    if (target === shown.current) return

    let cancelled = false
    const running: Animation[] = []

    const land = (ch: string) => {
      shown.current = ch
      setChar(h.top, ch)
      setChar(h.bottom, ch)
      h.flapTop.style.visibility = "hidden"
      h.flapBottom.style.visibility = "hidden"
    }

    if (prefersReducedMotion()) {
      land(target)
      return
    }

    const pool = charset ?? (/\d/.test(target) || /\d/.test(shown.current) ? DIGITS : LETTERS)
    const chain = [shown.current]
    for (let i = 0; i < cycles; i++) chain.push(pool[Math.floor(Math.random() * pool.length)])
    chain.push(target)

    const half = flipMs / 2
    const run = async () => {
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs))
      for (let i = 1; i < chain.length && !cancelled; i++) {
        const from = chain[i - 1]
        const to = chain[i]
        // Behind the falling flap, the new character's top half is already showing.
        setChar(h.top, to)
        setChar(h.bottom, from)
        setChar(h.flapTop, from)
        setChar(h.flapBottom, to)
        h.flapTop.style.visibility = "visible"
        h.flapBottom.style.visibility = "hidden"
        const fall = h.flapTop.animate(
          [
            { transform: "rotateX(0deg)", filter: "brightness(1)" },
            { transform: "rotateX(-90deg)", filter: "brightness(0.55)" },
          ],
          { duration: half, easing: "cubic-bezier(0.55, 0, 1, 0.45)", fill: "forwards" },
        )
        running.push(fall)
        await fall.finished.catch(() => {})
        if (cancelled) return
        h.flapTop.style.visibility = "hidden"
        h.flapBottom.style.visibility = "visible"
        const landing = h.flapBottom.animate(
          [
            { transform: "rotateX(90deg)", filter: "brightness(0.6)" },
            { transform: "rotateX(0deg)", filter: "brightness(1)" },
          ],
          { duration: half, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" },
        )
        running.push(landing)
        await landing.finished.catch(() => {})
        if (cancelled) return
        shown.current = to
        setChar(h.bottom, to)
        h.flapBottom.style.visibility = "hidden"
        fall.cancel()
        landing.cancel()
      }
    }
    run()

    return () => {
      // A new value arrived mid-flip, or the cell unmounted: land where we are and let the next run take over.
      cancelled = true
      running.forEach((a) => a.cancel())
      land(shown.current)
    }
  }, [target, cycles, flipMs, delayMs, charset])

  return (
    <span
      aria-hidden
      data-slot="split-flap"
      className={cn(
        "relative inline-block shrink-0 rounded-md text-[var(--flap-fg,#f3f1ea)] tabular-nums perspective-[400px] select-none",
        className,
      )}
      style={style}
      {...props}
    >
      <FlapHalf ref={topRef} position="top" initial={initial} />
      <FlapHalf ref={bottomRef} position="bottom" initial={initial} />
      <FlapHalf ref={flapTopRef} position="top" initial={initial} flap />
      <FlapHalf ref={flapBottomRef} position="bottom" initial={initial} flap />
    </span>
  )
}

function FlapHalf({
  ref,
  position,
  initial,
  flap = false,
}: {
  ref: React.Ref<HTMLSpanElement>
  position: "top" | "bottom"
  initial: string
  flap?: boolean
}) {
  const top = position === "top"
  return (
    <span
      ref={ref}
      className={cn(
        "absolute inset-x-0 h-[calc(50%-0.5px)] overflow-hidden backface-hidden",
        top
          ? "top-0 origin-[50%_calc(100%+0.5px)] rounded-t-[inherit] bg-[var(--flap-top,#212124)]"
          : "bottom-0 origin-[50%_-0.5px] rounded-b-[inherit] bg-[var(--flap-bottom,#1b1b1e)]",
        flap && "invisible z-10",
      )}
    >
      <span
        className={cn(
          "absolute inset-x-0 flex h-[calc(200%+1px)] items-center justify-center leading-none",
          top ? "top-0" : "bottom-0",
        )}
      >
        {initial}
      </span>
    </span>
  )
}

type SplitFlapTextProps = Omit<React.ComponentProps<"span">, "children"> & {
  value: string
  /** Pads or trims the value to this many cells, so the row keeps its width. */
  length?: number
  /** Delay between neighbouring cells. */
  staggerMs?: number
  /** Delay before the first cell, so several rows can roll over as one wave. */
  delayMs?: number
  /** Indices after which to leave a gap, for grouping like 98765 43210. */
  gapsAfter?: number[]
  cellClassName?: string
  cycles?: number | ((index: number) => number)
  flipMs?: number
  charset?: string
}

/** A row of split-flap cells. Screen readers get the value as text. */
function SplitFlapText({
  value,
  length,
  staggerMs = 30,
  delayMs = 0,
  gapsAfter = [],
  cellClassName,
  cycles = 2,
  flipMs,
  charset,
  className,
  ...props
}: SplitFlapTextProps) {
  const n = length ?? value.length
  const chars = Array.from({ length: n }, (_, i) => value[i] ?? " ")
  return (
    <span data-slot="split-flap-text" className={cn("inline-flex gap-1", className)} {...props}>
      <span className="sr-only">{value.trim()}</span>
      {chars.map((ch, i) => (
        <React.Fragment key={i}>
          <SplitFlap
            value={ch}
            delayMs={delayMs + i * staggerMs}
            cycles={typeof cycles === "function" ? cycles(i) : cycles}
            flipMs={flipMs}
            charset={charset}
            className={cellClassName}
          />
          {gapsAfter.includes(i) && <span aria-hidden className="w-[0.3em] shrink-0" />}
        </React.Fragment>
      ))}
    </span>
  )
}

export { SplitFlap, SplitFlapText }
export type { SplitFlapProps, SplitFlapTextProps }
