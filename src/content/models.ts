// Content models for the travel atlas: World → Country → Destination → Place.
//
// Three kinds of information are kept apart on purpose:
//   • facts      - stable, reusable (capital, plug type, what a building is)
//   • practical  - time-sensitive (prices, hours, booking) → always carries `checked`
//   • mine       - personal (experience, opinion, memories) → only ever written by Zeynep
//
// Every field is optional unless noted. Empty sections never render.
//
// Draft markers (any text field):
//   "TODO: question for Zeynep"   → personal info still missing
//   "VERIFY: a fact to re-check"  → written, but not yet confirmed against a source
// Both show in RED while developing (npm run dev) and are hidden on the
// published site. See docs/CONTENT-GUIDE.md.
import { z } from 'astro/zod';
import { reference } from 'astro:content';
import { LABELS, PLACE_CATEGORIES, DESTINATION_TYPES } from './constants';
export { LABELS, PLACE_CATEGORIES, EAT_CATEGORIES, DESTINATION_TYPES } from './constants';

const text = z.string();
const paras = z.array(z.string());

// ---------- shared editorial features ----------


const photo = z.object({ src: text, caption: text.optional() });

// Recurring personal features. They appear in context on the page
// (never all bunched together), only when filled in.
const features = z
  .object({
    favouriteMoment: text.optional(), // "My favourite moment"
    worthTheDetour: z.object({ text, place: reference('places').optional() }).optional(),
    notWorthTheHype: z.object({ text, place: reference('places').optional() }).optional(),
    throughMyLens: z.array(photo).optional(), // curated photography
    broughtHome: z.array(z.object({ item: text, where: text.optional(), note: text.optional() })).optional(),
    nobodyToldMe: z.array(text).optional(),
    ifIWentBack: text.optional(),
    addressBook: z.array(reference('places')).optional(), // favourite independent addresses
  })
  .optional();

// ---------- Country (src/countries/<CODE>.md) ----------
export const countryContent = z.object({
  tagline: text.optional(),
  cityStats: z.array(z.object({ name: text, stats: text })).optional(),

  // Introduction
  intro: paras.optional(), // short editorial introduction
  impression: paras.optional(), // mine: personal impression
  whyGo: paras.optional(), // what makes it worth visiting

  glance: z
    .object({
      capital: text.optional(),
      language: text.optional(),
      currency: text.optional(),
      timezone: text.optional(),
      duration: text.optional(), // recommended length of a trip
      bestTime: text.optional(),
      affordability: text.optional(),
    })
    .optional(),

  beforeYouGo: z
    .object({
      visa: z.array(z.object({ for: text, text })).optional(), // per nationality
      money: text.optional(), // currency, cash & cards
      internet: text.optional(), // SIM, eSIM
      apps: z.array(z.object({ name: text, for: text })).optional(),
      safety: text.optional(),
      scams: text.optional(),
      etiquette: text.optional(),
      dress: text.optional(),
      tipping: text.optional(),
      plugs: text.optional(),
      other: z.array(text).optional(),
      checked: text.optional(), // when the above was last verified
    })
    .optional(),

  gettingAround: z
    .object({
      publicTransport: text.optional(),
      taxis: text.optional(),
      carRental: text.optional(),
      intercity: text.optional(),
      airport: text.optional(),
      checked: text.optional(),
    })
    .optional(),

  culture: z
    .object({
      specialities: z.array(z.object({ name: text, note: text.optional() })).optional(),
      particularities: text.optional(),
      traditions: text.optional(),
      crafts: text.optional(), // traditional crafts & authentic souvenirs
    })
    .optional(),

  experience: z
    .object({
      surprised: text.optional(),
      loved: text.optional(),
      challenging: text.optional(),
      wishIKnew: text.optional(),
    })
    .optional(),

  // "Explore <country>" cards, written by hand (replace the automatic
  // destination-guide cards when present)
  explore: z
    .array(
      z.object({
        title: text,
        with: text.optional(),
        when: text.optional(),
        duration: text.optional(),
        summary: text.optional(),
        tags: z.array(text).optional(),
        link: text.optional(), // page the card opens (a trip, a guide...)
        image: text.optional(),
      })
    )
    .optional(),

  features,
  sources: z.array(text).optional(), // where researched info came from
});

// ---------- Destination (src/destinations/<country>/<slug>.md) ----------
const stop = z.object({
  time: text.optional(),
  text,
  place: reference('places').optional(),
});
const day = z.object({ title: text, note: text.optional(), stops: z.array(stop) });


