# TIL Blog Rebuild — Astro on Cloudflare

**Date:** 2026-07-07
**Author:** Vuong Vu
**Status:** Approved design

## Goal

Rebuild the existing Gatsby v2 "Today I Learned" blog on Astro, deployed as a pure
static site on Cloudflare Pages. Preserve all existing URLs and content. Replace
the outdated, heavy Gatsby stack with native Astro features. Add a client-side
`/admin` editor for authoring posts.

## Current state (what we're replacing)

- Gatsby v2, 91 markdown posts in `content/post/*.md`.
- Frontmatter: `path`, `date`, `title` (and sometimes `description`). The `path`
  field is an **unused Decap CMS leftover** — routing uses the filename, not `path`.
- Features: flexsearch full-text search, RSS feed, VSCode syntax highlighting,
  dark mode toggle (react-switch), Decap/Netlify CMS admin (`static/admin`),
  styled-components, Sharp responsive images, react-helmet SEO, PWA manifest.
- Images: referenced relatively as `![](../assets/foo.png)` from `content/post/`
  to `content/assets/` (41 posts). External `https://` images also used.
- Deployed at `til.vuongvu.me`.

### URL scheme (MUST be preserved)

| URL | Purpose |
|---|---|
| `/` | Landing page |
| `/post/` | Post listing + search |
| `/post/{slug}/` | Individual post; `slug` = markdown filename (no extension) |
| `/rss.xml` | RSS feed |

All URLs use a **trailing slash**. Slug comes from the filename, e.g.
`content/post/usedeferredvalue.md` → `/post/usedeferredvalue/`.

## Target architecture

### Stack

- **Astro v5**, `output: 'static'`. No SSR adapter — pure static build.
- **Content Collections** (glob loader) over `src/content/post/*.md`. Zod schema:
  `{ title: string, date: date, description?: string }`. The legacy `path` field is
  not part of the schema and is ignored (schema uses `.strict()`-off / passthrough
  so old frontmatter with `path` still validates).
- **Shiki** (Astro built-in) for syntax highlighting. Dual theme
  `github-light` / `github-dark` to approximate the old VSCode look. Zero deps.
- **Pagefind** for full-text search — build-time static index, client-side query.
  Replaces flexsearch.
- **@astrojs/rss** → `/rss.xml`.
- **Dark mode**: CSS custom properties + a small inline no-FOUC `<script>` in
  `<head>` (reads `localStorage` then `prefers-color-scheme`, sets a
  `data-theme` attribute on `<html>` before paint). A `ThemeToggle` component
  flips and persists it. Replaces react-switch.
- **Styling**: Astro scoped `<style>` per component + a global stylesheet of CSS
  variables for theming. No CSS framework.
- **Images**: Astro's built-in relative-markdown-image optimization (Sharp).
  External URLs pass through untouched.

### Config

- `astro.config.mjs`: `trailingSlash: 'always'`, `site: 'https://til.vuongvu.me'`,
  markdown `shikiConfig` with dual themes, Pagefind integration.

### Routes

| URL | File |
|---|---|
| `/` | `src/pages/index.astro` |
| `/post/` | `src/pages/post/index.astro` (list + Pagefind search UI) |
| `/post/{slug}/` | `src/pages/post/[...slug].astro` (`getStaticPaths` from collection) |
| `/rss.xml` | `src/pages/rss.xml.js` |
| `/404` | `src/pages/404.astro` |
| `/admin/` | `src/pages/admin/index.astro` (client-side post editor) |

### Components (`.astro`, no React runtime)

- `BaseLayout` — `<head>` (per-page `<title>`, meta description, OpenGraph
  baseline), inline theme script, `Header`, `Footer`.
- `Header`, `Footer`, `ThemeToggle`.
- `PostCard` — one post row in the listing.
- `Search` — Pagefind UI mount.

### `/admin` editor

Client-side only. No auth, no backend, no worker.

- Static Astro page with a vanilla `<script type="module">` (no framework).
- Only new runtime dependency: **`marked`** (client-side markdown → HTML for
  preview).
- Layout: left `<textarea>` for markdown body, right live preview pane. Fields
  above: `title`, `date` (defaults to now, editable), `description`, `slug`
  (auto-derived from title via slugify, editable).
- Live preview: `input` event → `marked.parse(body)` → `innerHTML` into preview.
- "Download .md" button: assembles `---` frontmatter (`title`, `date`,
  `description`) `---` + blank line + body, creates a Blob, triggers download
  named `{slug}.md`.
- Author workflow: download → drop file into `src/content/post/` → commit → push
  → Cloudflare rebuilds.
- Ships publicly in the static build. Harmless: it generates a file locally in the
  browser and has zero access to the repo.
- `// ponytail:` no DOMPurify on the preview — local, single-user tool. Add
  sanitization only if `/admin` ever accepts untrusted input.

## Content migration

- `git mv content/ src/content/` (posts + assets together). Relative image paths
  `../assets/foo.png` keep resolving and now get Astro image optimization for
  free. **No post rewrites.**
- Content collection `post` reads `src/content/post/*.md`; slug = filename →
  matches the old URL scheme.
- Delete after migration: `static/admin` (Decap CMS), `gatsby-config.js`,
  `gatsby-node.js`, `gatsby-browser.js`, old `src/` (components/pages/templates/
  utils), `src/utils/typography.js`, and all `gatsby-*` / styled-components /
  typography / react-helmet dependencies from `package.json`.

## Deployment — Cloudflare Pages

- Connect the GitHub repo to Cloudflare Pages.
- Build command: `astro build`. Output directory: `dist/`. Static edge serving.
- No Workers, no SSR adapter, no auth infrastructure.
- Push markdown → auto rebuild + deploy.
- After first build, spot-check that the URL scheme matches 1:1. Add a
  `public/_redirects` file with 301s only if any path drifted (expected: none).
- Point `til.vuongvu.me` DNS/custom domain at the Pages project.

## Explicitly dropped (out of scope)

Per design decisions: Decap/Netlify CMS + its auth, PWA manifest,
OpenSearch descriptor, styled-components, typography.js, react-helmet,
gatsby-image. SSR / Cloudflare Workers (static covers everything).

## Success criteria

- All 91 posts render at their existing `/post/{slug}/` URLs with trailing slash.
- Syntax highlighting, images (relative + external), search, dark mode, and RSS
  all work.
- `/admin` produces a valid `.md` file that, when committed, builds into a correct
  post.
- Site builds and deploys as pure static output on Cloudflare Pages with no
  backend.
- No `gatsby-*`, `styled-components`, `react`, or `typography` dependencies remain.
