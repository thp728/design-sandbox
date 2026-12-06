"use client"

import * as React from "react"

import { CaptivePortal, type CaptivePortalStep } from "@/components/captive-portal"
import { MacWindow } from "@/components/demo/mac-window"
import { cn } from "@/lib/utils"

const PHONE = "9876543210"
const CODE = "482913"
const SESSION_MS = 4 * 60 * 60 * 1000 - 18_000

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Mock backend. Numbers must start 6–9 like Indian mobiles; the code 000000 is always wrong. */
const backend = {
  async sendCode(phone: string) {
    await wait(380)
    if (!/^[6-9]/.test(phone)) throw new Error("not a mobile number")
  },
  async verifyCode(code: string) {
    await wait(620)
    if (code === "000000") throw new Error("wrong code")
    return { expiresAt: Date.now() + SESSION_MS }
  },
}

function AaiEmblem() {
  return (
    <span
      role="img"
      aria-label="Airports Authority of India"
      className="block h-[25px] w-11 bg-current [mask:url(/demo/aai-emblem.png)_center/contain_no-repeat]"
    />
  )
}

class Stopped extends Error {}

/**
 * The captive portal in a macOS-style window. "Try it" leaves it to you. "Replay take" drives the
 * real component with a drawn pointer: it focuses the real inputs, types into them and presses
 * the real button, so the take exercises the same code a visitor would.
 */
