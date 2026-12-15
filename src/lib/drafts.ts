// Draft markers: "TODO: ..." (personal info missing) and "VERIFY: ..." (fact to re-check).
// In `npm run dev` they render in red; on the published site they're removed,
// and any section left empty disappears with them.
// Set PUBLIC_SHOW_DRAFTS=true to show them in a production build (e.g. a preview deploy).
export const SHOW_DRAFTS = import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_DRAFTS === 'true';

// "TODO: question", or just a bare "TODO" / "VERIFY"
const MARK = /^\s*(TODO|VERIFY)(?::\s*|\s*$)/;
// "Some text. TODO: question" - the marker can also come mid-string: the part
// after it is the draft note.
const INLINE = /\s+(TODO|VERIFY):\s*/;
export const splitInline = (v: string): [string, 'TODO' | 'VERIFY' | null, string] => {
  const m = v.match(INLINE);
  if (!m || markerOf(v)) return [v, null, ''];
  return [v.slice(0, m.index), m[1] as 'TODO' | 'VERIFY', v.slice(m.index! + m[0].length)];
};
export const markerOf = (v: unknown): 'TODO' | 'VERIFY' | null =>
  typeof v === 'string' ? ((v.match(MARK)?.[1] as 'TODO' | 'VERIFY') ?? null) : null;
export const stripMarker = (v: string) => v.replace(MARK, '');

// Deep-clean a content object for rendering: drop draft strings when drafts are
// hidden, then drop anything left empty. References ({collection,id}) pass through.
export function clean<T>(v: T): T | undefined {
  if (v == null) return undefined;
  if (typeof v === 'string') {
    if (!v.trim()) return undefined;
    if (SHOW_DRAFTS) return v;
    if (markerOf(v)) return undefined;
    return splitInline(v)[0] as T;
  }
  if (Array.isArray(v)) {
    const out = v.map(clean).filter((x) => x !== undefined);
    return (out.length ? out : undefined) as T | undefined;
  }
  if (typeof v === 'object') {
    if ('collection' in (v as object) && 'id' in (v as object)) return v;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as object)) {
      const c = clean(x);
      if (c !== undefined) out[k] = c;
    }
    // an object whose only remaining content is a date stamp / level is empty
    const meaningful = Object.keys(out).filter((k) => !['checked', 'level', 'kind', 'verdict', 'currency'].includes(k));
    return (meaningful.length ? out : undefined) as T | undefined;
  }
  return v;
}

// Count draft markers left in an entry (for the dev-only checklist).
export function drafts(v: unknown, path = ''): { path: string; kind: string; text: string }[] {
  if (typeof v === 'string') {
    const m = markerOf(v);
    if (m) return [{ path, kind: m, text: stripMarker(v) }];
    const [, k, note] = splitInline(v);
    return k ? [{ path, kind: k, text: note }] : [];
  }
  if (Array.isArray(v)) return v.flatMap((x, i) => drafts(x, `${path}[${i}]`));
  if (v && typeof v === 'object' && !('collection' in v && 'id' in v))
    return Object.entries(v).flatMap(([k, x]) => drafts(x, path ? `${path}.${k}` : k));
  return [];
}
