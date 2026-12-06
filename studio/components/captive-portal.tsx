"use client"

import * as React from "react"
import { ChevronDown, CircleAlert, ShieldAlert } from "lucide-react"

import { cn } from "@/lib/utils"
import { SplitFlap, SplitFlapText } from "@/components/ui/split-flap"

type Step = "number" | "code" | "online"

type CaptivePortalProps = {
  /** The place, as people know it: "Pune Airport". */
  venue: string
  /** A short code set in split-flap cells in the header, such as an IATA code. */
  venueCode?: string
  /** A mark for the header. It inherits the text colour. */
  logo?: React.ReactNode
  /** Network name on the online board. Keep it short; it's one cell per character. */
  network?: string
  dialCode?: string
  /** Called when the dial code is pressed. Open a country picker from here. */
  onDialCodeClick?: () => void
  phoneLength?: number
  /** Where the phone number splits into groups, as indices to leave a gap after. */
  phoneGapsAfter?: number[]
  codeLength?: number
  resendSeconds?: number
  /** The line under "You're online", such as "Free Wi-Fi for 4 hours on this device." */
  sessionNote?: string
  /** Send the code. Throw to show the send error. */
  onSendCode: (phone: string) => Promise<void>
  /** Check the code. Resolve with when the session ends, or throw to show the wrong-code state. */
  onVerifyCode: (code: string, phone: string) => Promise<{ expiresAt: number | Date }>
  onResendCode?: (phone: string) => Promise<void>
  /** Called after each step change, for analytics or for the host's own chrome. */
  onStepChange?: (step: Step) => void
  termsHref?: string
  privacyHref?: string
  otherWaysHref?: string
  autoFocus?: boolean
  className?: string
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** The current time, floored to the second, ticking only while active. Reads 0 during prerender. */
function useNow(active: boolean) {
  const subscribe = React.useCallback(
    (tick: () => void) => {
      if (!active) return () => {}
      const id = setInterval(tick, 250)
      return () => clearInterval(id)
    },
    [active],
  )
  return React.useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => 0,
  )
}

function formatLeft(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return { h: String(h), mm: String(m).padStart(2, "0"), ss: String(s % 60).padStart(2, "0") }
}

function groupDigits(digits: string, gapsAfter: number[]) {
  return [...digits].map((d, i) => (gapsAfter.includes(i) && i < digits.length - 1 ? `${d} ` : d)).join("")
}

/** Enters with a short rise and a blur that clears. Skipped on the first paint and under reduced motion. */
function Reveal({
  index = 0,
  skip = false,
  className,
  children,
}: {
  index?: number
  skip?: boolean
  className?: string
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el || skip || prefersReducedMotion()) return
    const a = el.animate(
      [
        { opacity: 0, transform: "translateY(10px)", filter: "blur(4px)" },
        { opacity: 1, transform: "none", filter: "blur(0px)" },
      ],
      { duration: 340, delay: index * 45, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" },
    )
    return () => a.cancel()
  }, [index, skip])
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-3.5 shrink-0 animate-spin rounded-full border-2 border-current/20 border-t-[var(--cp-accent)]",
        className,
      )}
    />
  )
}

type DigitFieldProps = {
  value: string
  length: number
  onValueChange: (digits: string) => void
  onComplete?: (digits: string) => void
  gapsAfter?: number[]
  label: string
  autoComplete: string
  inputRef: React.RefObject<HTMLInputElement | null>
  /** Holds focus but ignores typing, for while a code is being checked. */
  readOnly?: boolean
  lit?: boolean
  invalid?: boolean
  /** Strip this prefix from pasted digits, so "+91 98765 43210" pastes as the national number. */
  stripPrefix?: string
  className?: string
  cellClassName?: string
  describedBy?: string
}

/**
 * Digits shown as split-flap cells, over one real input. Typing, paste, backspace and SMS
 * code autofill all go through the input, which stays invisible on top of the cells.
 */
