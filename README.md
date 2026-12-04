# Daybook Vault

Use this template to publish an Obsidian notebook with the [Daybook CLI](https://github.com/StatIndet/daybook).

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/StatIndet/daybook-vault)

## Write your first page

1. Create a repository from this template and clone it. Open its `vault/` folder in Obsidian.
2. Set your public URL, author name and site name in [daybook.yaml](daybook.yaml).
3. Edit the [Chinese homepage](vault/pages/home.md) and [English homepage](vault/pages/home-en.md). Each has a title, summary and Markdown body.
4. Create `vault/notes/First walk.md` with the content below. The filename becomes the title. Keep it stable after publishing.

```markdown
---
date: 2026-12-04
lang: en_US
tags: [fieldwork]
summary: A walk along the river after rain.
---

The water reached the lower steps this morning.
```

Use `vault/memos/` for short entries and `vault/attachments/` for images. Set `draft: true` to omit an entry from the generated site. See the [frontmatter examples](vault/notes/frontmatter.md).

## Preview locally

Install Node.js 24 or later and run these commands from the repository root in Bash.

```bash
npm ci
npm run build
npx wrangler d1 migrations apply DB --local
npm run dev -- --local
```

Open the address printed by Wrangler. The build installs the CLI pinned in `.daybook-version`, prepares Chromium for social cards, generates `public/` and tests the Worker. On Debian or Ubuntu with missing browser libraries, run `npm run daybook:setup-og -- --user-deps` after CLI setup.

## Publish with Cloudflare Workers Builds

Connect the repository's production branch. Use `npm run build` as the build command and `npm run deploy` as the deploy command. Configure the D1 database bound as `DB` and set its ID in `wrangler.jsonc`. The deploy command applies pending remote migrations before deploying the Worker and static assets.

D1 stores views and likes. The `SITE_PRESENCE` Durable Object counts active connections. The optional contribution calendar uses `GITHUB_CACHE` (KV). To enable daily refreshes, set `vars.GITHUB_USERNAME` to your login, configure a cron trigger and add a matching `::github-contributions{user="your-login" live="true"}` to the homepage.

Comments are disabled by default. To enable GitHub sign-in for comments and likes, configure giscus with your own Discussions repository and category in `daybook.yaml`. Update the privacy text to describe the features you enable.
