---
title: "Score agent labels like forecasts"
description: "Forecasters have scored categorical forecasts for decades. Their contingency tables and skill scores catch failures in agent classifiers that a single accuracy figure hides."
tags: [evaluation, verification, agents]
series: evaluation
part: 2
glossary: [forecast-verification, contingency-table, distributions-approach, accuracy, heidke-skill-score, cohens-kappa, ordinal-data, gerrity-score, equitable-score, hit-rate]
reading: [jwgfvr-faq]
math: true
---

Most agent pipelines contain a classifier, even when nobody calls it one. A model reads a document and picks a label from a fixed list: relevant or not, which category, how severe. The usual report is a single accuracy figure. Forecast verification solved this problem a long time ago, and its tools are worth borrowing.

The [forecast verification FAQ](https://jwgfvr.github.io/forecastverification/#Multi-category), maintained by the WWRP Joint Working Group on Forecast Verification Research, has a short section on multi-category forecasts. I relied on it for years when verifying weather forecasts. Almost all of it carries straight across to scoring the labels a language model produces.

## Start with the table, not a number

Put the agent's labels in the rows and the reference labels, the ones a careful person decided, in the columns. Each cell counts how often the agent said one category when the truth was another. Forecasters call this a multi-category contingency table. Machine learning calls it a [confusion matrix](https://en.wikipedia.org/wiki/Confusion_matrix).

A perfect labeller fills only the diagonal. Everything off the diagonal tells you how it fails. The totals at the edges tell you something different: whether the agent uses each category about as often as it really occurs. The FAQ calls reading the whole table this way the distributions approach. Its strength is diagnosis. Its weakness is that it does not fit on a slide as one number, which is exactly why it gets skipped.

Here is an example. Suppose an agent sorts 200 items into three ordered levels: none, minor and major. The numbers are illustrative, chosen to show the effect.

| Agent says ↓ · Reference → | None | Minor | Major | Total |
|---|---|---|---|---|
| None | 120 | 10 | 2 | 132 |
| Minor | 8 | 30 | 6 | 44 |
| Major | 2 | 10 | 12 | 24 |
| Total | 130 | 50 | 20 | 200 |

Two things stand out before any score is calculated. The agent says "major" a little more often than it occurs (24 against 20) and "minor" a little less often (44 against 50). And the two worst errors, a major item called none and a none item called major, are rare but present. Neither shows up in an accuracy figure.

## Compare the distributions

Plot how often the agent uses each label next to how often each label is true. As the FAQ points out, this checks the overall mix, not whether individual labels are right. It is still the quickest test I know for a common habit of language models: drifting towards a favourite label, often the safe middle one, when a prompt or a model changes.

## Accuracy flatters the common category

Accuracy is the share of items on the diagonal:

$$
\text{Accuracy} = \frac{1}{N}\sum_{i=1}^{K} n(x_i, y_i)
$$

Here it is (120 + 30 + 12) / 200 = 0.81. That sounds good until you notice that an agent which answers "none" every time scores 0.65. Accuracy is dominated by the most common category, and in most real labelling tasks the common category is the uninteresting one.

## Measure skill against chance

The Heidke skill score asks how much better than chance the labels are. It compares the hits with the hits you would expect if labels were assigned at random with the same totals:

$$
\text{HSS} = \frac{\frac{1}{N}\sum_{i} n(x_i,y_i) - \frac{1}{N^2}\sum_{i} N(x_i)\,N(y_i)}{1 - \frac{1}{N^2}\sum_{i} N(x_i)\,N(y_i)}
$$

Zero means no skill and one is perfect. For the example it is 0.62, and the agent that always says "none" drops to exactly 0.

If this looks familiar, it is the same calculation as [Cohen's kappa](https://en.wikipedia.org/wiki/Cohen's_kappa), which is used to measure agreement between two human annotators. The two fields arrived at the same statistic, which is useful. You can report the agent's agreement with the reference on the same scale as your annotators' agreement with each other, which gives you a rough sense of how close the agent is to the ceiling the task allows, provided both are measured on the same items.

## Use a score that knows the order

When the categories are [ordered](https://en.wikipedia.org/wiki/Ordinal_data), not all mistakes are equal. Calling a major item minor is a near miss. Calling it none is a failure. The Heidke score treats them the same, and the FAQ notes that it rewards conservative labelling.

The Gerrity score addresses both. It weights every cell of the table with a scoring matrix built from how often each category is observed:

$$
\text{GS} = \frac{1}{N}\sum_{i=1}^{K}\sum_{j=1}^{K} n(x_i, y_j)\, s_{ij}
$$

Getting a rare category right earns more than getting a common one right, and near misses cost less than distant ones. With these numbers, calling a major item minor even earns partial credit. Both random and constant labels score zero. That last property, being equitable, is the one I care about most, because you cannot game the score by always picking the same answer.

To see why it matters, compare two agents on the same 200 items. Agent A is the one above. Agent B plays it safe and never says "major": every major item becomes minor or none.

| | Accuracy | Heidke | Gerrity |
|---|---|---|---|
| Agent A | 0.81 | 0.62 | 0.64 |
| Agent B, never says "major" | 0.80 | 0.57 | 0.34 |
| Always says "none" | 0.65 | 0.00 | 0.00 |

On accuracy the two agents look almost the same. The Heidke score separates them a little. The Gerrity score almost halves B's result, because B has given up on the rarest category, which here is also the one that matters most. If finding the major items is the reason the system exists, only one of these numbers tells you so.

## Split it where you make decisions

The FAQ also notes that any problem with K categories can be turned into K − 1 yes or no problems: "minor or worse" against none, and "major" against everything below it. Each split is an ordinary two by two table with hit rates and false alarm rates, and those map directly onto decisions: what to escalate, what to send to a reviewer, what to drop. I use the full table to understand the labeller and the splits to set thresholds.

## What I would do

- Report the contingency table every time, with its totals.
- Plot the label mix against the reference mix after every prompt or model change.
- Report a chance-corrected score, and your annotators' agreement on the same scale.
- If the labels are ordered, report the Gerrity score as well.
- Turn the table into yes or no splits only at the point of decision.

None of this needs new tooling. It needs a reference set labelled by people, and the discipline to look at the whole table before reaching for a single number. Forecasters learnt that lesson scoring confident forecasts against weather that did not cooperate. Agents sound confident too.
