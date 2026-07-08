# TIL Blog Astro Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Gatsby v2 "Today I Learned" blog as a pure-static Astro v5 site deployed on Cloudflare Pages, preserving all URLs and 91 posts.

**Architecture:** Astro static site. Markdown posts via Content Collections (glob loader). Native Shiki syntax highlighting, Pagefind search, @astrojs/rss feed, CSS-variable dark mode with a no-FOUC inline script, and a client-side `/admin` editor that downloads `.md` files. No SSR, no adapter, no backend.

**Tech Stack:** Astro v5, TypeScript, Content Collections, Shiki (built-in), Pagefind (`astro-pagefind`), `@astrojs/rss`, `marked` (admin preview), Vitest (one logic test), scoped CSS.

## Global Constraints

- Node **>= 20** (update `.nvmrc` from `16`).
- Astro **v5**, `output: 'static'`, **no** SSR adapter.
- `trailingSlash: 'always'`, `build.format: 'directory'` — every URL ends in `/`.
- Post URLs are **`/post/{filename}/`** (slug = markdown filename, no extension). Preserve exactly.
- Listing at `/post/`, landing at `/`, feed at `/rss.xml`.
- New dependencies limited to: `@astrojs/rss`, `astro-pagefind`, `marked`; dev: `vitest`, `typescript`, `@astrojs/check`.
- Styling: Astro scoped `<style>` + global CSS variables. **No** CSS framework. **No** React.
- Legacy frontmatter `path:` is ignored (Zod strips unknown keys by default).
- Dates display as `Month DD, YYYY` (e.g. `March 19, 2025`), matching the old site.

---

## File structure

```
astro.config.mjs              # Astro config: static, trailing slash, shiki, pagefind, site
tsconfig.json                 # extends astro/tsconfigs/strict
package.json                  # rewritten: Astro deps, scripts
.nvmrc                        # 20
src/
  content.config.ts           # 'post' collection: glob loader + Zod schema
  content/
    post/*.md                 # 91 posts (git mv from content/post)
    assets/*                  # images (git mv from content/assets)
  lib/
    post-md.ts                # slugify() + buildMarkdown() — pure, unit-tested
    post-md.test.ts           # Vitest
  layouts/
    BaseLayout.astro          # <head>, theme script, Header/Footer slot
  components/
    Header.astro
    Footer.astro
    ThemeToggle.astro
    PostCard.astro
    PostList.astro            # renders all posts, hosts Pagefind search
  styles/
    global.css                # CSS vars (light/dark), base typography, shiki dark override
  pages/
    index.astro               # /
    404.astro
    post/index.astro          # /post/  (listing + search)
    post/[...slug].astro      # /post/{slug}/
    rss.xml.js                # /rss.xml
    admin/index.astro         # /admin/  (client editor)
public/
  favicon.ico, robots.txt, avatar.png   # git mv from static/
```

Deleted: `gatsby-*.js`, old `src/` (components/pages/templates/utils), `static/admin` (Decap CMS), `static/opensearch.xml`, old `public/` build output, `yarn.lock`, all `gatsby-*`/`styled-components`/`typography`/`react-helmet` deps.

---

## Task 1: Scaffold Astro, dependencies, config, remove Gatsby

**Files:**
- Create: `package.json` (rewrite), `astro.config.mjs`, `tsconfig.json`, `.nvmrc` (rewrite), `src/pages/index.astro` (temporary placeholder), `public/robots.txt`
- Delete: `gatsby-config.js`, `gatsby-node.js`, `gatsby-browser.js`, `yarn.lock`, `src/` (old), `static/`, `public/` (old build), `.cache/`

**Interfaces:**
- Produces: a Node 20 Astro project where `npm install` and `npm run build` succeed.

- [ ] **Step 1: Remove Gatsby files and old build output**

```bash
git rm -q -r --ignore-unmatch gatsby-config.js gatsby-node.js gatsby-browser.js yarn.lock
git rm -q -r --ignore-unmatch src static
rm -rf public .cache node_modules
```

(Content in `content/` is moved in Task 2 — leave it for now.)

- [ ] **Step 2: Write `package.json`**

