---
title: "Earning trust in agents, one chart at a time"
description: "I think a lack of trust is what holds back agent adoption more than anything else. This post pulls the six earlier posts together into one story about earning that trust, with a small interactive model for each idea."
tags: [evaluation, agents, trust]
series: evaluation
part: 7
interactive: true
glossary: [appropriate-reliance, misuse-and-disuse, end-to-end-recall, cohens-kappa, base-rate, red-teaming, llm-as-a-judge, criteria-drift, paired-difference-test, cost-loss-model, golden-set, dataset-shift]
reading: [lee-see-2004, parasuraman-riley-1997, shankar-2024]
---

I think the biggest thing holding back agents isn't capability. It's trust. An agent can do the work well and still sit unused, because the people who would rely on it aren't sure when they can.

That's not a reason to ask people to trust agents more. Researchers who study automation make a sharper point. What you want is trust that matches what the system can actually do. [Lee and See (2004)](https://doi.org/10.1518/hfes.46.1.50_30392) call that calibrated trust, and it's what leads to [appropriate reliance](/blog/glossary/#appropriate-reliance). Too little and people ignore a system that would have helped them. Too much and they lean on it where it fails. [Parasuraman and Riley (1997)](https://doi.org/10.1518/001872097778543886) called these [disuse and misuse](/blog/glossary/#misuse-and-disuse), and both are expensive.

So the job of evaluation, as I see it, is to give people the evidence to trust an agent the right amount. That's the thread through the six earlier posts. This one pulls them together, adds one idea from a recent walk about checking the grader, and gives each idea a small interactive model. The numbers in every model are made up to show the shape, not taken from any real system.

## Give people one number they can trust

The [first post](/blog/evaluating-an-agent-pipeline/) argued for a single topline, defined from the point of view of the person who relies on the result: of the things that should have been found, how many did the agent find and back with evidence? That's [end-to-end recall](/blog/glossary/#end-to-end-recall), paired with a measure of false alarms so it can't be gamed by flagging everything. Then you score each stage, so you know where to dig when the topline moves.

Stages multiply. Four stages that each look fine on their own can still lose a lot by the end.

<div class="ex" data-ex="funnel"></div>

People trust the topline because it's about them. The stage numbers are for the team.

## Make the score honest about what it's scoring

The [second post](/blog/score-agent-labels-like-forecasts/) was about scoring an agent that puts things in categories. Accuracy flatters the common answer. When real issues are rare, an agent that never flags anything can match or even beat one that actually works on accuracy, as this model shows. A chance-corrected score like [Cohen's kappa](/blog/glossary/#cohens-kappa) catches that, because it asks how much better the agent did than guessing at the [base rate](/blog/glossary/#base-rate).

<div class="ex" data-ex="kappa"></div>

Nothing loses trust faster than a high score on an agent that people can see is useless. A score that can be fooled this easily shouldn't be shown to anyone.

## Use the right kind of evidence

The [third post](/blog/archetypes-of-agent-evaluation/) described eight patterns for evaluating agents. Each one answers a different question, and none of them answers them all. Trust comes from using the one that fits the question people are actually asking.

<div class="ex" data-ex="archetypes"></div>

In practice you need several. The exam and the sandbox keep you from breaking things. A [rubric judge](/blog/glossary/#llm-as-a-judge) scales the reading of open-ended work. The [red team](/blog/glossary/#red-teaming) looks for the failures nobody planned for. And the field trial is what finally convinces the people who'll use it.

## Check the grader before you trust its scores

Most of the scoring above leans on a grader, and more and more often that grader is a model. A [rubric judge](/blog/glossary/#llm-as-a-judge) is only worth trusting if it agrees with the people whose judgement it stands in for. So before anyone relies on its scores, show the experts a sample of cases with the judge's grade beside their own, and report how often they agree, ideally with a chance-corrected score like the kappa above.

That check isn't a one-off. [Shankar et al. (2024)](https://arxiv.org/abs/2404.12272) watched practitioners use a tool, EvalGen, to build graders for model outputs, and found that their criteria kept changing as they graded. Reading outputs changed what they thought a good output was. They call this [criteria drift](/blog/glossary/#criteria-drift). The study saw it within grading sessions, not over months, but I'd expect the same in production: a judge lined up with your experts once can fall out of step with them, even though nothing about the judge has changed.

<div class="ex" data-ex="judge"></div>

I'd keep a person grading a small, steady sample, plus the cases where the judge and the experts disagree most, and anything high-stakes. Then re-check the judge against them on a schedule. When the people relying on an agent can see that its grader still agrees with their experts, they have a reason to trust the numbers it produces.

## Don't claim a gain you can't show

The [fourth post](/blog/climb-by-consensus/) was about improving an agent by climbing on its eval without fooling yourself. Every eval score has noise in it, from which cases happened to land in the set and from runs that don't repeat exactly. If you celebrate a two-point gain that was really noise, you'll eventually have to walk it back, and people remember that.

<div class="ex" data-ex="noise"></div>

With a few hundred cases, small gains sit inside the noise. Repeat the runs, compare the two versions [case by case on the same tasks](/blog/glossary/#paired-difference-test), and hold a change until the evidence is clear. Being the team that never oversells is worth a lot.

## Weigh mistakes by what they cost

The [fifth post](/blog/what-is-a-mistake-worth/) asked what a mistake is worth. A missed issue and a false alarm rarely cost the same, and they cost different amounts to different people. The [cost-loss model](/blog/glossary/#cost-loss-model) makes that simple: weigh each kind of error by what it costs the person relying on the agent, and the right setting follows.

<div class="ex" data-ex="cost"></div>

This is where trust becomes personal. A compliance team and a sales team can look at the same agent and want very different thresholds. If you only ever report accuracy, you're telling both of them a setting that may suit neither.

## Keep earning it after launch

The [sixth post](/blog/golden-sets-go-stale/) was about what happens once real users turn up. The [golden set](/blog/glossary/#golden-set) you launched with describes the work as you imagined it. Then the work moves, through [dataset shift](/blog/glossary/#dataset-shift) and changing answers, and the old score keeps saying everything is fine.

<div class="ex" data-ex="stale"></div>

Trust isn't something you earn once at launch. People notice when an agent starts missing things that the dashboard doesn't show. A rolling slice of real work is how you notice first.

## What I'd do

If I had to put the whole series on one page, it would be this.

- **Agree on one number that's about the user,** and score the stages behind it so you can explain it when it moves.
- **Use scores that can't be fooled by the easy answer,** and always show how often the thing you care about actually happens.
- **Pick the kind of evaluation that answers the question people are asking,** and use several, because no single one covers everything.
- **Check the grader against your experts,** keep people grading a steady sample, and re-check on a schedule, because their criteria move.
- **Put error bars on every claim,** and only announce gains that clear them.
- **Ask who pays for each mistake,** and report what the agent is worth to them, not just how often it's right.
- **Keep measuring on real work after launch,** and show the new numbers beside the old ones.

None of this makes people trust an agent more than they should. It gives them what they need to trust it the right amount, and I think that's what gets an agent from a promising pilot into the work people do every day.