function DigitField({
  value,
  length,
  onValueChange,
  onComplete,
  gapsAfter = [],
  label,
  autoComplete,
  inputRef,
  readOnly,
  lit,
  invalid,
  stripPrefix,
  className,
  cellClassName,
  describedBy,
}: DigitFieldProps) {
  const [focused, setFocused] = React.useState(false)

  const accept = (raw: string) => {
    let digits = raw.replace(/\D/g, "")
    if (stripPrefix && digits.length > length && digits.startsWith(stripPrefix)) {
      digits = digits.slice(stripPrefix.length)
    }
    digits = digits.slice(0, length)
    onValueChange(digits)
    if (digits.length === length) onComplete?.(digits)
  }

  const active = Math.min(value.length, length - 1)

  return (
    <div className={cn("relative flex min-w-0", className)}>
      <div className="flex min-w-0 flex-1 gap-[0.6cqw]">
        {Array.from({ length }, (_, i) => (
          <React.Fragment key={i}>
            <span className="relative flex min-w-0 flex-1">
              <SplitFlap
                value={value[i] ?? " "}
                cycles={1}
                flipMs={100}
                className={cn(
                  "w-full transition-colors duration-200",
                  lit && "text-[var(--cp-accent)]",
                  invalid && "text-[var(--cp-danger)]",
                  cellClassName,
                )}
              />
              {focused && !readOnly && i === active && value.length < length && (
                <span
                  aria-hidden
                  className="absolute inset-x-[22%] bottom-[14%] z-10 h-[3px] rounded-full bg-[var(--cp-accent)] motion-safe:animate-pulse"
                />
              )}
            </span>
            {gapsAfter.includes(i) && <span aria-hidden className="w-[1.4cqw] shrink-0" />}
          </React.Fragment>
        ))}
      </div>
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete={autoComplete}
        spellCheck={false}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        readOnly={readOnly}
        value={value}
        onChange={(e) => accept(e.target.value)}
        onFocus={(e) => {
          setFocused(true)
          const end = e.currentTarget.value.length
          e.currentTarget.setSelectionRange(end, end)
        }}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 z-20 size-full cursor-text bg-transparent text-base text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent read-only:cursor-default"
      />
    </div>
  )
}

/**
 * A captive Wi-Fi portal: mobile number, then a texted code, then a departures-style board
 * with the time left. The digits and the board are split-flap cells.
 */
