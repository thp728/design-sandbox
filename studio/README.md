# Studio

Experiments from `../experiments/`, rebuilt as React components and served as a [shadcn registry](https://ui.shadcn.com/docs/registry), so any project can install them with the shadcn CLI.

- **Stack**: Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, shadcn 4, pnpm
- **Run**: `pnpm install`, then `pnpm dev` and open http://localhost:3000
- **Build the registry**: `pnpm registry:build` writes `public/r/*.json` from `registry.json`. Run it after changing a registry component.

## Install a component elsewhere

With the studio running:

```sh
pnpm dlx shadcn@latest add http://localhost:3000/r/captive-portal.json
```

`captive-portal` brings `split-flap` with it. Once the studio is deployed, set `NEXT_PUBLIC_REGISTRY_URL` to its URL, and replace `http://localhost:3000` in `registry.json` (`homepage` and each `registryDependencies` URL), then rebuild the registry.

## Components

| Item | Files | From |
| --- | --- | --- |
| `split-flap` | `components/ui/split-flap.tsx` | `experiments/captive-portal` |
| `captive-portal` | `components/captive-portal.tsx` | `experiments/captive-portal` |

## Turning an experiment into a component

1. Write the component where it would land in a shadcn project: `components/ui/<name>.tsx` for primitives, `components/<name>.tsx` for larger pieces. Import `cn` from `@/lib/utils` and other registry items from their install paths, so the same imports work here and after install.
2. Keep demo-only parts (window chrome, mock backends, scripted takes) in `components/demo/`. They stay out of the registry.
3. Add the item to `registry.json` with its npm `dependencies` and its `registryDependencies`, then run `pnpm registry:build`.
4. Add an entry to `lib/catalog.ts` and a page at `app/components/<name>/page.tsx`.
5. Check it the way a user would get it: `pnpm lint`, `pnpm build`, then `shadcn add` into a fresh Next.js app and build that.

## Credits

- Inter, by Rasmus Andersson, SIL Open Font License 1.1 (`app/fonts/OFL-inter.txt`).
- `public/demo/aai-emblem.png`: the Airports Authority of India emblem, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Airports_authority_of_India_Logo.png) (CC BY-SA 4.0). The mark belongs to AAI. The demo uses it under the redesign exception in `../PRODUCT.md` and labels itself an unaffiliated concept. It's not part of any registry item.
