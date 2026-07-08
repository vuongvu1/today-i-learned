import { defineConfig } from 'astro/config';
import pagefind from 'astro-pagefind';

export default defineConfig({
  site: 'https://til.vuongvu.me',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  integrations: [pagefind()],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
});
