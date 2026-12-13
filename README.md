# Lunacy

**SVG-first design editor in the browser** — boards, layers, cloud sync, and soft multiplayer collaboration.

![Lunacy landing](docs/screenshots/01-landing.png)

## Screenshots

| Landing | Sign in |
| --- | --- |
| ![Landing](docs/screenshots/01-landing.png) | ![Sign in](docs/screenshots/02-login.png) |

| Workspace | Editor |
| --- | --- |
| ![Workspace](docs/screenshots/03-workspace.png) | ![Editor](docs/screenshots/04-editor.png) |

## Features

- **Canvas** — frames/boards, shapes, text, images, layers, pan/zoom
- **Cloud files** — Convex auth + durable file storage (not localStorage-only)
- **Collaboration** — presence, soft shape locks + overlays, room bar with invite link
- **Share links** — public view-only `/s/[token]` (+ embed)
- **Export** — SVG, PNG, JSON, print, and more from the editor menu
- **Media APIs** — Go routes for colors, fonts, icons, photos, patterns, gradients, …
- **Hybrid collab compute** — Go `/api/collab/ops` for shape-op compact/apply; Convex for realtime SoT

## Stack

| Layer | Tech |
| --- | --- |
| App | Next.js 16 · React 19 · Tailwind CSS v4 · Zustand |
| Realtime / DB | Convex (auth, files, presence, locks, comments) |
| Compute APIs | Go route handlers under `src/app/api/**/route.go` |
| Editor extras | Lucide · @xyflow/react MiniMap · TanStack Query / Hotkeys |

## Quick start

```bash
npm install
npm run dev
```

Opens [http://localhost:3000](http://localhost:3000) (Next) and runs `convex dev` alongside.

### Environment

Copy / set at least:

- `NEXT_PUBLIC_CONVEX_URL` — Convex deployment URL (local or cloud)
- `CONVEX_DEPLOYMENT` — Convex deployment name
- `SITE_URL` — public origin for SEO / share previews (production)

### Scripts

```bash
npm run dev          # frontend + Convex
npm run build        # production build
npm test             # Vitest + Go API tests
npm run test:unit    # Vitest only
npm run test:go      # go test ./__tests__/api/...
```

## Collaboration (product rules)

Documented in `src/lib/collab.ts`:

- **Sync:** shape-level ops now (field-level later)
- **Locks:** soft + overlay (warn, do not hard-block)
- **Text:** temporary lock while editing; CRDT text later
- **Editors:** soft limit **10** concurrent editors per file
- **Snapshots:** every **50** ops or **10s** idle

**Go + Convex split:** Convex owns auth, presence, locks, comments, and durable file state. Go `/api/collab/ops` validates/compacts/applies shape ops and returns snapshot hints.

## Project layout

```
src/app/                 # Next.js App Router
src/app/api/**/route.go  # Go HTTP APIs (media + collab ops)
src/components/editor/   # Canvas chrome, collab UI, panels
convex/                  # Schema, files, presence, locks, shares
src/lib/crdt/            # Shape-op foundation (TS)
docs/screenshots/        # README images
```

## SEO / deploy

Set `SITE_URL` to the public `https://…` origin before production build. Workspace and private files stay `noindex`.

## License

Private / unpublished unless otherwise noted.
