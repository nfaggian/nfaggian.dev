---
title: "When should an agent hand over?"
description: "An agent should give some cases back to a person. Where the cut-off sits decides how many mistakes get through, and how many people you need."
tags: [agents, production, evaluation]
series: production
part: 2
interactive: true
glossary: [selective-prediction, learning-to-defer, correlated-errors, probability-calibration, cost-loss-model, shadow-deployment, golden-set, human-in-the-loop]
reading: [dvijotham-2023-codoc, hendrickx-2024-reject, kim-2025-correlated-errors, feng-2024-abstain]
---

An agent doesn't have to do all of the work to be useful. It just has to know when to give a case back to a person.

One way to do that is a cut-off. If the agent is less sure than the cut-off, a person gets the case. If it's more sure, it keeps it. I think where the cut-off sits is interesting. It looks like a model setting, but when you move it you change how many people you need, so it's a staffing decision as well.

It also lines up with the path to production. In [shadow mode](/blog/one-more-reader/) people do everything, so the cut-off is as high as it goes. When you go live it starts to come down. When the work changes, it has to go back up.

<div class="ex" data-ex="handover"></div>

## What does a mistake cost?

Handing a case over takes someone's time. A mistake that slips through usually costs more. How much more is what sets the cut-off, which is the same argument as [what a mistake is worth](/blog/what-is-a-mistake-worth/). Two teams can run the same agent, put the cut-off in different places, and both be right.

You also need to know how often the agent is wrong when it says it's sure. An agent that says it's 90% sure isn't always right 90% of the time, so check its [calibration](/blog/glossary/#probability-calibration). Shadow mode is a good place to do that, because you have the agent's answers, how sure it was and what the people decided, all on the same real cases.

There's some evidence that this can work. Google DeepMind built a system called CoDoC, which learns from past cases when to go with a medical AI's reading and when to [hand the case to clinicians](/blog/glossary/#learning-to-defer). On a large set of UK mammograms it gave 25% fewer false positives than the screening programme's usual two readers with arbitration, with the same rate of missed cancers, and 66% less work for clinicians ([Dvijotham et al., 2023](https://doi.org/10.1038/s41591-023-02437-x)). Those were past scans, not live use, and the authors say it still needs testing in practice.

## What the cut-off misses

The cut-off only helps when the agent knows it's unsure. Sometimes it's wrong and very sure. Those cases sit above any cut-off you'd pick, so nobody looks at them. In the figure, you'd have to hand over nearly everything to catch the last two.

I think this is maybe a good avenue for a council of agents.

Take the brain scans from [the last post](/blog/one-more-reader/). If you wanted to outline the caudate automatically, you could try several different methods. Where their outlines match, keep them. Where they don't, a person draws it.

You could do the same with agents. When I'm comparing models, I might compare Google's models against Anthropic's, and other models too. Usually I want to pick a winner, but I also try different models to see what the different outcomes look like. For a handover, the cases where they come out differently are the useful ones, because a person should look at those. I already do something like this when I build software: [Gemini reviews Claude's work](/building/#review), and the other way round.

So if the council agrees, the case goes through. If it splits, a person gets it. It's the same idea as [climbing by consensus](/blog/climb-by-consensus/), but on live cases instead of evals.

## When the council gets it wrong

A council only catches a confident mistake if the other models don't make the same one, and often they do. One study found that on one leaderboard, when two models were both wrong, they gave the same wrong answer about 60% of the time, where guessing would give about a third. Models from the same company, or built the same way, shared more of their mistakes. The bigger, more accurate models shared a lot of them even across companies ([Kim et al., 2025](https://arxiv.org/abs/2506.07962)).

So three copies of the same model aren't much of a council. Use models from different companies, and check how often they're wrong together on your own cases before you rely on them.

It can help. In one set of experiments, having models probe each other beat the best single-model method at deciding when to hold back an answer in 9 of 12 tests ([Feng et al., 2024](https://arxiv.org/abs/2402.00367)). It also costs more, because every case runs several times, so save it for work where a mistake is expensive.

## What I'd do

- Start with people doing everything, and bring the cut-off down as the evidence comes in.
- Set it from what a mistake costs, not from a round number like 90%.
- Before you move it, work out who's going to pick up the cases the agent gives back.
- Check a sample of what the agent keeps. That's where you'll find the mistakes it was sure about, and where you'll notice that the work has changed.
- If a mistake is expensive, add a second model from a different company and send the splits to a person.
- Expect to move the cut-off back up at some point.

You'll keep moving the cut-off as the work changes, and the number of people you need will move with it.
