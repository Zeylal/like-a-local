// Online editor for the site: open /keystatic (locally: http://localhost:4321/keystatic).
//
// Locally it edits the files on disk. On the live site it logs in with
// GitHub and every "Save" becomes a commit on main, which Vercel then
// republishes - see docs/ADMIN.md for the one-time GitHub setup.
//
// These forms mirror src/content/models.ts and src/content.config.ts field
// for field: when you add a field there, add it here too, otherwise saving
// from the editor would drop it from the file.
import { config, collection, fields } from '@keystatic/core';
import { LABELS, PLACE_CATEGORIES, DESTINATION_TYPES } from './src/content/constants';

// ---------- small helpers ----------
const text = (label: string, description?: string) => fields.text({ label, description });
const long = (label: string, description?: string) => fields.text({ label, description, multiline: true });
const paras = (label: string, description?: string) =>
  fields.array(long('Paragraph'), { label, description, itemLabel: (p) => p.value.slice(0, 70) || 'Paragraph' });
const list = (label: string, item = 'Item', description?: string) =>
  fields.array(text(item), { label, description, itemLabel: (p) => p.value || item });
const coords = (label = 'Coordinates [latitude, longitude]') =>
  fields.array(fields.number({ label: 'Number' }), {
    label,
    description: 'Two numbers: latitude first, then longitude (right-click a spot in Google Maps to copy them).',
    validation: { length: { min: 2, max: 2 } },
    itemLabel: (p) => String(p.value ?? ''),
  });
const optCoords = (label = 'Coordinates [latitude, longitude]') =>
  fields.array(fields.number({ label: 'Number' }), {
    label,
    description: 'Optional. Two numbers: latitude, then longitude.',
    itemLabel: (p) => String(p.value ?? ''),
  });
// "—" = not set (empty values are dropped before the site reads them)
const choice = (label: string, values: readonly string[], optional = true, description?: string) =>
  fields.select({
    label,
    description,
    options: [...(optional ? [{ label: '—', value: '' }] : []), ...values.map((v) => ({ label: v, value: v }))],
    defaultValue: optional ? '' : values[0],
  });
const place = (label = 'Linked place') => fields.relationship({ label, collection: 'places' });
const body = (label: string) => fields.markdoc({ label, extension: 'md' });
const nested = (label: string) =>
  fields.slug({
    name: { label },
    slug: {
      label: 'File path',
      description: 'Folder + name, lowercase with dashes, e.g. egy/cairo/khan-el-khalili',
      validation: { pattern: { regex: /^[a-z0-9-]+(\/[a-z0-9-]+)*$/, message: 'lowercase letters, numbers, dashes and /' } },
    },
  });

const DRAFT_HELP = 'Start a text with "TODO:" (info still missing) or "VERIFY:" (needs checking): it shows in red only in the preview and is hidden on the live site.';

const photoList = (label: string) =>
  fields.array(fields.object({ src: text('Image path or URL'), caption: text('Caption') }), {
    label,
    itemLabel: (p) => p.fields.caption.value || p.fields.src.value || 'Photo',
  });

const features = fields.object(
  {
    favouriteMoment: long('My favourite moment'),
    worthTheDetour: fields.object({ text: long('Text'), place: place() }, { label: 'Worth the detour' }),
    notWorthTheHype: fields.object({ text: long('Text'), place: place() }, { label: 'Not worth the hype' }),
    throughMyLens: photoList('Through my lens (photos)'),
    broughtHome: fields.array(
      fields.object({ item: text('What'), where: text('Where from'), note: text('Note') }),
      { label: 'What I brought home', itemLabel: (p) => p.fields.item.value || 'Item' }
    ),
    nobodyToldMe: list('What nobody told me', 'Thing'),
    ifIWentBack: long('If I went back'),
    addressBook: fields.multiRelationship({ label: 'My address book (favourite places)', collection: 'places' }),
  },
  { label: 'My recurring features' }
);

