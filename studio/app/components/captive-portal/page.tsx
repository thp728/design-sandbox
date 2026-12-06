import type { Metadata } from "next"

import { CaptivePortalDemo } from "@/components/demo/captive-portal-demo"
import { ComponentPage } from "@/components/site/component-page"

export const metadata: Metadata = { title: "Captive portal" }

const usage = `import { CaptivePortal } from "@/components/captive-portal"

<CaptivePortal
  venue="Pune Airport"
  venueCode="PNQ"
  sessionNote="Free Wi-Fi for 4 hours on this device."
  onSendCode={async (phone) => {
    await fetch("/api/wifi/code", { method: "POST", body: JSON.stringify({ phone }) })
  }}
  onVerifyCode={async (code, phone) => {
    const res = await fetch("/api/wifi/verify", { method: "POST", body: JSON.stringify({ code, phone }) })
    if (!res.ok) throw new Error("wrong code") // shows the wrong-code state
    return res.json() // { expiresAt }
  }}
/>`

export default function Page() {
  return (
    <ComponentPage slug="captive-portal" usage={usage}>
      <CaptivePortalDemo />
    </ComponentPage>
  )
}
