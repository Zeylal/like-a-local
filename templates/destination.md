---
# src/destinations/<code>/<slug>.md - e.g. src/destinations/ita/milan.md
# Places for this guide live in src/places/<code>/<slug>/*.md
name: ''
country: ''          # ADM0_A3 code, e.g. ITA
region: ''
type: city           # city | island | village | region | nature
status: draft        # draft (local only) | published
coords: [0, 0]       # [lat, lng]
order: 0             # higher = first on the country page
subtitle: ''
summary: ''          # 1-2 lines for the country page card and the globe
hero: /Assets/...
card: /Assets/...

# A. Introduction (mine)
intro: ['TODO: the atmosphere, in my words']
visits:
  - { when: 'Month YYYY', duration: 'TODO', with: '', trip: '' }   # trip = src/trips id, optional

# B. At a glance
glance:
  days: 'TODO'
  dailyBudget: 'TODO'
  bestTime: ''
  walkability: ''
  transport: ''
  kind: ''
  recommendFor: 'TODO'

# D. Local dishes (restaurants etc. come from places)
dishes:
  - { name: '', note: '' }

# E. Where to stay
stay:
  stayedAt: 'TODO'
  stayedAtPlace:     # optional place id if it has its own card
  opinion: 'TODO'
  link: ''
  areas:
    - { name: '', verdict: recommended, pros: '', cons: '' }   # stayed | recommended | fine | avoid

# F. Book in advance
bookAhead:
  - { what: '', level: required, ahead: '', link: '', place: '', note: '' }  # required | recommended | no-need
bookAheadChecked: 'Month YYYY'

# G. Itinerary
itinerary:
  actual:
    - title: 'Day title'
      stops:
        - { time: '09:00', text: '', place: '<code>/<slug>/<place>' }
  actualDraft: false
  recommended: []
  recommendedDraft: true

# I. Things I wish I knew
wishIKnew:
  - { kind: practical, text: '' }   # mistake | trap | surprise | practical | next-time

# J. Budget - actual (real receipts) vs estimate (for future visitors)
budget:
  currency: EUR
  actual:
    - { item: '', amount: '', note: '' }
  actualTotal: ''
  estimate:
    - { item: '', amount: '', note: '' }
  estimateTotal: ''
  checked: 'Month YYYY'

features:
  favouriteMoment: 'TODO'
  worthTheDetour: { text: '', place: '' }
  notWorthTheHype: { text: '', place: '' }
  throughMyLens:
    - { src: /Assets/..., caption: '' }
  broughtHome:
    - { item: '', where: '', note: '' }
  nobodyToldMe: []
  ifIWentBack: ''
  addressBook: []      # place ids
sources: []
---
H. My travel diary - personal stories, encounters, memories (markdown, photos welcome).