export function CaptivePortalDemo() {
  const [mode, setMode] = React.useState<"try" | "take">("take")
  const [run, setRun] = React.useState(0)
  const [step, setStep] = React.useState<CaptivePortalStep>("number")
  const stage = React.useRef<HTMLDivElement>(null)
  const pointer = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (mode !== "take") return
    let stopped = false
    const pos = { x: 0, y: 0 }
    const root = () => stage.current!
    const check = () => {
      if (stopped) throw new Stopped()
    }
    const pause = async (ms: number) => {
      await wait(ms)
      check()
    }
    const find = async <T extends Element>(selector: string, timeout = 4000) => {
      const start = performance.now()
      for (;;) {
        check()
        const el = root().querySelector<T>(selector)
        if (el) return el
        if (performance.now() - start > timeout) throw new Error(`take: ${selector} never appeared`)
        await wait(30)
      }
    }
    const point = (el: Element, fx = 0.5, fy = 0.5) => {
      const s = root().getBoundingClientRect()
      const r = el.getBoundingClientRect()
      return { x: r.left - s.left + r.width * fx, y: r.top - s.top + r.height * fy }
    }
    const place = (p: { x: number; y: number }) => {
      pos.x = p.x
      pos.y = p.y
      pointer.current!.style.transform = `translate(${p.x}px, ${p.y}px)`
    }
    const move = async (to: { x: number; y: number }, ms: number) => {
      const from = `translate(${pos.x}px, ${pos.y}px)`
      const end = `translate(${to.x}px, ${to.y}px)`
      const a = pointer.current!.animate([{ transform: from }, { transform: end }], {
        duration: ms,
        easing: "cubic-bezier(0.77, 0, 0.175, 1)",
      })
      await a.finished.catch(() => {})
      place(to)
      check()
    }
    const press = async () => {
      pointer.current!.firstElementChild!.animate(
        [{ transform: "scale(1)" }, { transform: "scale(0.86)" }, { transform: "scale(1)" }],
        { duration: 160, easing: "ease-out" },
      )
      await pause(90)
    }
    const type = async (input: HTMLInputElement, text: string, every: number) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      for (const ch of text) {
        set.call(input, input.value + ch)
        input.dispatchEvent(new Event("input", { bubbles: true }))
        await pause(every)
      }
    }
    const rest = () => {
      const s = root().getBoundingClientRect()
      return { x: s.width * 0.86, y: s.height * 0.78 }
    }

    const take = async () => {
      for (;;) {
        setRun((n) => n + 1)
        await pause(60)
        place(rest())
        await pause(1000)

        const phone = await find<HTMLInputElement>('input[aria-label="Mobile number"]')
        await move(point(phone, 0.15, 0.6), 720)
        await press()
        phone.focus()
        const parked = point(phone, -0.12, 1.25)
        await move(parked, 560)
        await type(phone, PHONE, 140)

        const send = await find<HTMLButtonElement>('[data-slot="send-code"]')
        await pause(150)
        await move(point(send, 0.58, 0.6), 620)
        await press()
        send.click()

        const code = await find<HTMLInputElement>('input[aria-label="Verification code"]')
        await move(rest(), 800)
        await pause(250)
        await type(code, CODE, 170)

        await find('[role="timer"]', 6000)
        await pause(5200)
      }
    }

    take().catch((e) => {
      if (!(e instanceof Stopped)) console.error(e)
    })
    return () => {
      stopped = true
    }
  }, [mode])

  const switchTo = (next: "try" | "take") => {
    setMode(next)
    setRun((n) => n + 1)
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-1 justify-self-start rounded-lg bg-white/5 p-1 text-sm">
        {(["take", "try"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchTo(m)}
            aria-pressed={mode === m}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium transition-colors duration-150",
              mode === m ? "bg-white/10 text-white" : "text-white/55 hover:text-white/80",
            )}
          >
            {m === "take" ? "Replay take" : "Try it"}
          </button>
        ))}
      </div>

      <div
        ref={stage}
        className="relative overflow-hidden rounded-2xl px-2 py-6 sm:px-10 sm:py-10"
        style={{
          background:
            "radial-gradient(70% 90% at 12% 108%, oklch(0.36 0.07 62 / 0.85) 0%, transparent 62%), radial-gradient(60% 80% at 96% -8%, oklch(0.32 0.05 255 / 0.9) 0%, transparent 64%), linear-gradient(170deg, oklch(0.2 0.015 255) 0%, oklch(0.14 0.01 60) 100%)",
        }}
      >
        <MacWindow
          title="Join “FreeWiFi@AAI”"
          host="auth.costelnetworks.com"
          action={step === "online" ? <span className="font-semibold text-[#ffc20e]">Done</span> : "Cancel"}
          className="mx-auto max-w-[980px]"
        >
          <div className="flex justify-center px-4 pt-8 pb-12 sm:px-10 sm:pt-11 sm:pb-16">
            <CaptivePortal
              key={run}
              venue="Pune Airport"
              venueCode="PNQ"
              logo={<AaiEmblem />}
              sessionNote="Free Wi-Fi for 4 hours on this device."
              otherWaysHref="#"
              onSendCode={backend.sendCode}
              onVerifyCode={backend.verifyCode}
              onStepChange={setStep}
            />
          </div>
        </MacWindow>
        <p className="mt-4 text-center text-[13px] font-medium text-white/50">
          Redesign concept · not affiliated with Airports Authority of India
        </p>

        {mode === "take" && (
          <>
            {/* Keeps your clicks out of the take; switch to Try it to use the form. */}
            <div className="absolute inset-0 z-30" aria-hidden />
            <div ref={pointer} className="pointer-events-none absolute top-0 left-0 z-40" aria-hidden>
              <svg viewBox="0 0 24 24" className="-mt-[3px] -ml-[5px] size-[26px] origin-[5px_3px] drop-shadow-[0_2px_3px_rgb(0_0_0/0.45)]">
                <path
                  d="M5 2.5v16.2l4.1-3.9 2.7 6.2 2.9-1.25-2.65-6.1h5.75L5 2.5Z"
                  fill="#000"
                  stroke="#fff"
                  strokeWidth={1.4}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </>
        )}
      </div>

      {mode === "try" && (
        <p className="text-sm text-white/55">
          Any 10-digit number starting with 6 to 9 gets a code. Any code works except 000000, which shows the wrong-code
          state.
        </p>
      )}
    </div>
  )
}
