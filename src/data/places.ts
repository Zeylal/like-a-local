import { countries, cityCoords } from './countries';
import { guideLinks } from '../lib/guides';

export interface Place {
  name: string;
  lat: number;
  lng: number;
  emoji: string;
  url?: string; // trip page, for pins that come from a trip write-up
  trip?: string;
  isCity?: boolean; // from countries.ts `cities` (vs. a trip pin)
  cityName?: string; // the plain city name when a trip pin doubles as a city
  crowded?: boolean; // very close to an earlier place - label only on hover
  info?: string; // short blurb (destination summary, or the country's hotspots)
  guide?: string; // destination guide page, when one exists
}

interface TripLike {
  id: string;
  data: { title: string; countryCode: string; pins: { n: string; c: [number, number]; e: string }[] };
}

interface DestLike {
  id: string;
  data: { name: string; country: string; coords: [number, number]; summary?: string; includes?: { id: string }[] };
}

const isNear = (a: Place, lat: number, lng: number) => Math.abs(a.lat - lat) < 0.15 && Math.abs(a.lng - lng) < 0.15;

// Every place worth a pin, per country: each trip's own pins (linking to the
// trip), then the country's cities from countries.ts not already covered.
// Used by the home globe and the country pages' illustrated map.
export function placesByCountry(trips: TripLike[], dests: DestLike[] = []): Record<string, Place[]> {
  const out: Record<string, Place[]> = {};
  for (const c of Object.values(countries)) out[c.code] = [];
  for (const t of trips) {
    const list = (out[t.data.countryCode] ??= []);
    for (const p of t.data.pins) {
      list.push({ name: p.n, lat: p.c[0], lng: p.c[1], emoji: p.e, url: `/trips/${t.id}/`, trip: t.data.title });
    }
  }
  // destination guides: upgrade a nearby pin, or add their own
  const links = guideLinks(dests);
  for (const d of dests) {
    if (links.isUmbrella(d)) continue; // spans several places - its cities carry the link
    const list = (out[d.data.country] ??= []);
    const [lat, lng] = d.data.coords;
    const guide = links.url(d);
    const summary = d.data.summary && !/^\s*(TODO|VERIFY):/.test(d.data.summary) ? d.data.summary : undefined;
    const near = list.filter((p) => Math.abs(p.lat - lat) < 0.35 && Math.abs(p.lng - lng) < 0.35);
    near.forEach((p) => { p.guide = guide; p.cityName ??= d.data.name; if (summary) p.info = summary; });
    if (!near.length) list.push({ name: d.data.name, lat, lng, emoji: '📖', guide, info: summary, isCity: true });
  }
  for (const c of Object.values(countries)) {
    const list = out[c.code];
    for (const city of c.cities ?? []) {
      const coords = cityCoords[city];
      if (!coords) continue;
      const existing = list.find((p) => isNear(p, coords[0], coords[1]));
      if (existing) {
        existing.isCity = true;
        existing.cityName ??= city;
        continue;
      }
      list.push({ name: city, lat: coords[0], lng: coords[1], emoji: '📍', isCity: true });
    }
    // short description for the globe's place card, borrowed from the
    // country's photo hotspots ("Luxor", "Rome - Colosseum", "Naples & Pompei"...)
    const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
    for (const p of list) {
      const keys = [p.cityName, p.name].filter(Boolean).map((k) => norm(k!).split(/[ ,-]/)[0]);
      const hit = (c.hotspots ?? []).find((h) => keys.some((k) => k.length > 2 && norm(h.label).includes(k)));
      if (hit && !p.info) p.info = hit.info;
    }
    list.forEach((p, i) => {
      p.crowded = list.slice(0, i).some((q) => Math.abs(q.lat - p.lat) < 0.6 && Math.abs(q.lng - p.lng) < 0.6);
    });
  }
  return out;
}
