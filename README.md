# Lunacy (Next.js)

Lokálny **SVG-first vektorový editor** priamo v prehliadači.

- Dashboard súborov + lokálne účty (`/login`, `/register`) v prehliadači (`localStorage`)

## Spustenie

```bash
npm install
npm run dev
```

→ [http://localhost:3000](http://localhost:3000)

## SEO pri nasadení

Pred produkčným buildom nastav `SITE_URL` na verejnú adresu aplikácie (vrátane `https://`). Z nej sa vytvorí kanonická URL, odkaz na náhľad pri zdieľaní a sitemap. Bez nastavenej domény stránka neposiela kanonickú URL ani obrázok s odkazom na localhost. Workspace a jednotlivé lokálne súbory používajú `noindex`.

## Čo vie

- Dashboard súborov (localStorage)
- Editor: boards, rect, ellipse, text
- Layers + properties panel
- Pan (H) / zoom / drag
- Export JSON
- Klávesy: `V` select · `H` hand · `F` board · `R` rect · `O` ellipse · `T` text · `⌫` delete

## Stack

Next.js 16 · React 19 · Tailwind v4 · Zustand · Lucide