export const destination = z.object({
  name: text,
  country: z.string().length(3), // ADM0_A3, e.g. "ITA"
  region: text.optional(),
  type: z.enum(DESTINATION_TYPES).default('city'),
  // draft = only visible in `npm run dev`; flip to published when ready
  status: z.enum(['draft', 'published']).default('draft'),
  coords: z.tuple([z.number(), z.number()]),
  // the story's own title, blog-style (e.g. "Death on the Nile, Breakfast at the Pyramids")
  headline: text.optional(),
  subtitle: text.optional(),
  summary: text.optional(), // one or two lines for the country page card
  hero: text.optional(),
  card: text.optional(), // photo for the country page card (falls back to hero)
  order: z.number().default(0),
  // a guide that spans several others (e.g. one trip over two cities): their
  // places, itinerary days, bookings, dishes and tips are shown here too
  includes: z.array(reference('destinations')).optional(),

  // A. Introduction
  intro: paras.optional(), // mine: atmosphere, personal introduction
  visits: z
    .array(
      z.object({
        when: text,
        duration: text.optional(),
        with: text.optional(),
        trip: reference('trips').optional(), // the full journal, if written up
      })
    )
    .optional(),

  // B. At a glance
  glance: z
    .object({
      days: text.optional(),
      dailyBudget: text.optional(),
      bestTime: text.optional(),
      walkability: text.optional(),
      transport: text.optional(),
      kind: text.optional(), // type of destination, in words
      recommendFor: text.optional(),
    })
    .optional(),

  // C. What to see & D. Where to eat come from the places collection
  //    (every place whose `destination` is this one), grouped by category.
  dishes: z.array(z.object({ name: text, note: text.optional() })).optional(),

  // E. Where to stay
  stay: z
    .object({
      stayedAt: text.optional(), // mine: name of the place I stayed
      stayedAtPlace: reference('places').optional(),
      opinion: text.optional(), // mine
      link: text.optional(),
      areas: z
        .array(
          z.object({
            name: text,
            verdict: z.enum(['stayed', 'recommended', 'fine', 'avoid']).optional(),
            pros: text.optional(),
            cons: text.optional(),
          })
        )
        .optional(),
    })
    .optional(),

  // F. What to book in advance
  bookAhead: z
    .array(
      z.object({
        what: text,
        level: z.enum(['required', 'recommended', 'no-need']),
        ahead: text.optional(), // suggested advance period
        link: text.optional(), // official booking link
        place: reference('places').optional(),
        note: text.optional(),
      })
    )
    .optional(),
  bookAheadChecked: text.optional(),

  // G. Itinerary - what I actually did vs what I'd now recommend
  itinerary: z
    .object({
      actual: z.array(day).optional(),
      actualNote: text.optional(),
      // true = it's the plan, not yet confirmed as what really happened (dev only)
      actualDraft: z.boolean().default(false),
      recommended: z.array(day).optional(),
      recommendedNote: text.optional(),
      // true = suggested by Claude from my notes, not yet approved by me (dev only)
      recommendedDraft: z.boolean().default(false),
    })
    .optional(),

  // H. My travel diary = the markdown body (+ any linked trip journals)

  // I. Things I wish I knew
  wishIKnew: z
    .array(
      z.object({
        kind: z.enum(['mistake', 'trap', 'surprise', 'practical', 'next-time']),
        text,
      })
    )
    .optional(),

  // J. Budget - actual (mine) and estimates kept strictly apart
  budget: z
    .object({
      currency: text.optional(),
      actual: z.array(z.object({ item: text, amount: text, note: text.optional() })).optional(),
      actualTotal: text.optional(),
      estimate: z.array(z.object({ item: text, amount: text, note: text.optional() })).optional(),
      estimateTotal: text.optional(),
      checked: text.optional(),
    })
    .optional(),

  features,
  sources: z.array(text).optional(),
});

// ---------- Place / experience (src/places/<country>/<destination>/<slug>.md) ----------


export const place = z.object({
  name: text,
  category: z.enum(Object.keys(PLACE_CATEGORIES) as [keyof typeof PLACE_CATEGORIES]),
  subcategory: text.optional(),
  destination: reference('destinations'),
  neighbourhood: text.optional(),
  address: text.optional(),
  coords: z.tuple([z.number(), z.number()]).optional(),
  photo: text.optional(),
  photos: z.array(photo).optional(),
  order: z.number().default(0),

  // tested = I went; researched = a suggestion I haven't tried myself
  status: z.enum(['tested', 'researched']),
  visitedOn: text.optional(),
  labels: z.array(z.enum(LABELS)).optional(), // my opinion, not popularity

  // facts
  summary: text.optional(), // short description
  context: text.optional(), // historical / cultural context
  why: text.optional(), // why it's worth visiting

  // mine
  experience: text.optional(),
  recommendation: text.optional(),

  // practical (time-sensitive)
  practical: z
    .object({
      price: text.optional(),
      hours: text.optional(),
      duration: text.optional(),
      bestTime: text.optional(),
      reservation: z
        .object({
          level: z.enum(['required', 'recommended', 'no-need']),
          note: text.optional(),
        })
        .optional(),
      website: text.optional(),
      booking: text.optional(),
      maps: text.optional(),
      tips: z.array(text).optional(),
      accessibility: text.optional(),
      photography: text.optional(),
      checked: text.optional(), // date practical info was last verified
    })
    .optional(),
});
