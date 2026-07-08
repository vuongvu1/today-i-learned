# Today I Learned

URL: https://til.vuongvu.me

Hi there, I'm Vuong Vu, a frontend developer. I've encountered many interesting things during my work and learning journey, but I often forget them and end up searching for the same information repeatedly.

Today, I discovered the "Today I Learned" (TIL) concept, and it fits my needs for a few reasons:

- I want a place to note down interesting things just for myself.
- It doesn't require lengthy blog posts; short notes are enough.
- It's a great way for me to practice writing in English.

Built with [Astro](https://astro.build), deployed on Cloudflare Pages.

## Develop

Requires Node 20 (see `.nvmrc`).

```bash
nvm use
npm install
npm run dev        # http://localhost:4321
npm run build      # static output to dist/
npm test           # unit tests
```

## Write a post

Two ways:

1. Add a markdown file to `src/content/post/`. The filename is the URL slug
   (`/post/{filename}/`). Frontmatter: `title`, `date`, optional `description`.
2. Use the `/admin` editor: fill fields, write markdown with live preview,
   download the `.md`, drop it in `src/content/post/`, commit, push.

Images: put them in `src/content/assets/` and reference them relatively
(`![](../assets/foo.png)`); Astro optimizes them at build.

## Deploy (Cloudflare Pages)

Dashboard → connect this GitHub repo. Build command `astro build`, output
directory `dist/`, `NODE_VERSION=20`. Pushes to `master` auto-deploy.
Add `til.vuongvu.me` under Custom Domains.

Nice to meet you here! ♥️
