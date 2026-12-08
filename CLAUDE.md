# like a local - notes for Claude

A personal travel atlas (Astro, static). Content model: World → Country → Destination → Place. Read `docs/CONTENT-GUIDE.md` before touching content, and `docs/EDITORIAL-STYLE.md` before writing any copy.

## Authenticity rules (non-negotiable)
- Never invent Zeynep's experiences, opinions, memories, visits, meals, hotels or purchases. Missing personal info → `TODO: question`.
- A place is `status: tested` only if she went. Labels like `favourite` or `overrated` only if she said so.
- `budget.actual` holds real spending only. Estimates go in `budget.estimate`.
- Unconfirmed facts → `VERIFY: ...`. Time-sensitive info gets a `checked:` date. Prefer official sources.
- A plan is not a visit: itineraries from plans stay `actualDraft: true` until she confirms.

## Workflow
- New trip: use the questions in `docs/TRIP-INTERVIEW.md`, then the files in `templates/`.
- Preview with `npm run dev`. Red markers = things to fill in; they are stripped from production builds.
- Deliver work on a branch as a pull request, not a push to main.
