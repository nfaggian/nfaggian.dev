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