const day = fields.object({
  title: text('Day title'),
  note: text('Note'),
  stops: fields.array(
    fields.object({ time: text('Time'), text: text('What'), place: place() }),
    { label: 'Stops', itemLabel: (p) => `${p.fields.time.value} ${p.fields.text.value}`.trim() || 'Stop' }
  ),
});
const days = (label: string) => fields.array(day, { label, itemLabel: (p) => p.fields.title.value || 'Day' });
const money = (label: string) =>
  fields.array(fields.object({ item: text('Item'), amount: text('Amount'), note: text('Note') }), {
    label,
    itemLabel: (p) => `${p.fields.item.value} ${p.fields.amount.value}`.trim() || 'Line',
  });

export default config({
  // live site: GitHub (log in, every save = a commit on main).
  // local preview: edits files on disk - unless PUBLIC_KEYSTATIC_GITHUB=true,
  // which is only needed once for the GitHub setup (docs/ADMIN.md).
  storage:
    import.meta.env.PROD || import.meta.env.PUBLIC_KEYSTATIC_GITHUB === 'true'
      ? { kind: 'github', repo: { owner: 'Zeylal', name: 'like-a-local' } }
      : { kind: 'local' },
  ui: {
    brand: { name: 'Travel like a local' },
    navigation: {
      Journal: ['trips'],
      Atlas: ['countries', 'destinations', 'places'],
      Extras: ['music'],
    },
  },
  collections: {
    // ---------------- trips (journal) ----------------
    trips: collection({
      label: 'Trips (journal)',
      path: 'src/trips/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['dates'],
      schema: {
        title: fields.slug({ name: { label: 'Title' }, slug: { label: 'URL name', description: 'e.g. milano-2026 → /trips/milano-2026/' } }),
        subtitle: text('Subtitle'),
        teaser: long('Teaser (home page card)'),
        dates: text('Dates', 'e.g. August 2026'),
        stamp: text('Stamp on the photo', 'e.g. Aug 2026'),
        emoji: text('Emoji'),
        badge: text('Badge', 'e.g. A favourite ✧'),
        image: text('Card photo (path or URL)', 'e.g. /Assets/Italy/photo.jpg'),
        heroImage: text('Hero photo (optional, falls back to card photo)'),
        collage: list('Emoji collage', 'Emoji'),
        order: fields.integer({ label: 'Order (higher = first on the home page)', defaultValue: 0, validation: { isRequired: true } }),
        countryCode: text('Country code (3 letters)', 'e.g. ITA'),
        coords: coords('Map centre [latitude, longitude]'),
        travelledWith: text('Travelled with'),
        destinations: fields.multiRelationship({ label: 'Destination guides this trip belongs to', collection: 'destinations' }),
        facts: fields.array(fields.object({ k: text('Label'), v: text('Value') }), {
          label: 'Quick facts',
          itemLabel: (p) => p.fields.k.value || 'Fact',
        }),
        pins: fields.array(
          fields.object({ n: text('Name'), c: coords(), e: text('Emoji') }),
          { label: 'Route map pins', itemLabel: (p) => `${p.fields.e.value} ${p.fields.n.value}`.trim() || 'Pin' }
        ),
        about: paras('About the city (paragraphs)'),
        hotspots: fields.array(
          fields.object({
            x: fields.number({ label: 'x (% from left)' }),
            y: fields.number({ label: 'y (% from top)' }),
            label: text('Label'),
            info: long('Info'),
          }),
          { label: 'Hotspots on the hero photo', itemLabel: (p) => p.fields.label.value || 'Hotspot' }
        ),
        highlights: fields.array(fields.object({ image: text('Photo (path or URL)'), caption: text('Caption') }), {
          label: 'Highlights carousel',
          itemLabel: (p) => p.fields.caption.value || 'Highlight',
        }),
        dayByDay: fields.array(
          fields.object({ heading: text('Heading'), paragraphs: paras('Paragraphs'), images: list('Photos', 'Photo path or URL') }),
          { label: 'Day by day', itemLabel: (p) => p.fields.heading.value || 'Day' }
        ),
        dishes: fields.array(
          fields.object({ emoji: text('Emoji'), name: text('Name'), description: long('Description'), price: text('Price') }),
          { label: 'Dishes', itemLabel: (p) => p.fields.name.value || 'Dish' }
        ),
        tips: list('Tips', 'Tip'),
        booking: fields.object(
          {
            title: text('Title', 'e.g. Booking the trip'),
            intro: paras('Intro'),
            items: fields.array(fields.object({ heading: text('Heading'), body: paras('Text') }), {
              label: 'Accordion items',
              itemLabel: (p) => p.fields.heading.value || 'Item',
            }),
          },
          { label: 'Booking & logistics' }
        ),
        body: body('The story'),
      },
    }),

    // ---------------- countries ----------------
    countries: collection({
      label: 'Countries',
      path: 'src/countries/*',
      slugField: 'code',
      format: { contentField: 'body' },
      schema: {
        code: fields.slug({
          name: { label: 'Country code', description: '3 letters, e.g. ITA' },
          slug: { label: 'File name', generate: (n) => n.toUpperCase(), validation: { pattern: { regex: /^[A-Z]{3}$/, message: '3 capital letters' } } },
        }),
        tagline: text('Tagline', DRAFT_HELP),
        cityStats: fields.array(fields.object({ name: text('City'), stats: text('Stats') }), {
          label: 'City stats',
          itemLabel: (p) => p.fields.name.value || 'City',
        }),
        intro: paras('Introduction'),
        impression: paras('My impression'),
        whyGo: paras('Why go'),
        glance: fields.object(
          {
            capital: text('Capital'),
            language: text('Language'),
            currency: text('Currency'),
            timezone: text('Time zone'),
            duration: text('How long to go'),
            bestTime: text('Best time to visit'),
            affordability: text('Affordability'),
          },
          { label: 'At a glance' }
        ),
        beforeYouGo: fields.object(
          {
            visa: fields.array(fields.object({ for: text('Passport'), text: long('Rule') }), {
              label: 'Visa (per passport)',
              itemLabel: (p) => p.fields.for.value || 'Passport',
            }),
            money: long('Money'),
            internet: long('Internet / SIM'),
            apps: fields.array(fields.object({ name: text('App'), for: text('Used for') }), {
              label: 'Useful apps',
              itemLabel: (p) => p.fields.name.value || 'App',
            }),
            safety: long('Safety'),
            scams: long('Scams'),
            etiquette: long('Etiquette'),
            dress: long('Dress code'),
            tipping: long('Tipping'),
            plugs: text('Plugs'),
            other: list('Other', 'Note'),
            checked: text('Last checked', 'e.g. December 2026'),
          },
          { label: 'Before you go' }
        ),
        gettingAround: fields.object(
          {
            publicTransport: long('Public transport'),
            taxis: long('Taxis'),
            carRental: long('Car rental'),
            intercity: long('Between cities'),
            airport: long('Airport'),
            checked: text('Last checked'),
          },
          { label: 'Getting around' }
        ),
        culture: fields.object(
          {
            specialities: fields.array(fields.object({ name: text('Name'), note: text('Note') }), {
              label: 'Specialities',
              itemLabel: (p) => p.fields.name.value || 'Speciality',
            }),
            particularities: long('Particularities'),
            traditions: long('Traditions'),
            crafts: long('Crafts & souvenirs'),
          },
          { label: 'Culture' }
        ),
        experience: fields.object(
          {
            surprised: long('What surprised me'),
            loved: long('What I loved'),
            challenging: long('What was challenging'),
            wishIKnew: long('What I wish I knew'),
          },
          { label: 'My experience' }
        ),
        explore: fields.array(
          fields.object({
            title: text('Title', 'e.g. Cairo & Alexandria'),
            with: text('With', 'e.g. With my mum'),
            when: text('When', 'e.g. Dec 2026'),
            duration: text('How long', 'e.g. 4 days'),
            summary: long('Text'),
            tags: list('Tags', 'Tag'),
            link: text('Opens (link)', 'e.g. /trips/egypt-with-mom-2026/ or /countries/EGY/cairo/'),
            image: text('Photo (path or URL)'),
          }),
          { label: 'Explore cards', description: 'Your own cards for the "Explore <country>" section (replace the automatic guide cards).', itemLabel: (p) => p.fields.title.value || 'Card' }
        ),
        features,
        sources: list('Sources', 'Source'),
        body: body('My notes on this country'),
      },
    }),

    // ---------------- destinations ----------------
    destinations: collection({
      label: 'Destinations (guides)',
      path: 'src/destinations/**',
      slugField: 'name',
      format: { contentField: 'body' },
      columns: ['status'],
      schema: {
        name: nested('Name'),
        country: text('Country code (3 letters)', 'e.g. EGY'),
        region: text('Region'),
        type: choice('Type', DESTINATION_TYPES, false),
        status: choice('Status', ['draft', 'published'], false, 'draft = only visible in the local preview'),
        coords: coords(),
        headline: text('Story title', 'blog-style title shown at the top, e.g. Death on the Nile, Breakfast at the Pyramids'),
        subtitle: text('Subtitle'),
        summary: long('Summary (country page card)'),
        hero: text('Hero photo (path or URL)'),
        card: text('Card photo (path or URL)'),
        order: fields.integer({ label: 'Order', defaultValue: 0 }),
        includes: fields.multiRelationship({
          label: 'Includes other guides',
          description: 'For a guide that spans several (e.g. Cairo & Alexandria): their places, days, bookings and tips show here too.',
          collection: 'destinations',
        }),
        intro: paras('A. Introduction', DRAFT_HELP),
        visits: fields.array(
          fields.object({
            when: text('When'),
            duration: text('How long'),
            with: text('With'),
            trip: fields.relationship({ label: 'Journal entry', collection: 'trips' }),
          }),
          { label: 'My visits', itemLabel: (p) => p.fields.when.value || 'Visit' }
        ),
        glance: fields.object(
          {
            days: text('Days needed'),
            dailyBudget: text('Daily budget'),
            bestTime: text('Best time'),
            walkability: text('Walkability'),
            transport: text('Transport'),
            kind: text('Kind of place'),
            recommendFor: text('Recommended for'),
          },
          { label: 'B. At a glance' }
        ),
        dishes: fields.array(fields.object({ name: text('Dish'), note: text('Note') }), {
          label: 'Dishes to try',
          itemLabel: (p) => p.fields.name.value || 'Dish',
        }),
        stay: fields.object(
          {
            stayedAt: text('Where I stayed'),
            stayedAtPlace: place('Hotel (as a place)'),
            opinion: long('My opinion'),
            link: text('Link'),
            areas: fields.array(
              fields.object({
                name: text('Area'),
                verdict: choice('Verdict', ['stayed', 'recommended', 'fine', 'avoid']),
                pros: long('Pros'),
                cons: long('Cons'),
              }),
              { label: 'Areas', itemLabel: (p) => p.fields.name.value || 'Area' }
            ),
          },
          { label: 'E. Where to stay' }
        ),
        bookAhead: fields.array(
          fields.object({
            what: text('What'),
            level: choice('How important', ['required', 'recommended', 'no-need'], false),
            ahead: text('How far ahead'),
            link: text('Booking link'),
            place: place(),
            note: text('Note'),
          }),
          { label: 'F. Book in advance', itemLabel: (p) => p.fields.what.value || 'Booking' }
        ),
        bookAheadChecked: text('Book-ahead info last checked'),
        itinerary: fields.object(
          {
            actual: days('What I actually did'),
            actualNote: text('Note'),
            actualDraft: fields.checkbox({ label: 'This is still the plan, not confirmed (hidden on the live site)' }),
            recommended: days('What I would recommend'),
            recommendedNote: text('Note'),
            recommendedDraft: fields.checkbox({ label: 'Suggested by Claude, not approved yet (hidden on the live site)' }),
          },
          { label: 'G. Itinerary' }
        ),
        wishIKnew: fields.array(
          fields.object({ kind: choice('Kind', ['mistake', 'trap', 'surprise', 'practical', 'next-time'], false), text: long('Text') }),
          { label: 'I. Things I wish I knew', itemLabel: (p) => p.fields.text.value.slice(0, 60) || 'Note' }
        ),
        budget: fields.object(
          {
            currency: text('Currency'),
            actual: money('What I spent'),
            actualTotal: text('Total spent'),
            estimate: money('Estimate'),
            estimateTotal: text('Estimated total'),
            checked: text('Last checked'),
          },
          { label: 'J. Budget' }
        ),
        features,
        sources: list('Sources', 'Source'),
        body: body('H. My travel diary'),
      },
    }),

    // ---------------- places ----------------
    places: collection({
      label: 'Places',
      path: 'src/places/**',
      slugField: 'name',
      format: { contentField: 'body' },
      columns: ['status', 'category'],
      schema: {
        name: nested('Name'),
        destination: fields.relationship({ label: 'Destination', collection: 'destinations', validation: { isRequired: true } }),
        category: choice('Category', Object.keys(PLACE_CATEGORIES), false),
        subcategory: text('Subcategory', 'e.g. Gothic cathedral'),
        status: choice('Status', ['researched', 'tested'], false, 'tested = I went myself; researched = a suggestion I have not tried'),
        visitedOn: text('Visited on', 'e.g. August 2026'),
        labels: fields.multiselect({ label: 'Labels (my opinion)', options: LABELS.map((l) => ({ label: l, value: l })) }),
        neighbourhood: text('Neighbourhood'),
        address: text('Address'),
        coords: optCoords(),
        photo: text('Photo (path or URL)'),
        photos: photoList('More photos'),
        order: fields.integer({ label: 'Order', defaultValue: 0 }),
        summary: long('Summary', DRAFT_HELP),
        context: long('Context (history / culture)'),
        why: long('Why go'),
        experience: long('My experience'),
        recommendation: long('My tip'),
        practical: fields.object(
          {
            price: text('Price'),
            hours: text('Opening hours'),
            duration: text('Time needed'),
            bestTime: text('Best time'),
            reservation: fields.object(
              {
                level: choice('Reservation', ['required', 'recommended', 'no-need']),
                note: text('Note'),
              },
              { label: 'Reservation' }
            ),
            website: text('Website'),
            booking: text('Booking link'),
            maps: text('Google Maps link'),
            tips: list('Tips', 'Tip'),
            accessibility: text('Accessibility'),
            photography: text('Photography'),
            checked: text('Practical info last checked', 'e.g. December 2026'),
          },
          { label: 'Practical (time-sensitive)' }
        ),
        body: body('Extra notes (not shown on the site yet)'),
      },
    }),

    // ---------------- record player songs ----------------
    music: collection({
      label: 'Record player songs',
      path: 'src/music/*',
      slugField: 'country',
      format: 'yaml',
      schema: {
        country: fields.slug({
          name: { label: 'Country code', description: '3 letters, e.g. TUR' },
          slug: { label: 'File name', generate: (n) => n.toUpperCase(), validation: { pattern: { regex: /^[A-Z]{3}$/, message: '3 capital letters' } } },
        }),
        tracks: fields.array(
          fields.object({
            title: text('Song'),
            artist: text('Artist'),
            youtube: fields.url({ label: 'YouTube link', validation: { isRequired: true } }),
          }),
          { label: 'Songs', itemLabel: (p) => `${p.fields.title.value} - ${p.fields.artist.value}` }
        ),
      },
    }),
  },
});
