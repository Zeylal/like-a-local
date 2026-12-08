import { countries, cityCoords } from './countries';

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
}

interface TripLike {
  id: string;
  data: { title: string; countryCode: string; pins: { n: string; c: [number, number]; e: string }[] };
}

const isNear = (a: Place, lat: number, lng: number) => Math.abs(a.lat - lat) < 0.15 && Math.abs(a.lng - lng) < 0.15;

// Every place worth a pin, per country: each trip's own pins (linking to the
// trip), then the country's cities from countries.ts not already covered.
// Used by the home globe and the country pages' illustrated map.
export function placesByCountry(trips: TripLike[]): Record<string, Place[]> {
  const out: Record<string, Place[]> = {};
  for (const c of Object.values(countries)) out[c.code] = [];
  for (const t of trips) {
    const list = (out[t.data.countryCode] ??= []);
    for (const p of t.data.pins) {
      list.push({ name: p.n, lat: p.c[0], lng: p.c[1], emoji: p.e, url: `/trips/${t.id}/`, trip: t.data.title });
    }
  }
  for (const c of Object.values(countries)) {
    const list = out[c.code];
    for (const city of c.cities ?? []) {
      const coords = cityCoords[city];
      if (!coords) continue;
      const existing = list.find((p) => isNear(p, coords[0], coords[1]));
      if (existing) {
        existing.isCity = true;
        existing.cityName = city;
        continue;
      }
      list.push({ name: city, lat: coords[0], lng: coords[1], emoji: '📍', isCity: true });
    }
    list.forEach((p, i) => {
      p.crowded = list.slice(0, i).some((q) => Math.abs(q.lat - p.lat) < 0.6 && Math.abs(q.lng - p.lng) < 0.6);
    });
  }
  return out;
}