```json
{
  "name": "today-i-learned",
  "type": "module",
  "private": true,
  "version": "2.0.0",
  "description": "A place I share what I learned, probably interesting things.",
  "author": "Vuong Vu",
  "homepage": "https://til.vuongvu.me/",
  "license": "MIT",
  "scripts": {
    "dev": "astro dev",
    "start": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "test": "vitest run"
  },
  "dependencies": {
    "astro": "^5.0.0",
    "@astrojs/rss": "^4.0.0",
    "astro-pagefind": "^1.8.0",
    "marked": "^15.0.0"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.0",
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 3: Write `.nvmrc`**

```
20
```

- [ ] **Step 4: Write `tsconfig.json`**

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

- [ ] **Step 5: Write `astro.config.mjs`**

```js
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
```

- [ ] **Step 6: Write `public/robots.txt`**

```
User-agent: *
Allow: /

Sitemap: https://til.vuongvu.me/sitemap-index.xml
```

- [ ] **Step 7: Write temporary `src/pages/index.astro`**

```astro
<html lang="en">
  <head><meta charset="utf-8" /><title>TIL</title></head>
  <body><h1>Placeholder</h1></body>
</html>
```

- [ ] **Step 8: Install and build**

Run: `npm install && npm run build`
Expected: install succeeds; build exits 0; `dist/index.html` created.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: scaffold Astro project, remove Gatsby"
```

---

## Task 2: Content collection + migrate 91 posts

**Files:**
- Create: `src/content.config.ts`
- Move: `content/post/` → `src/content/post/`, `content/assets/` → `src/content/assets/`
- Move: `static`-era assets already deleted; recreate `public/favicon.ico`, `public/avatar.png` from git history

**Interfaces:**
- Produces: collection `post`; each entry `{ id: string (filename), data: { title: string, date: Date, description?: string } }`. `id` is the URL slug.

- [ ] **Step 1: Move content into `src/content/`**

```bash
mkdir -p src/content
git mv content/post src/content/post
git mv content/assets src/content/assets
rmdir content 2>/dev/null || true
```

- [ ] **Step 2: Restore static assets to `public/`**

The old `static/favicon.ico` and `static/avatar.png` were removed in Task 1. Restore from git history:

```bash
mkdir -p public
git show HEAD~1:static/favicon.ico > public/favicon.ico
git show HEAD~1:static/avatar.png > public/avatar.png
```

Expected: two files in `public/`. (If a path errors, run `git log --all --oneline -- static/favicon.ico` to find the blob and adjust the ref.)

- [ ] **Step 3: Write `src/content.config.ts`**

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const post = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/post' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
  }),
});

export const collections = { post };
```

- [ ] **Step 4: Sync and verify the collection loads**

Run: `npx astro sync`
Expected: exits 0, generates `.astro/` types with no schema errors across all 91 posts. A frontmatter date or title error here means a bad post — fix that post's frontmatter.

- [ ] **Step 5: Verify post count**

Run: `ls src/content/post/*.md | wc -l`
Expected: `91`

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: migrate content to Astro content collection"
```

---

## Task 3: BaseLayout + global styles + post detail route

**Files:**
- Create: `src/styles/global.css`, `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/ThemeToggle.astro`, `src/pages/post/[...slug].astro`

**Interfaces:**
- Produces:
  - `BaseLayout` — props `{ title: string; description?: string }`, default slot for page body.
  - `ThemeToggle` — no props; button that flips `document.documentElement.dataset.theme` and persists to `localStorage`.
  - Route `/post/{id}/` for every post, rendering its markdown with Shiki highlighting.

- [ ] **Step 1: Write `src/styles/global.css`**

```css
:root {
  --bg: #ffffff;
  --fg: #1a1a1a;
  --muted: #666;
  --accent: #663399;
  --border: #e5e5e5;
  --maxw: 42rem;
  font-family: Georgia, 'Merriweather', serif;
  line-height: 1.7;
}
:root[data-theme='dark'] {
  --bg: #16161a;
  --fg: #e8e8e8;
  --muted: #9a9a9a;
  --accent: #b794f4;
  --border: #2a2a30;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--fg);
}
main { max-width: var(--maxw); margin: 0 auto; padding: 1.5rem; }
a { color: var(--accent); }
h1, h2, h3 { font-family: 'Montserrat', system-ui, sans-serif; line-height: 1.25; }
img { max-width: 100%; height: auto; }
pre { padding: 1rem; border-radius: 6px; overflow-x: auto; }
code { font-family: ui-monospace, 'SFMono-Regular', Menlo, monospace; }
:not(pre) > code { background: var(--border); padding: 0.1em 0.35em; border-radius: 4px; }

/* Shiki dual-theme: swap to dark tokens when data-theme=dark */
:root[data-theme='dark'] .astro-code,
:root[data-theme='dark'] .astro-code span {
  color: var(--shiki-dark) !important;
  background-color: var(--shiki-dark-bg) !important;
  font-style: var(--shiki-dark-font-style) !important;
  font-weight: var(--shiki-dark-font-weight) !important;
  text-decoration: var(--shiki-dark-text-decoration) !important;
}
```

- [ ] **Step 2: Write `src/components/ThemeToggle.astro`**

```astro
<button id="theme-toggle" type="button" aria-label="Toggle color theme">🌗</button>

