# Beyond the Box Escape Rooms

A modern marketing and booking-preview website for Beyond the Box Escape Rooms in Hastings, Hawke's Bay. The site presents the venue's three original rooms, supporting experiences, reviews, pricing, hours, and contact details in a responsive editorial design.

## Key Technologies

- TanStack Start and React 19
- TypeScript
- Tailwind CSS 4 tooling with a custom global CSS design system
- Lucide React icons
- Netlify deployment via the TanStack Start Netlify adapter

## Booking Experience

The homepage includes a four-step ticket builder for choosing a room, preferred date and time, group size, and reviewing the selection. A concert-style ticket updates throughout the flow and sits above the form instead of in a separate side panel. The final action opens the active Beyond the Box booking calendar to check live availability and confirm the booking.

## Local Development

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

The application runs on the port reported by Vite. For Netlify platform emulation, use:

```bash
netlify dev --port 8889
```

## Main Files

- `src/routes/index.tsx` — homepage content and booking interaction
- `src/routes/__root.tsx` — document metadata and font loading
- `src/styles.css` — complete visual system and responsive behavior
- `public/images/` — brand and venue photography

## BtB website (v2.0.0, 29 Nov 2026)

Everything on the site that can change — prices, player numbers, game times, opening hours,
phone/email/address, rooms, reviews and FAQs — is read live from the BtB app (Supabase).
See `src/lib/btb.ts`. The site version is `SITE_VERSION` in that file.

Build and publish:

1. `npm install` (first time only), then `npm run build`
2. Copy everything in `dist/client/` into `btb-app/new-site/` and push btb-app.

Where it lives is set at build time (see `vite.config.ts`):
`SITE_BASE` (default `/test/new-site/`), `APP_BASE` (default `/test/`), `SITE_URL`.
At go-live: `SITE_BASE=/ SITE_URL=https://www.btbescaperooms.co.nz/ npm run build`.
