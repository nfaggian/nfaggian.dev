---
title: "Sample post: how this blog works"
description: "A placeholder post that shows the layout and how to write a new post. Delete or replace it before publishing."
tags: [sample]
math: true
---

<p class="note"><strong>Sample post.</strong> This page exists to check the layout and to show how posts are written. Delete this file (<code>_posts/2026-12-14-sample-post.md</code>) or replace it with a real post before the blog goes live.</p>

Every post is a Markdown file in the `_posts` folder. The file name sets the date and the address: `_posts/2026-12-14-sample-post.md` is published at `/blog/sample-post/`. GitHub Pages builds the page when the change reaches the `main` branch.

## Front matter

Each file starts with a short header:

```yaml
---
title: "The title of the post"
description: "One or two sentences used on the blog index, in search results and when the link is shared."
tags: [evaluation, agents]   # optional
math: true                   # optional, loads MathJax for equations
image: /og.png               # optional, the picture shown when the link is shared
---
```

Everything after the header is the post, written in GitHub-flavoured Markdown.

## What you can use

Headings, **bold**, *italics*, [links](https://faggian.dev/), lists and quotes all work as you would expect.

> A quote sits behind an accent rule, in the muted text colour.

Code blocks are highlighted with the site's colours:

```python
import numpy as np

def brier_score(p: np.ndarray, o: np.ndarray) -> float:
    """Mean squared error of probability forecasts p against outcomes o."""
    return float(np.mean((p - o) ** 2))
```

Tables:

| Setting | What it does |
|---|---|
| `title` | The headline of the post |
| `description` | The summary on the index and in link previews |
| `math` | Turns on equations for that post |

With `math: true` in the header, equations work inline, like \\( \bar{x} = \frac{1}{n}\sum_i x_i \\), or on their own line:

$$
\mathrm{BS} = \frac{1}{N} \sum_{t=1}^{N} \left( f_t - o_t \right)^2
$$

Footnotes work too.[^1]

## Previewing on your computer

From the repository folder, run `bundle install` once, then `bundle exec jekyll serve` and open <http://localhost:4000/blog/>.

[^1]: Like this one.
