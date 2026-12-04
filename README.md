# The Deep-Sea Archive — Sanjeewa Liyanage

An interactive underwater dive through my work. A procedural ROV guides visitors past
project capsules, experience log stations, a skills equipment station and a contact
beacon, all in one persistent React Three Fiber canvas with an accessible HTML layer.

Next.js 16 (App Router) · React 19 · three.js · @react-three/fiber · @react-three/drei · Tailwind v4.

## Run and build

```bash
npm install
npm run dev            # http://localhost:3000  (use `npm run dev -- --port 3200` for another port)
npm run build          # production build
npm run start          # serve the production build
npm run lint
npx tsc --noEmit
```

No API keys, paid services or external model files are needed. The 3D scene is entirely
procedural; the only static assets are `public/sanjeewa_pro.png` (portrait) and the fonts
that `next/font` downloads at build time.

## Edit content

| What | Where |
| --- | --- |
| Profile, about, education, projects, experience, skills, email/GitHub/LinkedIn | `data/portfolio.json` (also editable via the hidden admin overlay, Ctrl+Shift+A) |
| Which 3 projects sit in the capsules, and their exhibit form (phone / console / architecture) | `CAPSULE_ASSIGNMENTS` in `src/content/portfolio.ts` |
| Experience order | `EXPERIENCE_ORDER` in `src/content/portfolio.ts` |
| CV download | put the file in `public/` and set `CV_URL` in `src/content/portfolio.ts` |
| Tagline, skill group names | `TAGLINE`, `SKILL_GROUP_LABELS` in `src/content/portfolio.ts` |
| Placeholder wording | `PLACEHOLDER` in `src/content/portfolio.ts` |
| Content types | `src/content/types.ts` |

Projects accept optional fields in `data/portfolio.json`: `purpose`, `role`,
`screenshots: [{ "src": "/shots/x.png", "alt": "…" }]`, `demoUrl`, `githubUrl`.
Missing fields render as clearly marked "to be added" placeholders; missing links are hidden.

## Code map

```
src/content/            typed portfolio content (no scene code)
src/components/dive/
  DeepSeaArchive.tsx    root: global listeners, canvas + HTML layer
  journey/              shared state (store.ts), actions, route + object layout (world.ts, zones.ts)
  scene/                canvas, single camera controller, ocean, drone, capsules, stations, atmosphere
  ui/                   top bar, depth gauge, area cards, detail dialog, text view
  audio.ts              optional generated ambient sound (off by default)
```

Interaction model: one shared journey progress value (from page scroll) drives the only
camera controller (`scene/CameraRig.tsx`). The interaction state is `exploring`, `focusing`
or `reading`. Opening an object saves the route position, locks route scrolling, moves to an
inspection view and opens a modal panel. Closing or Escape restores the position.

## Accessibility and fallbacks

- Every 3D object has an HTML button in the area card; all sections are in the top navigation.
- "Text view" shows all content as a plain document. It is used automatically when WebGL is
  unavailable, the renderer fails, or JavaScript is disabled.
- `prefers-reduced-motion` (or the "Reduce motion" toggle) removes camera travel and ambient motion.
- "Low effects" lowers resolution and particle and fish counts (on by default for touch devices).

## Deploying to Netlify

The home page is prerendered as static HTML. The repo also keeps the `/api/portfolio` route
used by the admin overlay, so deploy it as a normal Next.js site on Netlify (Netlify detects
Next.js and applies its adapter automatically; build command `npm run build`). `netlify.toml`
only holds the domain redirect. Set `ADMIN_PASSKEY` in the Netlify environment if the admin
overlay is used.
