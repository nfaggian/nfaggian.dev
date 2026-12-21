---
title: "One more reader: running an agent in shadow mode"
description: "Before anyone relies on an agent, let it work real cases in the shadows and compare it with the people doing the job today. The catch is that those people don't agree with each other either. A lesson from brain scans on what to compare it with."
tags: [agents, production, evaluation]
series: production
part: 1
interactive: true
glossary: [shadow-deployment, image-segmentation, inter-rater-reliability, dice-coefficient, golden-set, cohens-kappa]
reading: [paulsen-2008-predict-hd, dice-1945, warfield-2004-staple, bland-altman-1986]
---

I spent years in computer vision and neuroscience. Give two careful experts the same brain scan and ask them to outline the same small structure, and they won't draw the same line.

That turns out to matter a lot when you put an agent into production.

The last series was about judging an agent before it ships, and it ended with [golden sets going stale](/blog/golden-sets-go-stale/) once real users arrive. This is the first post in a new one, about the step after that: getting an agent into the real work without anyone getting hurt along the way.

## Run it in the shadows first

The safest first step I know is [shadow mode](/blog/glossary/#shadow-deployment). The agent sees the same real cases as the people doing the job today, at the same time, and does the work. Its answers are logged and nobody acts on them. The current process carries on exactly as before.

<div class="ex ex-fig" data-ex="shadowflow"></div>

You get two things a golden set can't give you. The cases are the real mix, not the ones you imagined before launch. And when the agent is wrong, nothing happens, except that you learn something.

Then you compare. And the first comparison usually looks bad, because the agent disagrees with the people a lot more than anyone expected.

The tempting move is to treat the people as the answer key and call every disagreement an agent error. That's where the brain scans come in.

## What brain scans taught me about disagreement

The caudate nucleus is a small structure deep in the brain, curled like a comma beside the fluid-filled ventricles. In Huntington's disease it shrinks, and it starts shrinking years before symptoms appear. The [PREDICT-HD study](https://doi.org/10.1136/jnnp.2007.128728) found striatal volumes, including the caudate, were already smaller in gene carriers one to two decades before their estimated diagnosis. So measuring the caudate's volume over time is one way to track the disease.

To measure it, someone outlines it on each slice of the scan. That's [segmentation](/blog/glossary/#image-segmentation), and for a long time it was done by hand, by trained tracers. Two tracers working on the same scan will mostly agree. Where they differ is at the edges, where the caudate fades into the tissue around it and the boundary is a judgement call. Their volumes come out a little different, and neither of them is wrong.

So when an automated method comes along, the field doesn't ask whether it matches tracer A. It asks whether the method disagrees with the experts more than the experts disagree with each other. The usual yardstick is an overlap score like the [Dice coefficient](/blog/glossary/#dice-coefficient), and [Warfield, Zou and Wells (2004)](https://doi.org/10.1109/TMI.2004.828354) went further, with a method called STAPLE that estimates the true outline from several experts and how reliable each one is. For volumes, the comparison is often a [Bland–Altman plot](https://doi.org/10.1016/S0140-6736(86)90837-8) of the differences between two measurements, which shows how far apart they tend to be. Either way, the experts' own disagreement sets the bar. A method that lands inside it is, for practical purposes, one more reader.

<div class="ex" data-ex="shadow"></div>

The outlines in that figure are drawn by hand to show the idea. They aren't from a real scan.

## The same test for an agent

Shadow mode gives you exactly the setup to run this test, if you design for it.

For a sample of cases, have two people do the work independently, without seeing each other's answer. Measure how often they disagree. That's your [inter-rater](/blog/glossary/#inter-rater-reliability) bar, and experts usually disagree more than people assume. Then measure how often the agent disagrees with each of them.

If the agent disagrees with them about as often as they disagree with each other, it's one more reader. If it disagrees more, it isn't there yet, and now you know by how much.

Two details matter. Agreement on easy cases is cheap, so use a chance-corrected score like [Cohen's kappa](/blog/glossary/#cohens-kappa) when most cases get the same answer. And the overall number hides the interesting part. Split the disagreements in two:

- **The experts agree and the agent doesn't.** These are the agent's mistakes. Fix them, and add the cases to your [golden set](/blog/glossary/#golden-set) so they stay fixed.
- **The experts disagree with each other too.** These are the fuzzy edges. Blaming the agent here teaches you nothing. They usually point to a rule nobody has written down, and sorting them out improves the process for the people as well as the agent.

## How long to stay in the shadows

Longer than feels comfortable. You're waiting for two things: enough of the rare, [costly cases](/blog/what-is-a-mistake-worth/) to count them, and enough of an ordinary week, month or quarter to see the work move. A fortnight of shadow mode over the holidays tells you about the holidays.

It isn't free, either. Doubling up on a sample of cases costs people's time, and someone has to read the disagreements. But it costs much less than finding out in production.

## What I'd do

- **Run the agent beside the current process before anyone relies on it,** on the real cases, with its output logged and not used.
- **Measure how much the experts disagree with each other first.** That's the bar, not perfection.
- **Judge the agent against that bar,** with a chance-corrected score when most cases get the same answer.
- **Split the disagreements.** Where the experts agree, the agent is probably wrong. Where they don't, the rule is unclear.
- **Stay in shadow mode until you've seen the rare cases,** not just until the averages settle.

The people already doing the work are the best test you'll get. Just don't treat any one of them as the answer key.
