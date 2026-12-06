import Link from "next/link"

import { CopyCommand } from "@/components/site/copy-command"
import { catalog, installCommand } from "@/lib/catalog"

export function ComponentPage({
  slug,
  usage,
  children,
}: {
  slug: string
  usage: string
  children: React.ReactNode
}) {
  const entry = catalog.find((c) => c.slug === slug)!
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14">
      <Link href="/" className="text-sm text-white/50 hover:text-white/80">
        ← Studio
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-[-0.025em]">{entry.title}</h1>
      <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-white/60">{entry.summary}</p>

      <section className="mt-10">{children}</section>

      <section className="mt-14 grid max-w-3xl gap-4">
        <h2 className="text-lg font-semibold">Install</h2>
        <CopyCommand command={installCommand(slug)} />
        <h2 className="mt-6 text-lg font-semibold">Use</h2>
        <pre className="overflow-x-auto rounded-lg bg-white/[0.04] p-4 font-mono text-[13px] leading-relaxed text-white/80 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.07)]">
          <code>{usage}</code>
        </pre>
        {entry.experiment && (
          <p className="text-sm text-white/45">
            From the experiment in <code className="font-mono">{entry.experiment}</code>.
          </p>
        )}
      </section>
    </main>
  )
}
