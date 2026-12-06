import Link from "next/link"

import { catalog } from "@/lib/catalog"

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-20">
      <h1 className="text-3xl font-semibold tracking-[-0.025em]">Studio</h1>
      <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-white/60">
        Experiments from the design sandbox, rebuilt as components you can install with the shadcn CLI.
      </p>
      <ul className="mt-12 divide-y divide-white/[0.07] border-y border-white/[0.07]">
        {catalog.map((c) => (
          <li key={c.slug}>
            <Link href={`/components/${c.slug}`} className="group flex items-baseline gap-6 py-5">
              <span className="w-40 shrink-0 font-medium group-hover:text-[#ffc20e]">{c.title}</span>
              <span className="text-[15px] leading-relaxed text-white/55">{c.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
