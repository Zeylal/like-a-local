// The online editor (/keystatic) saves every field of a form, so empty ones
// come back as '' / null / [] / {}. Before validation we drop those, so an
// untouched field means exactly the same as a field that was never written
// and empty sections keep hiding themselves on the site.
export function prune(value: unknown): unknown {
  if (value === '' || value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const out = value.map(prune).filter((v) => v !== undefined);
    return out.length ? out : undefined;
  }
  if (value instanceof Date) return value;
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const p = prune(v);
      if (p !== undefined) out[k] = p;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return value;
}
// top-level entry: never undefined (a schema needs an object to report errors on)
export const pruneEntry = (v: unknown) => prune(v) ?? {};
