---
title: "Golden sets go stale: what changes when real users arrive"
description: "An eval set is a snapshot of the work as you imagined it before launch. Once real users arrive, the work moves, and the set quietly stops measuring what matters. How to notice, and how to keep the eval honest."
tags: [evaluation, agents, production]
series: evaluation
part: 6
glossary: [golden-set, held-out-set, dataset-shift, concept-drift, adaptive-overfitting, benchmark-contamination]
reading: [recht-2019, koh-2021-wilds, kiela-2021-dynabench, white-2024-livebench, rabanser-2019, sculley-2015, dwork-2015, contamination-survey]
---

Every agent I've seen go live was first judged on a [golden set](/blog/glossary/#golden-set): a few hundred examples, written before launch, with answers people had checked. The scores looked good, the team felt confident, and the agent shipped. A few months later the golden set still said the agent was good. The people using it weren't so sure.

The golden set wasn't wrong on the day it was written. It was a careful picture of the work as the team imagined it. Then real users turned up, and the work moved.

This is the sixth post in a short series on evaluating agents. The first five cover [what to measure](/blog/evaluating-an-agent-pipeline/), [how to score labels](/blog/score-agent-labels-like-forecasts/), [which kind of evaluation fits](/blog/archetypes-of-agent-evaluation/), [improving without chasing noise](/blog/climb-by-consensus/) and [what a mistake is worth](/blog/what-is-a-mistake-worth/). They're mostly about judging an agent before it ships. This one is about what happens to that judgement once it does.

## Four ways a golden set goes stale

### The questions change