function CaptivePortal({
  venue,
  venueCode,
  logo,
  network = "WI-FI",
  dialCode = "+91",
  onDialCodeClick,
  phoneLength = 10,
  phoneGapsAfter = phoneLength === 10 ? [4] : [],
  codeLength = 6,
  resendSeconds = 30,
  sessionNote,
  onSendCode,
  onVerifyCode,
  onResendCode,
  onStepChange,
  termsHref = "#",
  privacyHref = "#",
  otherWaysHref,
  autoFocus = false,
  className,
}: CaptivePortalProps) {
  const [step, setStep] = React.useState<Step>("number")
  const [phone, setPhone] = React.useState("")
  const [code, setCode] = React.useState("")
  const [busy, setBusy] = React.useState<null | "sending" | "checking" | "resending">(null)
  const [error, setError] = React.useState<string | null>(null)
  const [verified, setVerified] = React.useState(false)
  const [expiresAt, setExpiresAt] = React.useState<number | null>(null)
  const [resendAt, setResendAt] = React.useState(0)
  const [entered, setEntered] = React.useState(false)

  const phoneRef = React.useRef<HTMLInputElement>(null)
  const codeRef = React.useRef<HTMLInputElement>(null)
  const errorId = React.useId()
  const now = useNow(step !== "number")

  const stepChange = React.useEffectEvent((next: Step) => onStepChange?.(next))
  React.useEffect(() => {
    stepChange(step)
  }, [step])

  React.useEffect(() => {
    if (step === "code") codeRef.current?.focus()
    if (step === "number" && (entered || autoFocus)) phoneRef.current?.focus()
    // Only re-run when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  const go = (next: Step) => {
    setEntered(true)
    setError(null)
    setStep(next)
  }

  const send = async () => {
    if (phone.length < phoneLength || busy) return
    setBusy("sending")
    setError(null)
    try {
      await onSendCode(phone)
      setCode("")
      setResendAt(Date.now() + resendSeconds * 1000)
      go("code")
    } catch {
      setError("We couldn’t send a code to that number. Check it and try again.")
      phoneRef.current?.focus()
    } finally {
      setBusy(null)
    }
  }

  const verify = async (digits: string) => {
    if (busy) return
    setBusy("checking")
    setError(null)
    try {
      const result = await onVerifyCode(digits, phone)
      setVerified(true)
      await wait(prefersReducedMotion() ? 0 : 450)
      setExpiresAt(+new Date(result.expiresAt))
      go("online")
    } catch {
      setError("That code didn’t match. Check the text message and try again.")
      setCode("")
      codeRef.current?.focus()
    } finally {
      setBusy(null)
      setVerified(false)
    }
  }

  const resend = async () => {
    if (busy) return
    setBusy("resending")
    setError(null)
    try {
      await (onResendCode ?? onSendCode)(phone)
      setCode("")
      setResendAt(Date.now() + resendSeconds * 1000)
      codeRef.current?.focus()
    } catch {
      setError("We couldn’t send another code. Try again in a moment.")
    } finally {
      setBusy(null)
    }
  }

  const stepIndex = step === "number" ? 0 : step === "code" ? 1 : 2
  const resendLeft = now === 0 ? resendSeconds : Math.max(0, Math.ceil((resendAt - now) / 1000))
  const skip = !entered

  return (
    <div
      data-slot="captive-portal"
      className={cn(
        "@container w-full max-w-[640px] text-[var(--cp-fg)]",
        "[--cp-accent-fg:#141109] [--cp-accent:#ffc20e] [--cp-cell:#1b1b1e] [--cp-danger:#ff8a7a] [--cp-fg:#f4f4f2] [--cp-line:rgb(255_255_255/0.07)] [--cp-muted:#a3a3a9] [--cp-subtle:#7e7e86] [--flap-bottom:#1b1b1e] [--flap-fg:#f3f1ea] [--flap-top:#212124]",
        className,
      )}
    >
      <header className="flex items-center gap-3">
        {logo && <span className="flex shrink-0 items-center text-[var(--cp-fg)]">{logo}</span>}
        <span className="grid leading-tight">
          <strong className="text-[15px] font-semibold tracking-[-0.01em]">{venue}</strong>
          <span className="text-[13px] text-[var(--cp-muted)]">Free Wi-Fi</span>
        </span>
        {venueCode && (
          <SplitFlapText
            value={venueCode}
            cycles={0}
            className="ml-auto gap-[3px]"
            cellClassName="h-9 w-[26px] rounded text-[21px] font-semibold"
          />
        )}
      </header>

      <div aria-hidden className="mt-[22px] grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-[3px] overflow-hidden rounded-full bg-white/10">
            <span
              className="block h-full origin-left bg-[var(--cp-accent)] transition-transform duration-500 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
              style={{ transform: `scaleX(${i <= stepIndex ? 1 : 0})` }}
            />
          </span>
        ))}
      </div>

      <div className="mt-[52px]" aria-live="polite">
        {step === "number" && (
          <section key="number" aria-labelledby={`${errorId}-h-number`}>
            <Reveal skip={skip}>
              <h1 id={`${errorId}-h-number`} className="text-[clamp(1.75rem,6cqw,2.375rem)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">
                Enter your mobile number
              </h1>
            </Reveal>
            <Reveal skip={skip} index={1}>
              <p className="mt-2.5 text-[17px] leading-relaxed text-[var(--cp-muted)]">We’ll text you a code to get you online.</p>
            </Reveal>
            <Reveal skip={skip} index={2}>
              <form
                className="mt-[30px]"
                onSubmit={(e) => {
                  e.preventDefault()
                  send()
                }}
              >
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={onDialCodeClick}
                    aria-label={`Country code ${dialCode}`}
                    className="flex w-[14cqw] min-w-[60px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--cp-cell)] text-[clamp(1.1rem,3.75cqw,1.5rem)] font-semibold tabular-nums shadow-[inset_0_0_0_1px_var(--cp-line)] transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cp-accent)]"
                  >
                    {dialCode}
                    <ChevronDown className="size-4 text-[var(--cp-subtle)]" aria-hidden />
                  </button>
                  <DigitField
                    value={phone}
                    length={phoneLength}
                    onValueChange={(d) => {
                      setPhone(d)
                      setError(null)
                    }}
                    gapsAfter={phoneGapsAfter}
                    label="Mobile number"
                    autoComplete="tel-national"
                    inputRef={phoneRef}
                    stripPrefix={dialCode.replace(/\D/g, "")}
                    invalid={!!error}
                    describedBy={error ? errorId : undefined}
                    className="flex-1"
                    cellClassName="aspect-[49/64] rounded-md text-[clamp(1.05rem,5.3cqw,2.125rem)] font-semibold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={phone.length < phoneLength || busy === "sending"}
                  data-slot="send-code"
                  className={cn(
                    "mt-4 flex h-14 w-full items-center justify-center gap-2.5 rounded-[10px] text-lg font-semibold tracking-[-0.01em] transition-[background-color,color,transform] duration-200 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cp-accent)]",
                    phone.length < phoneLength
                      ? "bg-[#1c1c1f] text-[#5d5d64] shadow-[inset_0_0_0_1px_var(--cp-line)]"
                      : "bg-[var(--cp-accent)] text-[var(--cp-accent-fg)] hover:brightness-105",
                  )}
                >
                  {busy === "sending" ? (
                    <>
                      <Spinner className="border-[var(--cp-accent-fg)]/25 border-t-[var(--cp-accent-fg)]" />
                      Sending code…
                    </>
                  ) : (
                    "Send code"
                  )}
                </button>
                {error && (
                  <p id={errorId} role="alert" className="mt-3 flex items-center gap-2 text-[15px] text-[var(--cp-danger)]">
                    <CircleAlert className="size-4 shrink-0" aria-hidden />
                    {error}
                  </p>
                )}
              </form>
            </Reveal>
            <Reveal skip={skip} index={3}>
              <p className="mt-[18px] text-sm text-[var(--cp-muted)]">
                By continuing, you agree to the{" "}
                <a href={termsHref} className="underline decoration-white/35 underline-offset-[3px] hover:text-[var(--cp-fg)]">
                  Terms
                </a>{" "}
                and{" "}
                <a href={privacyHref} className="underline decoration-white/35 underline-offset-[3px] hover:text-[var(--cp-fg)]">
                  Privacy Policy
                </a>
                .
              </p>
              {otherWaysHref && (
                <a href={otherWaysHref} className="mt-2 inline-block text-sm font-medium underline decoration-white/35 underline-offset-[3px]">
                  Other ways to sign in
                </a>
              )}
            </Reveal>
          </section>
        )}

        {step === "code" && (
          <section key="code" aria-labelledby={`${errorId}-h-code`}>
            <Reveal>
              <h1 id={`${errorId}-h-code`} className="text-[clamp(1.75rem,6cqw,2.375rem)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">
                Enter the {codeLength}-digit code
              </h1>
            </Reveal>
            <Reveal index={1}>
              <p className="mt-2.5 text-[17px] leading-relaxed text-[var(--cp-muted)]">
                Sent to {dialCode} {groupDigits(phone, phoneGapsAfter)} ·{" "}
                <button
                  type="button"
                  onClick={() => go("number")}
                  className="text-[var(--cp-fg)] underline decoration-white/35 underline-offset-[3px]"
                >
                  Change
                </button>
              </p>
            </Reveal>
            <Reveal index={2}>
              <DigitField
                value={code}
                length={codeLength}
                onValueChange={(d) => {
                  setCode(d)
                  if (d.length) setError(null)
                }}
                onComplete={verify}
                gapsAfter={codeLength === 6 ? [2] : []}
                label="Verification code"
                autoComplete="one-time-code"
                inputRef={codeRef}
                readOnly={busy === "checking"}
                lit={verified}
                invalid={!!error && !code}
                describedBy={error ? errorId : undefined}
                className="mt-[30px] max-w-[440px]"
                cellClassName="aspect-[64/84] rounded-lg text-[clamp(1.6rem,7.5cqw,3rem)] font-semibold"
              />
            </Reveal>
            <Reveal index={3}>
              <div className="mt-[18px] min-h-[22px] text-[15px] tabular-nums">
                {busy === "checking" ? (
                  <span className="flex items-center gap-2.5 text-[var(--cp-fg)]">
                    <Spinner />
                    Checking code…
                  </span>
                ) : error ? (
                  <span id={errorId} role="alert" className="flex items-center gap-2 text-[var(--cp-danger)]">
                    <CircleAlert className="size-4 shrink-0" aria-hidden />
                    {error}
                  </span>
                ) : resendLeft > 0 ? (
                  <span className="text-[var(--cp-muted)]">Resend code in 0:{String(resendLeft).padStart(2, "0")}</span>
                ) : (
                  <button
                    type="button"
                    onClick={resend}
                    disabled={busy === "resending"}
                    className="flex items-center gap-2.5 font-medium text-[var(--cp-fg)] underline decoration-white/35 underline-offset-[3px]"
                  >
                    {busy === "resending" && <Spinner />}
                    Resend code
                  </button>
                )}
              </div>
            </Reveal>
            <Reveal index={4}>
              <p className="mt-[30px] flex items-center gap-2.5 border-t border-[var(--cp-line)] pt-[18px] text-[15px] text-[var(--cp-muted)]">
                <ShieldAlert className="size-5 shrink-0 text-[var(--cp-accent)]" strokeWidth={1.6} aria-hidden />
                Don’t share this code. Airport staff will never ask for it.
              </p>
            </Reveal>
          </section>
        )}

        {step === "online" && expiresAt !== null && (
          <section key="online" aria-labelledby={`${errorId}-h-online`}>
            <Reveal>
              <h1 id={`${errorId}-h-online`} className="text-[clamp(1.75rem,6cqw,2.375rem)] leading-[1.1] font-semibold tracking-[-0.025em]">
                You’re online
              </h1>
            </Reveal>
            {sessionNote && (
              <Reveal index={1}>
                <p className="mt-2.5 text-[17px] leading-relaxed text-[var(--cp-muted)]">{sessionNote}</p>
              </Reveal>
            )}
            <Reveal index={2}>
              <Board network={network} left={expiresAt - now} />
            </Reveal>
          </section>
        )}
      </div>
    </div>
  )
}