<style>
  button {
    background: none;
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.3rem 0.5rem;
    cursor: pointer;
    font-size: 1rem;
    color: var(--fg);
  }
</style>

<script>
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const el = document.documentElement;
    const next = el.dataset.theme === 'dark' ? 'light' : 'dark';
    el.dataset.theme = next;
    localStorage.setItem('theme', next);
  });
</script>
```

- [ ] **Step 3: Write `src/components/Header.astro`**

```astro
---
import ThemeToggle from './ThemeToggle.astro';
---
<header>
  <a href="/" class="brand">Today I Learned</a>
  <nav>
    <a href="/post/">Posts</a>
    <ThemeToggle />
  </nav>
</header>

<style>
  header {
    max-width: var(--maxw);
    margin: 0 auto;
    padding: 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .brand { font-family: 'Montserrat', system-ui, sans-serif; font-weight: 700; text-decoration: none; }
  nav { display: flex; align-items: center; gap: 1rem; }
</style>
```

- [ ] **Step 4: Write `src/components/Footer.astro`**

```astro
---
const year = new Date().getFullYear();
---
<footer>
  <p>© {year} Vuong Vu · <a href="https://www.linkedin.com/in/vuongvu1/">LinkedIn</a> · <a href="/rss.xml">RSS</a></p>
</footer>

<style>
  footer { max-width: var(--maxw); margin: 3rem auto 2rem; padding: 0 1.5rem; color: var(--muted); font-size: 0.9rem; }
</style>
```

- [ ] **Step 5: Write `src/layouts/BaseLayout.astro`**

```astro
---
import '../styles/global.css';
import Header from '../components/Header.astro';
import Footer from '../components/Footer.astro';

interface Props { title: string; description?: string; }
const { title, description = 'A place I share what I learned, probably interesting things.' } = Astro.props;
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:type" content="website" />
    <link rel="icon" href="/favicon.ico" />
    <link rel="alternate" type="application/rss+xml" title="Today I Learned" href="/rss.xml" />
    <script is:inline>
      const t = localStorage.getItem('theme') ??
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      document.documentElement.dataset.theme = t;
    </script>
  </head>
  <body>
    <Header />
    <main>
      <slot />
    </main>
    <Footer />
  </body>
</html>
```

- [ ] **Step 6: Write `src/pages/post/[...slug].astro`**

```astro
---
import { getCollection, render } from 'astro:content';
import BaseLayout from '../../layouts/BaseLayout.astro';

export async function getStaticPaths() {
  const posts = await getCollection('post');
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}

const { post } = Astro.props;
const { Content } = await render(post);
const dateStr = post.data.date.toLocaleDateString('en-US', {
  year: 'numeric', month: 'long', day: 'numeric',
});
---
<BaseLayout title={post.data.title} description={post.data.description}>
  <article>
    <h1>{post.data.title}</h1>
    <p class="date">{dateStr}</p>
    <Content />
  </article>
  <p><a href="/post/">← All posts</a></p>
</BaseLayout>

<style>
  .date { color: var(--muted); font-size: 0.9rem; margin-top: -0.5rem; }
</style>
```

- [ ] **Step 7: Build and verify a post renders at the correct URL**

Run: `npm run build`
Expected: exits 0; `dist/post/usedeferredvalue/index.html` exists.

- [ ] **Step 8: Verify content, trailing-slash URL, and Shiki output**

Run: `grep -l 'useDeferredValue' dist/post/usedeferredvalue/index.html && grep -c 'astro-code' dist/post/usedeferredvalue/index.html`
Expected: filename printed (title present) and a count `>= 1` (Shiki highlighted a code block).

- [ ] **Step 9: Verify a post with a relative image was optimized**

Run: `grep -o '/_astro/[^"]*' dist/post/responsive-layout-grid/index.html | head -1`
Expected: an `/_astro/...` path (relative `../assets/rgl.png` was processed by Astro image optimization).

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: base layout, dark mode, post detail route"
```

---

## Task 4: Post listing at `/post/`

**Files:**
- Create: `src/components/PostCard.astro`, `src/pages/post/index.astro`

**Interfaces:**
- Consumes: collection `post`.
- Produces: `PostCard` — props `{ href: string; title: string; date: Date; description?: string }`.

- [ ] **Step 1: Write `src/components/PostCard.astro`**

```astro
---
interface Props { href: string; title: string; date: Date; description?: string; }
const { href, title, date, description } = Astro.props;
const dateStr = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
---
<article class="card">
  <a href={href}><h2>{title}</h2></a>
  <p class="date">{dateStr}</p>
  {description && <p class="desc">{description}</p>}
</article>

<style>
  .card { padding: 1rem 0; border-bottom: 1px solid var(--border); }
  .card h2 { margin: 0 0 0.25rem; font-size: 1.25rem; }
  .card a { text-decoration: none; }
  .date { color: var(--muted); font-size: 0.85rem; margin: 0; }
  .desc { margin: 0.4rem 0 0; }
</style>
```

- [ ] **Step 2: Write `src/pages/post/index.astro`**

```astro
---
import { getCollection } from 'astro:content';
import BaseLayout from '../../layouts/BaseLayout.astro';
import PostCard from '../../components/PostCard.astro';

const posts = (await getCollection('post')).sort(
  (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
);
---
<BaseLayout title="All posts · Today I Learned">
  <h1>All posts</h1>
  {posts.map((post) => (
    <PostCard
      href={`/post/${post.id}/`}
      title={post.data.title}
      date={post.data.date}
      description={post.data.description}
    />
  ))}
</BaseLayout>
```

- [ ] **Step 3: Build and verify listing**

Run: `npm run build && grep -c 'class="card"' dist/post/index.html`
Expected: `91`.

- [ ] **Step 4: Verify links use trailing-slash post URLs**

Run: `grep -o 'href="/post/usedeferredvalue/"' dist/post/index.html`
Expected: the exact string printed.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: post listing page"
```

---

## Task 5: Landing page + 404

**Files:**
- Modify: `src/pages/index.astro` (replace placeholder)
- Create: `src/pages/404.astro`

**Interfaces:**
- Consumes: collection `post`, `BaseLayout`, `PostCard`.

- [ ] **Step 1: Replace `src/pages/index.astro`**

```astro
---
import { getCollection } from 'astro:content';
import BaseLayout from '../layouts/BaseLayout.astro';
import PostCard from '../components/PostCard.astro';

const recent = (await getCollection('post'))
  .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
  .slice(0, 10);
---
<BaseLayout title="Today I Learned">
  <p class="intro">A place I share what I learned, probably interesting things.</p>
  <h2>Recent</h2>
  {recent.map((post) => (
    <PostCard
      href={`/post/${post.id}/`}
      title={post.data.title}
      date={post.data.date}
      description={post.data.description}
    />
  ))}
  <p><a href="/post/">View all posts →</a></p>
</BaseLayout>

<style>
  .intro { color: var(--muted); }
</style>
```

- [ ] **Step 2: Write `src/pages/404.astro`**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="Not found · Today I Learned">
  <h1>404</h1>
  <p>That page doesn't exist. <a href="/post/">Browse all posts</a>.</p>
</BaseLayout>
```

- [ ] **Step 3: Build and verify**

Run: `npm run build && ls dist/index.html dist/404.html && grep -c 'class="card"' dist/index.html`
Expected: both files listed; card count `10`.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: landing page and 404"
```

---

## Task 6: Pagefind search on the listing page

**Files:**
- Modify: `src/pages/post/index.astro`

**Interfaces:**
- Consumes: `astro-pagefind` (registered in `astro.config.mjs` Task 1). The integration runs the Pagefind indexer automatically after `astro build`.

- [ ] **Step 1: Add the Search component to `src/pages/post/index.astro`**

Replace the file with:

```astro
---
import { getCollection } from 'astro:content';
import BaseLayout from '../../layouts/BaseLayout.astro';
import PostCard from '../../components/PostCard.astro';
import Search from 'astro-pagefind/components/Search';

const posts = (await getCollection('post')).sort(
  (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
);
---
<BaseLayout title="All posts · Today I Learned">
  <h1>All posts</h1>
  <Search id="search" className="pagefind-ui" uiOptions={{ showImages: false }} />
  <div data-pagefind-hidden>
    {posts.map((post) => (
      <PostCard
        href={`/post/${post.id}/`}
        title={post.data.title}
        date={post.data.date}
        description={post.data.description}
      />
    ))}
  </div>
</BaseLayout>
```

- [ ] **Step 2: Mark post body as indexable**

In `src/pages/post/[...slug].astro`, add `data-pagefind-body` to the `<article>` so Pagefind indexes full post text. Change:

```astro
  <article>
```
to:
```astro
  <article data-pagefind-body>
```

- [ ] **Step 3: Build and verify the Pagefind index exists**

Run: `npm run build && ls dist/pagefind/pagefind.js`
Expected: file exists (indexer ran).

- [ ] **Step 4: Verify the search UI mounted and the index has all posts**

Run: `grep -c 'pagefind-ui' dist/post/index.html && grep -o '"page_count":[0-9]*' dist/pagefind/pagefind-entry.json`
Expected: search markup present (`>= 1`); page count reflects indexed pages (should be `91`+ for post bodies).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: pagefind full-text search"
```

---

## Task 7: RSS feed at `/rss.xml`

**Files:**
- Create: `src/pages/rss.xml.js`

**Interfaces:**
- Consumes: collection `post`, `@astrojs/rss`, `context.site` (from `astro.config.mjs`).

- [ ] **Step 1: Write `src/pages/rss.xml.js`**

```js
import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context) {
  const posts = (await getCollection('post')).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );
  return rss({
    title: 'Today I Learned',
    description: 'A place I share what I learned, probably interesting things.',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description ?? '',
      link: `/post/${post.id}/`,
    })),
  });
}
```

- [ ] **Step 2: Build and verify the feed**

Run: `npm run build && grep -c '<item>' dist/rss.xml`
Expected: `91`.

- [ ] **Step 3: Verify item links use full trailing-slash URLs**

Run: `grep -o '<link>https://til.vuongvu.me/post/usedeferredvalue/</link>' dist/rss.xml`
Expected: the exact string printed.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: RSS feed"
```

---

## Task 8: `/admin` editor — markdown generation logic (tested)

**Files:**
- Create: `src/lib/post-md.ts`, `src/lib/post-md.test.ts`

**Interfaces:**
- Produces:
  - `slugify(title: string): string` — lowercase, non-alphanumerics → `-`, trimmed of leading/trailing `-`.
  - `buildMarkdown(fields: { title: string; date: string; description?: string; body: string }): string` — YAML frontmatter (`title` and `description` double-quoted and escaped; `date` raw) + blank line + body + trailing newline. Omits `description` when empty.

- [ ] **Step 1: Write the failing test `src/lib/post-md.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { slugify, buildMarkdown } from './post-md';

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });
  it('strips punctuation and collapses separators', () => {
    expect(slugify('  useDeferredValue: a React Hook!  ')).toBe('usedeferredvalue-a-react-hook');
  });
});