People bring an agent things nobody wrote a test for. Longer questions, or three at once. Screenshots and error logs. Questions about a feature that launched last month, in words the team never uses. When the data an agent sees in use differs from the data it was tested on, machine learning researchers call it [dataset shift](https://en.wikipedia.org/wiki/Dataset_shift). The commonest kind is a change in the inputs alone, called covariate shift. I'd guess it's the main reason a good eval score stops meaning much.

### The right answers change

Sometimes the questions stay put and the answers move. A policy is rewritten, a price changes, a product is retired, a new regulation comes in. An answer that was right when the golden set was labelled is now wrong, and an agent that has picked up the new rule gets marked down for it. That's [concept drift](https://en.wikipedia.org/wiki/Concept_drift): the link between the input and the right answer has changed. A golden set is an answer key, and answer keys age.

### The set wears out

If you improve an agent by [climbing on its eval](/blog/climb-by-consensus/), you're slowly fitting the agent to that eval. Every change you keep because it helped on the set is a small decision made with the set. Over hundreds of those decisions, the score starts to overstate how well the agent will do on new work. That's [adaptive overfitting](https://arxiv.org/abs/1506.02629). Public benchmarks have a second problem. Their tasks and answers can end up in a model's training data, which is called [benchmark contamination](/blog/glossary/#benchmark-contamination), so a high score may reflect memory rather than ability ([Xu et al., 2024](https://arxiv.org/abs/2406.04244)).

### The agent changes the work

Once people rely on an agent, they change how they work around it. They learn which questions it handles well and stop asking the others. They phrase things the way it seems to like. So the traffic you sample after launch is partly shaped by the agent itself. [Sculley et al. (2015)](https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems) describe feedback loops like this as one of the hidden costs of running machine learning systems, and they're hard to see from any fixed test set.

## How big is the gap?

Bigger than most teams expect, and not always in the way they expect.

[Recht et al. (2019)](https://arxiv.org/abs/1902.10811) rebuilt the test sets for two well-known image benchmarks, CIFAR-10 and ImageNet, following the original collection process as closely as they could. A fresh set, collected the same way, was enough to knock the numbers down: accuracy dropped by 3 to 15 percentage points on CIFAR-10 and 11 to 14 points on ImageNet. But the order of the models mostly held. Models that did better on the old set did better on the new one. The authors' evidence pointed not to years of tuning on the old test sets, but to the models struggling with images slightly harder than the originals. On those large public benchmarks, the wear from reuse turned out smaller than feared. A small private golden set that has been tuned on hundreds of times has much less protection.

I think that's a useful lesson for agents. A golden set can keep ranking two versions of an agent sensibly long after its absolute score has stopped meaning much. The number you quote to stakeholders is the first thing to go stale.

Real shifts can be much bigger. The [WILDS benchmark](https://arxiv.org/abs/2012.07421) collected data where the shift is real: different hospitals, different regions, different years. Models trained and tested in one setting often lost a lot of performance in another ([Koh et al., 2021](https://arxiv.org/abs/2012.07421)). Benchmarks themselves go stale quickly too. [Dynabench](https://arxiv.org/abs/2104.14337) started from the observation that models were reaching human-level scores on popular benchmarks while people could still easily find examples that broke them ([Kiela et al., 2021](https://arxiv.org/abs/2104.14337)). [LiveBench](https://arxiv.org/abs/2406.19314) tackles contamination by releasing new questions regularly and scoring against objective answers ([White et al., 2025](https://arxiv.org/abs/2406.19314)).

## Keeping the eval honest after launch

None of this means throwing the golden set away. It means adding to it and reading it differently. Here's what I'd do.

- **Freeze an anchor set.** Keep the original golden set unchanged, so you can compare versions of the agent on the same yardstick over time. Only change an answer when the right answer has changed, and write down when and why.
- **Add a rolling set from real use.** Every few weeks, sample real interactions, have people label a small batch, and add it as a new slice. Stamp each example with the date it came in.
- **Report the slices side by side.** Show the anchor score and the newest slice together. If the anchor stays high and the new slice falls, the agent hasn't got worse. The work has moved, and the anchor no longer describes it.
- **Watch the inputs before the labels arrive.** Labels are slow and expensive, but the inputs are already there. Compare the mix of incoming requests with the golden set: length, topic, language, the tools they need. You can flag a shift in the inputs without a single label. [Rabanser et al. (2019)](https://arxiv.org/abs/1810.11953) compared methods for detecting this kind of shift and found that simple two-sample tests on a trained classifier's outputs, comparing its predictions on old and new inputs, worked best.
- **Use the signals users give you, carefully.** Complaints, corrections, escalations and overrides are labels you get for free. They're also biased: they come from the users who bother, about the failures they notice. Treat them as a pointer to where to label, not as a score.
- **Keep the held-out set held out.** If you kept a [held-out set](/blog/glossary/#held-out-set) back before launch, it's now the slice you trust least to be current and most to be untouched. Look at it rarely, at milestones.

## A worked example

The numbers here are made up, but the shape is common. A team builds a support agent for a software product. Before launch it scores 88% on a golden set of 300 questions written by the product team.

Three months after launch, they sample 200 real questions and have two people label them. On this new slice the agent scores 74%. On the anchor set it scores 89%, as good as ever.

The 52 failures on the new slice tell the story. About a third are about a feature that shipped after the golden set was written. About a third are long messages that ask several things at once, which the golden set barely had. The rest are scattered: unusual phrasing, pasted error logs, and a handful of answers that changed when a policy did. The agent didn't get worse. The work moved, and the anchor set could never have shown it.

The fix isn't to rewrite the golden set. Add the new slice, fix the agent where the slice points, and keep reporting both numbers. The next sample will show whether the gap is closing.

## What it costs, and what it doesn't fix

Live labels are slow and they take people's time, so the rolling slices will be small, and small slices are noisy. The [noise lessons](/blog/climb-by-consensus/) still apply: put error bars on a slice before you act on it. Sampling from real use also means reading real people's requests, which needs consent, care and usually some redaction before anyone labels them. And a rolling set only measures the work that reaches you. It says nothing about the people who tried the agent once and left.

An eval set is a snapshot of the work as you imagined it before launch. That's exactly what you need to ship. After launch the question changes, from how good the agent is to how good it is at the work people actually bring it. The golden set can't answer that on its own. Your users can, if you keep asking them.