/** The departures row. It mounts blank, then rolls over to its values, left to right. */
function Board({ network, left }: { network: string; left: number }) {
  const [shown, setShown] = React.useState(false)
  const [landed, setLanded] = React.useState(false)
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true))
    // After the rollover, the countdown ticks with single flips and no stagger.
    const t = setTimeout(() => setLanded(true), 1800)
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(t)
    }
  }, [])

  const ended = left <= 0
  const { h, mm, ss } = formatLeft(left)
  const status = ended ? "ENDED" : "CONNECTED"
  const cell = "h-[clamp(28px,6.2cqw,40px)] w-[clamp(18px,3.9cqw,25px)] rounded text-[clamp(16px,3.75cqw,24px)] font-semibold"
  const roll = (i: number) => 3 + ((i * 7) % 4)
  const label = "text-xs font-semibold tracking-[0.08em] text-[var(--cp-subtle)] uppercase"

  const timeStart = (network.length + 9) * 32
  const tick = (i: number, cycles: number) =>
    landed ? { cycles: 0, delayMs: 0 } : { cycles, delayMs: timeStart + i * 32 }

  return (
    <div className="mt-[34px] flex flex-wrap justify-between gap-x-6 gap-y-4 rounded-xl bg-[#121214] px-5 pt-[18px] pb-5 shadow-[inset_0_0_0_1px_var(--cp-line)]">
      <div className="grid gap-2.5">
        <span className={label}>Network</span>
        <SplitFlapText value={shown ? network : ""} length={network.length} cycles={roll} className="gap-[3px]" cellClassName={cell} />
      </div>
      <div className="grid gap-2.5">
        <span className={label}>Status</span>
        <SplitFlapText
          value={shown ? status : ""}
          length={9}
          cycles={roll}
          delayMs={network.length * 32}
          staggerMs={32}
          className={cn("gap-[3px]", ended && "[--flap-fg:var(--cp-danger)]")}
          cellClassName={cell}
        />
      </div>
      <div className="grid gap-2.5">
        <span className={label}>Time left</span>
        <span className="flex items-center gap-[3px]" role="timer" aria-label={`${h} hours ${mm} minutes left`}>
          <SplitFlap value={shown ? h : " "} {...tick(0, 4)} className={cell} />
          <Colon />
          <SplitFlap value={shown ? mm[0] : " "} {...tick(1, 4)} className={cell} />
          <SplitFlap value={shown ? mm[1] : " "} {...tick(2, 5)} className={cell} />
          <Colon />
          <SplitFlap value={shown ? ss[0] : " "} {...tick(3, 4)} className={cell} />
          <SplitFlap value={shown ? ss[1] : " "} {...tick(4, 5)} className={cell} />
        </span>
      </div>
    </div>
  )
}

function Colon() {
  return (
    <span aria-hidden className="w-2.5 shrink-0 pb-0.5 text-center text-[clamp(15px,3.4cqw,22px)] font-semibold text-[var(--flap-fg)]">
      :
    </span>
  )
}

export { CaptivePortal }
export type { CaptivePortalProps, Step as CaptivePortalStep }
