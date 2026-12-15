import { defineCollection, reference, z } from 'astro:content';
import { countryContent, destination, place } from './content/models';
import { glob } from 'astro/loaders';
import { pruneEntry } from './content/prune';

// Each trip is one markdown file in src/trips/ — the filename becomes the
// URL slug (e.g. milano-2026.md -> /trips/milano-2026/). Structured page
// content (facts, the trip's own route map, the city intro) lives in
// frontmatter here. The markdown BODY is the long-form story itself,
// rendered as-is — use it for the actual narrative instead of (or as well
// as) the optional dayByDay/dishes/tips fields below.
const trips = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/trips' }),
  schema: z.preprocess(pruneEntry, z.object({
    title: z.string(),
    subtitle: z.string(),
    teaser: z.string(),
    dates: z.string(),
    stamp: z.string(),
    emoji: z.string(),
    badge: z.string(),
    // public/-relative path or remote URL — polaroid card photo
    image: z.string(),
    // CityIntro hero photo; falls back to `image` if omitted
    heroImage: z.string().optional(),
    // Small emoji "collage" scattered around the header title
    collage: z.array(z.string()).optional(),
    // higher = shown first on the home page
    order: z.number(),
    // ADM0_A3 code used to light this country up on the home globe
    countryCode: z.string().length(3),
    // this trip's own route-map view center [lat, lng]
    coords: z.tuple([z.number(), z.number()]),
    facts: z.array(z.object({ k: z.string(), v: z.string() })).optional(),
    pins: z.array(
      z.object({ n: z.string(), c: z.tuple([z.number(), z.number()]), e: z.string() })
    ),
    // Optional — a trip can use these structured sections, the markdown
    // body, or both. Omit any that don't apply.
    dayByDay: z
      .array(
        z.object({
          heading: z.string(),
          paragraphs: z.array(z.string()),
          // optional photo strip shown under this section's text
          images: z.array(z.string()).optional(),
        })
      )
      .optional(),
    dishes: z
      .array(
        z.object({
          emoji: z.string(),
          name: z.string(),
          description: z.string(),
          price: z.string(),
        })
      )
      .optional(),
    tips: z.array(z.string()).optional(),
    // Photo carousel shown right after "About the city" — the trip's
    // greatest hits, one photo + short caption per highlight.
    highlights: z
      .array(z.object({ image: z.string(), caption: z.string() }))
      .optional(),
    // Practical/logistics block rendered as a distinctly-styled accordion,
    // separate from the flowing story — booking, where we stayed, etc.
    booking: z
      .object({
        title: z.string().default('Booking the trip'),
        intro: z.array(z.string()).optional(),
        items: z.array(
          z.object({ heading: z.string(), body: z.array(z.string()) })
        ),
      })
      .optional(),
    // CityIntro intro blurb — history / what the city is known for, one string per paragraph
    about: z.array(z.string()),
    // hover/tap hotspots over the CityIntro hero photo
    hotspots: z.array(
      z.object({
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
        label: z.string(),
        info: z.string(),
      })
    ),
    // Atlas links: which destination guides this trip (journal) belongs to.
    // Ids are "<country>/<slug>", e.g. "ita/milan" -> src/destinations/ita/milan.md
    destinations: z.array(reference('destinations')).optional(),
    travelledWith: z.string().optional(),
  })),
});

// Country content - src/countries/<CODE>.md (e.g. ITA.md). Everything is
// optional: the page only shows what's filled in. The markdown body is the
// long-form "My notes on <country>" essay. Field docs: src/content/models.ts
const countryStories = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/countries' }),
  schema: z.preprocess(pruneEntry, countryContent),
});

// Destination guides - src/destinations/<country>/<slug>.md
// (a city, island, village, region or natural area). Body = optional diary text.
const destinations = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/destinations' }),
  schema: z.preprocess(pruneEntry, destination),
});

// Places & experiences - src/places/<country>/<destination>/<slug>.md
// (attractions, museums, restaurants, cafés, boutiques, hotels, experiences).
// One file per place, referenced from guides, itineraries and maps by id.
const places = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/places' }),
  schema: z.preprocess(pruneEntry, place),
});

// Record player songs - src/music/<CODE>.yaml (e.g. TUR.yaml), YouTube links.
const music = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/music' }),
  schema: z.preprocess(pruneEntry, z.object({
    tracks: z
      .array(z.object({ title: z.string(), artist: z.string().default(''), youtube: z.string().url() }))
      .default([]),
  })),
});

export const collections = { trips, countryStories, destinations, places, music };
