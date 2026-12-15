import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';
import rehypeImageStyles from './src/lib/rehype-image-styles.mjs';

// The site itself stays fully static (every page is pre-built). Only the
// online editor at /keystatic runs on the server, which is why there's a
// Vercel adapter.
export default defineConfig({
  integrations: [react(), markdoc(), keystatic()],
  adapter: vercel(),
  markdown: { rehypePlugins: [rehypeImageStyles] },
  // the editor's API file imports Astro's virtual env module, which Vite's
  // dev pre-bundler can't resolve - let Astro handle it directly instead
  vite: { optimizeDeps: { exclude: ['@keystatic/astro'] } },
});
