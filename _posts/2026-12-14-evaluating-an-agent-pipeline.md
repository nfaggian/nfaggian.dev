---
title: "One number to trust, the rest to debug: evaluating agent pipelines"
description: "How to evaluate a multi-step agent system: pick one end-to-end number, explain it stage by stage, keep a held-out set honest, and count what flows between the stages."
tags: [evaluation, agents]
series: evaluation
part: 1
glossary: [forecast-verification, overfitting, human-in-the-loop, rag, entity-resolution, end-to-end-recall, goodharts-law, held-out-set, data-leakage, ablation-study, precision, hit-rate, funnel-analysis]
---

Most agent demos come with one impressive number. The first question I ask is not how high it is, but what it was measured on.

I spent years [verifying weather and bushfire forecasts](https://en.wikipedia.org/wiki/Forecast_verification) before I worked on AI systems, and that work leaves a habit: a forecast scored against the data used to build it tells you [how well it fits](https://en.wikipedia.org/wiki/Overfitting), not how well it predicts. Agent systems are no different. They are just harder to score, because a single answer is the product of many steps, each of which can quietly go wrong.

Most agent systems that do real work are pipelines. They search, read, judge and report, and often a [person makes the final call](https://en.wikipedia.org/wiki/Human-in-the-loop). Research assistants, support triage, coding agents and document review all share that shape, and they share the same evaluation mistakes. This is how I would approach any of them.

## Think in stages

Most [retrieval-heavy](https://en.wikipedia.org/wiki/Retrieval-augmented_generation) agent systems break down into a few steps:

1. **Find:** gather candidate sources or records.
2. **Read:** fetch them and reduce them to the text that matters.
3. **Judge:** decide what each one says, whether it matters, and whether it is about the right thing, which is its own problem called [entity resolution](https://en.wikipedia.org/wiki/Record_linkage).
4. **Report:** give a person a result they can check against its sources.

Each stage can be evaluated on its own. The trap is to start there.

## One number, defined end to end

Start with a single topline measure, defined from the point of view of the person who relies on the result: of the things that should have been found, what share did the system find and support with evidence? It is end-to-end [recall](https://en.wikipedia.org/wiki/Precision_and_recall), with the extra condition that each finding is backed by evidence. It says nothing about which stage did the work, and that is deliberate.

A topline number earns its place by being harder to game than any stage score, as long as you pair it with [precision](https://en.wikipedia.org/wiki/Precision_and_recall), or another measure of false alarms or reviewer workload. Recall on its own rewards a system that flags everything, which is [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart's_law) in miniature. It is easy to make search look better by returning more links, or judgement look better by labelling fewer items as relevant. Neither helps if the person relying on the result still misses the thing that mattered. One end-to-end number keeps everyone, including the people building each stage, pointed at the outcome.

It also forces you to write down what "should have been found" means. Before you can measure it you need a set of examples whose answers have been established independently, by people, and you need to agree on what counts as found. Most of the real work of evaluation is in that set, not in the scoring code.

## A question for every stage

The topline tells you whether the system works. It cannot tell you why, or what to fix. For that, each stage gets its own question:

| Stage | The question it answers |
|---|---|
| Find | Did we find the sources that matter, not just many sources? |
| Read | Of the sources we found, how many did we actually read? |
| Judge | Given the right evidence, are the judgements correct, and about the right thing? |
| Report | Could a person check every claim against its source? |

When the topline moves, these tell you where it moved. When it does not move but a stage improves, they tell you that the gain was lost further down the pipeline, or that the stage was never the bottleneck. Both are worth knowing.

## Keep a held-out set honest

Any system tuned against a fixed set of examples ends up fitted to them. Every prompt change, threshold and filter gets checked against that set, and however careful you are, a strong result there is a statement about fit, not a forecast of how the system will do on new cases.

So set a second set of examples aside on day one, call it [held out](https://en.wikipedia.org/wiki/Training,_validation,_and_test_data_sets) in every report, keep it locked and run it rarely. Every look at a held-out set [leaks](https://en.wikipedia.org/wiki/Leakage_%28machine_learning%29) a little of it into your decisions. Labelling which numbers come from which set sounds like a small thing. It is what stops readers treating a development number as a prediction.

## Change one thing at a time

Agent systems make it easy to change several things between two evaluation runs: prompts, models, filters, the sources available. When the numbers move, you cannot say which change moved them.

This is worse than in ordinary software, because so much of the behaviour lives in prompts and model versions that do not look like code. What helps is boring: version every prompt, model and configuration alongside the code, snapshot the evaluation data, and run the same fixed evaluation on every change. If a run cannot tell you what changed since the last one, it is a demo, not an experiment. When you need to know what each part contributes, remove or swap one part at a time, the way an [ablation study](https://en.wikipedia.org/wiki/Ablation_%28artificial_intelligence%29) does.

## Count what flows between the stages

Some of the most damaging failures in any pipeline sit between the stages rather than inside them: a step that times out, a filter that drops more than it should, a hand-off that loses part of its input. None of these shows up in the score of a later stage, because each stage is scored only on the inputs that reach it.

They do show up when you follow each example through the pipeline and [count what enters and leaves](https://en.wikipedia.org/wiki/Funnel_analysis) every stage. A drop between two stages should be a number on a dashboard, not a surprise.

## What I would keep

- One end-to-end number, defined by the person who relies on the result, paired with a measure of false alarms.
- A diagnostic question for every stage, used to explain the topline rather than replace it.
- A held-out set, set aside early and labelled as such in every report.
- One change at a time, with prompts, models and data versioned together.
- Counts between stages, so silent losses become visible.

None of this is new. Forecast verification has worked this way for decades: verify against independent observations, and separate whether something works from why it works. I bring the same habit to agents, and I think they need it more than most systems, because they are so good at producing an answer that sounds right. The way from a promising demo to a system people rely on every day is to judge it by evidence, not by how convincing it looks.
