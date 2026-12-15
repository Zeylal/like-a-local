# like a local ✈

Travel notes by Zeynep — non-touristy itineraries, local food spots, and maps from every trip.

## What's inside

```
src/trips/milano-2026.md      → one markdown file per trip — all content lives in its frontmatter
src/countries/ITA.md          → country content (at a glance, before you go, getting around, culture, my experience)
src/destinations/ita/milan.md → destination guides → /countries/ITA/milan/
src/places/ita/milan/*.md     → one file per place/restaurant/shop, reused across guides, itineraries and maps
src/content/models.ts         → the content models (every field documented)
src/components/atlas/         → place cards, callouts, at-a-glance tiles, itinerary days
src/lib/drafts.ts             → TODO:/VERIFY: draft markers (red in dev, hidden when published)
docs/                         → CONTENT-GUIDE, EDITORIAL-STYLE, TRIP-INTERVIEW (the questionnaire)
templates/                    → copy-paste starting files for a country, destination and place
src/pages/index.astro         → home page: hero title, 3D globe, trip cards
src/pages/countries/[code].astro → country pages (about, illustrated map, trips carousel, good to know)
src/pages/spin.astro          → "Where should you go next?" passport spin game
src/pages/trips/[slug].astro  → shared trip-page template (facts, day-by-day, food, route map, tips)
src/scripts/globe.js          → the home globe (flags, zoom-to-country, relief, clouds)
src/scripts/globe-models.js   → the low-poly 3D landmarks
src/data/countries.ts         → every country on the globe: info, cities, city coordinates, flag positions
src/data/music.ts             → songs for each country page's record player
src/content.config.ts         → the frontmatter schema — the source of truth for what fields a trip needs
src/styles/global.css         → all the site's CSS
public/Assets/                → photos (destination photos + your portrait)
public/globe/                 → globe texture + relief map (made by scripts/make-globe-*.py)
```

Astro, static output — no server/SSR needed. The home globe uses globe.gl + three.js (npm dependencies, bundled); trip-page maps use Leaflet via CDN.

## Local dev

```
npm install
npm run dev       # http://localhost:4321
npm run build     # → dist/
npm run preview   # preview the production build locally
```

## Deploy to Vercel (separate from the portfolio!)

1. Create a **new** GitHub repo (e.g. `like-a-local`) — do NOT put this in the portfolio repo.
2. Push these files.
3. On vercel.com → **Add New… → Project** → import `like-a-local`.
4. Framework preset: **Astro** (auto-detected). Deploy.
5. Done — it gets its own URL like `like-a-local.vercel.app`, completely independent from the portfolio project.

Optional: in the Vercel project → Settings → Domains, you can later add a subdomain of your portfolio's domain, e.g. `travels.yourname.com`.

## Adding a destination guide

See **docs/CONTENT-GUIDE.md**: answer the questions in docs/TRIP-INTERVIEW.md, and Claude builds the guide from the templates. Red `TODO:`/`VERIFY:` markers show what's still missing while you run `npm run dev`.

## Adding a new trip

Ask Claude 🙂 — bring your notes (what you did, where you ate, budget) and ask it to:

1. Create `src/trips/<place-year>.md` and fill in the fields documented in `src/content.config.ts` (title, dates, facts, day-by-day, dishes, tips, pins, the `about`/`hotspots` city intro, etc).
2. If that country was previously in `src/data/comingSoonCountries.ts`, remove its entry — it's now picked up automatically from the trip's `countryCode`.

That's it — no manual edits to `index.astro` needed. The polaroid card and the globe highlight are both generated automatically from the collection, sorted by the `order` field (higher = shown first).

## The "About the city" hotspots

Each trip page opens with a hero photo (`heroImage`, falls back to `image` if omitted) and an `about` intro (array of paragraph strings). `hotspots` is an array of `{ x, y, label, info }`, where `x`/`y` are 0–100 percentages positioning a small dot over the hero photo — hover (or tap, or Tab to it) to reveal the info card.

## A note on inline HTML

`dayByDay[].paragraphs`, `dishes[].description`, `tips`, and `about` are plain strings that may contain inline `<b>`/`<i>` tags (rendered as real HTML, not escaped) — this preserves the site's original hand-written emphasis styling without needing a markdown-in-YAML parser.

## Replacing the placeholder photos

`image`/`heroImage` in a trip's frontmatter point at a file in `public/Assets/` (referenced as `/Assets/<file>`) or a remote URL. Milano currently borrows existing Italy/Rome photos as a stand-in since there's no dedicated Milano photo yet — swap them for the real thing whenever you have it.

## Admin mode

Online editor at `/keystatic` (forms for trips, countries, guides, places and record-player songs). Setup and tips: [docs/ADMIN.md](docs/ADMIN.md).
