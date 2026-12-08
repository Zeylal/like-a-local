# Content guide - how the travel atlas is organised

**World → Country → Destination → Place.** Each level is a folder of small markdown files. Nothing has to be complete: empty fields and sections simply don't show on the site.

| Level | File | Shows up at |
|---|---|---|
| Country | `src/countries/<CODE>.md` (e.g. `ITA.md`) + the basics in `src/data/countries.ts` | `/countries/ITA/` |
| Destination (city, island, village, region, natural area) | `src/destinations/<code>/<slug>.md` | `/countries/ITA/milan/` |
| Place or experience (sight, museum, restaurant, café, shop, hotel...) | `src/places/<code>/<destination>/<slug>.md` | cards on its destination page, itinerary links, map pins |
| Trip journal (one visit, long-form story) | `src/trips/<slug>.md` | `/trips/<slug>/`, linked from the destinations it covers |

Every field is documented in **`src/content/models.ts`**. Copy-paste starting points are in **`templates/`**.

## Three kinds of information, kept apart

- **Facts** are stable and reusable: capital, plug type, what a building is. Fields: `summary`, `context`, `glance`...
- **Practical** information is time-sensitive: prices, hours, booking. It always carries a `checked:` date, which the page shows.
- **Mine** is personal: experiences, opinions, memories. Fields: `experience`, `recommendation`, `intro`, `features`, `stay.opinion`, `budget.actual`... **Only Zeynep writes these.** Claude may polish wording, but never invents.

## Draft markers (shown in red while developing)

| Write | Means | Dev (`npm run dev`) | Published site |
|---|---|---|---|
| `TODO: question` | Personal info still missing | Red **✎ Needs info** | Hidden |
| `VERIFY: fact` | Written but not yet confirmed against a source | Text + red **needs verification** | Hidden |
| `Some text. TODO: question` | Text is fine, a detail is missing | Text + red note | Text only |

Each page also shows a dev-only **"N things still to fill in or check"** list at the top.

- `status: draft` on a destination keeps the whole guide local-only. Set `status: published` when it's ready.
- `itinerary.actualDraft: true` means "this is the plan, not confirmed as what really happened".
- `itinerary.recommendedDraft: true` means "suggested from my notes, not yet approved".
- To preview drafts on a deployed build, set `PUBLIC_SHOW_DRAFTS=true`.

## Places: tested vs researched

Every place says `status: tested` (I went) or `status: researched` (a suggestion I haven't tried). The card shows **✓ Tried & tested** or **⌕ Researched, not tried yet**. Never mark a place `tested` unless Zeynep went there.

**Labels** are my opinion, not popularity: `must-see`, `favourite`, `hidden-gem`, `worth-the-detour`, `book-ahead`, `overrated`, `free`.

**Categories** decide the section a place appears in on the destination page:
- See & do: `sight`, `history`, `museum`, `architecture`, `nature`, `experience`, `photo-spot`, `shopping`, `neighbourhood`
- Eat & drink: `restaurant`, `cafe`, `bar`, `market`
- Stay: `stay`

A place is written once and referenced by id (`ita/milan/duomo`) from itineraries, "book ahead", the address book and features. It is never copied.

## Recurring editorial features (`features:` on a country or destination)

| Field | Shown as | Appears |
|---|---|---|
| `favouriteMoment` | 💛 My favourite moment | after the intro / in My experience |
| `worthTheDetour` | 🧭 Worth the detour | end of "See & do" |
| `notWorthTheHype` | 🙃 Not worth the hype | end of "See & do" |
| `throughMyLens` | 📷 Through my lens | in the travel diary |
| `broughtHome` | 🧺 What I brought home | after shopping |
| `nobodyToldMe` | 🤫 Things nobody told me | in "Wish I knew" |
| `ifIWentBack` | 🔁 If I went back | end of the page |
| `addressBook` | 📇 My little address book | end of "Eat & drink" |

## Adding a new destination - the workflow

1. Answer the questions in **`docs/TRIP-INTERVIEW.md`** in a chat with Claude. Rough notes, voice-memo transcripts, booking confirmations, PDFs and photos are all fine.
2. Claude creates the destination file, one file per place, and the itinerary and diary from your answers. Facts are researched (official sites first) and dated. Your personal parts use only what you said; anything missing becomes a `TODO:`.
3. Put photos in `public/Assets/<Country>/<Destination>/` and reference them as `/Assets/...`.
4. Check the page with `npm run dev`. Fix or answer the red markers.
5. Set `status: published`, then commit on a branch and open a pull request.

New country? Add its basics to `src/data/countries.ts` (name, emoji, flag, cities and their coordinates in `cityCoords`), its outline to `src/data/country-shapes.json` (Natural Earth 50m, see the git history), and optionally `src/countries/<CODE>.md`.

The voice and wording rules are in **`docs/EDITORIAL-STYLE.md`**.
