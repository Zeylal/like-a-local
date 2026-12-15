// A guide can include others (src/destinations/egy/cairo-alexandria.md
// includes egy/cairo and egy/alexandria). Included guides don't get a page of
// their own: every link to them opens the guide that includes them.
interface DestLike {
  id: string;
  data: { country: string; includes?: { id: string }[] };
}

export function guideLinks(dests: DestLike[]) {
  const parentOf = new Map<string, DestLike>();
  for (const d of dests) for (const r of d.data.includes ?? []) parentOf.set(r.id, d);
  const urlOf = (d: DestLike) => `/countries/${d.data.country}/${d.id.split('/').pop()}/`;
  return {
    /** the page a guide's links should open */
    url: (d: DestLike) => urlOf(parentOf.get(d.id) ?? d),
    /** true when this guide is folded into another one (no page of its own) */
    isIncluded: (d: DestLike) => parentOf.has(d.id),
    /** true when this guide spans others (it has no single spot on a map) */
    isUmbrella: (d: DestLike) => (d.data.includes?.length ?? 0) > 0,
  };
}
