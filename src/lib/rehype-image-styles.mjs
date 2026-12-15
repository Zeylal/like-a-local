// Story images can carry a layout as their markdown title:
//   ![Alt text](/Assets/photo.jpg "wide")
// becomes <img class="wide" ...> (see the .story img.* styles in global.css).
// Keeps stories plain markdown, so the online editor can open them safely.
const STYLES = new Set(['wide', 'portrait', 'small', 'square', 'float-right']);

export default function rehypeImageStyles() {
  const walk = (node) => {
    if (node.type === 'element' && node.tagName === 'img') {
      const t = node.properties?.title;
      if (typeof t === 'string' && STYLES.has(t.trim())) {
        node.properties.className = [t.trim()];
        delete node.properties.title;
      }
    }
    (node.children || []).forEach(walk);
  };
  return (tree) => walk(tree);
}