describe('buildMarkdown', () => {
  it('quotes title, includes description, ends with newline', () => {
    const md = buildMarkdown({
      title: 'My Post',
      date: '2026-07-07T00:00:00.000Z',
      description: 'A note',
      body: '# Hi\n\ncontent',
    });
    expect(md).toBe(
      '---\ntitle: "My Post"\ndate: 2026-07-07T00:00:00.000Z\ndescription: "A note"\n---\n\n# Hi\n\ncontent\n',
    );
  });
  it('omits description when empty', () => {
    const md = buildMarkdown({ title: 'X', date: 'D', body: 'b' });
    expect(md).toBe('---\ntitle: "X"\ndate: D\n---\n\nb\n');
  });
  it('escapes double quotes in title (YAML-safe)', () => {
    const md = buildMarkdown({ title: 'say "hi"', date: 'D', body: 'b' });
    expect(md).toContain('title: "say \\"hi\\""');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test`
Expected: FAIL — `Cannot find module './post-md'`.

- [ ] **Step 3: Write `src/lib/post-md.ts`**

```ts
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const yamlStr = (s: string): string => `"${s.replace(/"/g, '\\"')}"`;

export function buildMarkdown(fields: {
  title: string;
  date: string;
  description?: string;
  body: string;
}): string {
  const lines = ['---', `title: ${yamlStr(fields.title)}`, `date: ${fields.date}`];
  if (fields.description) lines.push(`description: ${yamlStr(fields.description)}`);
  lines.push('---', '', fields.body, '');
  return lines.join('\n');
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test`
Expected: PASS — all cases green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: post markdown builder with tests"
```

---

## Task 9: `/admin` editor page

**Files:**
- Create: `src/pages/admin/index.astro`

**Interfaces:**
- Consumes: `slugify`, `buildMarkdown` from `src/lib/post-md.ts`; `marked` for preview.

- [ ] **Step 1: Write `src/pages/admin/index.astro`**

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
---
<BaseLayout title="Editor · Today I Learned">
  <h1>New post</h1>
  <div class="fields">
    <label>Title <input id="title" type="text" /></label>
    <label>Slug <input id="slug" type="text" /></label>
    <label>Date <input id="date" type="text" /></label>
    <label>Description <input id="description" type="text" /></label>
  </div>
  <div class="editor">
    <textarea id="body" placeholder="Write markdown…"></textarea>
    <div id="preview" class="preview"></div>
  </div>
  <button id="download" type="button">Download .md</button>

  <script>
    import { marked } from 'marked';
    import { slugify, buildMarkdown } from '../../lib/post-md';

    const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
    const title = $('title'), slug = $('slug'), date = $('date'),
          description = $('description'), body = $('body');
    const preview = document.getElementById('preview')!;

    date.value = new Date().toISOString();

    let slugEdited = false;
    slug.addEventListener('input', () => { slugEdited = true; });
    title.addEventListener('input', () => {
      if (!slugEdited) slug.value = slugify(title.value);
    });

    // ponytail: no DOMPurify — local single-user tool, self-authored content only.
    const render = () => { preview.innerHTML = marked.parse(body.value) as string; };
    body.addEventListener('input', render);
    render();

    document.getElementById('download')!.addEventListener('click', () => {
      const md = buildMarkdown({
        title: title.value,
        date: date.value,
        description: description.value,
        body: body.value,
      });
      const name = (slug.value || slugify(title.value) || 'untitled') + '.md';
      const blob = new Blob([md], { type: 'text/markdown' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  </script>

  <style>
    .fields { display: grid; gap: 0.6rem; margin-bottom: 1rem; }
    .fields label { display: grid; gap: 0.2rem; font-size: 0.85rem; color: var(--muted); }
    input, textarea {
      font: inherit; padding: 0.5rem; background: var(--bg); color: var(--fg);
      border: 1px solid var(--border); border-radius: 6px; width: 100%;
    }
    .editor { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; min-height: 60vh; }
    textarea { resize: vertical; min-height: 60vh; font-family: ui-monospace, monospace; }
    .preview { border: 1px solid var(--border); border-radius: 6px; padding: 0.75rem; overflow-y: auto; }
    #download { margin-top: 1rem; padding: 0.6rem 1rem; border: 1px solid var(--accent);
      background: var(--accent); color: #fff; border-radius: 6px; cursor: pointer; }
    @media (max-width: 40rem) { .editor { grid-template-columns: 1fr; } }
  </style>
</BaseLayout>
```

- [ ] **Step 2: Build and verify the editor page**

Run: `npm run build && ls dist/admin/index.html && grep -c 'id="download"' dist/admin/index.html`
Expected: file exists; count `1`.

- [ ] **Step 3: Manual smoke test (dev server)**

Run: `npm run dev`, open `http://localhost:4321/admin/`. Type a title (slug auto-fills), type markdown (preview updates live), click "Download .md" (file downloads named `{slug}.md`). Stop the server.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: /admin client-side post editor"
```

---

## Task 10: Cloudflare Pages config, README, final cleanup

**Files:**
- Create: `public/_headers` (optional caching), `README.md` (rewrite)
- Verify: no Gatsby/React deps remain

**Interfaces:**
- Produces: deploy-ready repo. Cloudflare Pages is configured via the dashboard (git connection), not a repo file.

- [ ] **Step 1: Write `public/_headers`**

```
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/pagefind/*
  Cache-Control: public, max-age=86400
```

- [ ] **Step 2: Rewrite `README.md`**

```markdown
# Today I Learned

A place I share what I learned. Astro static site, deployed on Cloudflare Pages.

## Develop

Requires Node 20 (see `.nvmrc`).

    npm install
    npm run dev        # http://localhost:4321
    npm run build      # static output to dist/
    npm test           # unit tests

## Write a post

Two ways:
1. Add a markdown file to `src/content/post/`. The filename is the URL slug
   (`/post/{filename}/`). Frontmatter: `title`, `date`, optional `description`.
2. Use the `/admin` editor: fill fields, write markdown with live preview,
   download the `.md`, drop it in `src/content/post/`, commit, push.

Images: put them in `src/content/assets/` and reference relatively
(`![](../assets/foo.png)`); Astro optimizes them at build.

## Deploy (Cloudflare Pages)

Dashboard → connect this GitHub repo. Build command `astro build`, output
directory `dist/`, Node version `20`. Pushes to `master` auto-deploy.
Point `til.vuongvu.me` at the Pages project under Custom Domains.
```

- [ ] **Step 3: Verify no legacy dependencies remain**

Run: `grep -Ei 'gatsby|styled-components|typography|react-helmet' package.json || echo CLEAN`
Expected: `CLEAN`.

- [ ] **Step 4: Full clean build from scratch**

Run: `rm -rf node_modules dist .astro && npm install && npm test && npm run build`
Expected: install, tests, and build all succeed; `dist/` contains `index.html`, `post/index.html`, `post/usedeferredvalue/index.html`, `rss.xml`, `admin/index.html`, `pagefind/pagefind.js`, `404.html`.

- [ ] **Step 5: Verify the full URL inventory matches the old scheme**

Run: `ls dist/post/ | wc -l`
Expected: `92` (91 post directories + `index.html`).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: cloudflare config, README, final cleanup"
```

---

## Deployment note (manual, one-time)

Not a code task — do in the Cloudflare dashboard after the branch merges:
1. Pages → Create → connect the GitHub repo.
2. Build command `astro build`, output dir `dist`, env `NODE_VERSION=20`.
3. Deploy, then spot-check `/`, `/post/`, `/post/usedeferredvalue/`, `/rss.xml`, `/admin/`.
4. Custom Domains → add `til.vuongvu.me`; update DNS.
5. If any old URL 404s (none expected), add `public/_redirects` with `301` lines and redeploy.

## Self-review notes

- **Spec coverage:** static Astro (T1), content collection + migration (T2), Shiki (T3), dark mode no-FOUC (T3), listing (T4), landing/404 (T5), Pagefind (T6), RSS (T7), `/admin` + tested md builder (T8/T9), Cloudflare + cleanup (T10), URL preservation via `trailingSlash` + filename slugs (T1/T3), image optimization (T3 step 9). All spec sections mapped.
- **Dropped items** (Decap, PWA manifest, OpenSearch, styled-components, typography, react-helmet) removed in T1/T2 — none reintroduced.
- **Types consistent:** `slugify`/`buildMarkdown` signatures match between T8 (definition) and T9 (consumption); `PostCard` prop shape matches between T4 (definition) and T5/T6 (use); `post.id` used as slug consistently across T3/T4/T5/T6/T7.
```
