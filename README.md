# faggian.dev

Personal site of Dr Nathan Faggian, served by GitHub Pages at https://faggian.dev.

The hero animation is a swarm of agents on a cellular pheromone field; the footer strip is Rule 110.
Fonts: Geist and Geist Mono (SIL Open Font License 1.1, see fonts/OFL.txt).

## Blog

The blog lives at https://faggian.dev/blog/. GitHub Pages builds it with Jekyll; the home page and other files without front matter are served as they are.

- Write a post: add a Markdown file to `_posts/` named `YYYY-MM-DD-short-title.md`, with a `title` and `description` in its front matter (see the existing posts for examples). It is published at `/blog/short-title/`.
- Equations: add `math: true` to a post's front matter.
- Glossary: terms live in `_data/glossary.yml` (id, term, optional aka, definition, sources). List the ids a post uses in its front matter, for example `glossary: [overfitting, held-out-set]`. The post then ends with links to those terms, and `/blog/glossary/` lists every term with its sources and the posts that use it. Add new terms to the data file when a post introduces them.
- Feed: `/blog/feed.xml`. Blog sitemap: `/blog/sitemap.xml`.
- Templates and styles: `_layouts/`, `_includes/`, `blog/blog.css`, `blog/blog.js`.
- Preview locally: `bundle install`, then `bundle exec jekyll serve` and open http://localhost:4000/blog/.

## Private CV links

The home page carries the CV encrypted. Each person gets their own link, `https://faggian.dev/r/<name>#k=<code>`. The code after `#` never reaches a server, and the page moves the address bar to `/r/<name>`, so Cloudflare Web Analytics counts each link's visits under its own path (filter by path starting `/r/`). Codes are never stored in this repo, and a link's name can only be read with its code.

`tools/cv-link.mjs` manages the links with Node 18 or later and nothing to install:

- New link: `node tools/cv-link.mjs add <name> --note "who it's for"`. It asks for any link that already works (to unlock the CV key), adds a slot to `index.html` and prints the new link once. Add `--keep-link` to also save the link in `private/cv-links.csv`.
- Which link is this: `node tools/cv-link.mjs check`, then paste a link.
- Turn a link off: `node tools/cv-link.mjs revoke`, then paste the link.
- What you've made: `node tools/cv-link.mjs list` reads `private/cv-links.csv` (names, dates and notes; git ignores the folder). `node tools/cv-link.mjs count` says how many links the page holds.

Commit and push `index.html` after `add` or `revoke` for the change to go live. Codes go in as hidden input, so they stay out of shell history.
