---
title: "One number to trust, six to debug: evaluating an agent pipeline"
description: "Lessons from evaluating a multi-agent research system: pick one end-to-end number, explain it stage by stage, keep a held-out set honest, and look for losses between the stages."
tags: [evaluation, agents]
glossary: [forecast-verification, overfitting, human-in-the-loop, rag, entity-resolution, capture-rate, goodharts-law, held-out-set, data-leakage, ablation-study, precision, hit-rate, funnel-analysis]
---

Most agent demos come with one impressive number. The first question I ask is not how high it is, but what it was measured on.

I spent years [verifying weather and bushfire forecasts](https://en.wikipedia.org/wiki/Forecast_verification) before I worked on AI systems, and that work leaves a habit: a forecast scored against the data used to build it tells you [how well it fits](https://en.wikipedia.org/wiki/Overfitting), not how well it predicts. Agent systems are no different. They are just harder to score, because a single answer is the product of many steps, each of which can quietly go wrong.

This year I worked on a multi-agent system that searches the open web for evidence about a given subject, judges what it finds, and hands a case to a [human reviewer](https://en.wikipedia.org/wiki/Human-in-the-loop). The domain matters less than the evaluation problem, which turns up in any system like it: the cost of a miss is high, the evidence is messy, and a person makes the final call. Here is what I would keep, and what I would do differently.

## The pipeline, in six stages

The details of any one build matter less than the shape, which is common to most [retrieval-heavy](https://en.wikipedia.org/wiki/Retrieval-augmented_generation) agent systems:

1. **Discovery:** find candidate sources about the subject, as broadly as you can.
2. **Ingestion:** fetch those sources and strip them down to the text that matters.
3. **Classification:** decide whether each source is relevant, and which category it falls into, against a fixed taxonomy.
4. **Extraction:** pull out the specific facts: what happened, when, and the role the subject played.
5. **[Entity resolution](https://en.wikipedia.org/wiki/Record_linkage):** decide whether the entity in the source is actually the subject you are looking for.
6. **Advice:** assemble the case for a human reviewer, with every claim tied back to its source.

Each stage can be evaluated on its own. The trap is to start there.

## One number, defined end to end

We judged the system first by a single topline measure: for each subject with known events of interest, what share of those events did the system find and back with evidence? An event counted as found when the system surfaced supporting evidence, whether or not its own verdict was positive. So the topline measures whether the evidence was captured, not whether the system decided correctly, and I come back to that gap below. It is a capture rate, the same idea as [recall](https://en.wikipedia.org/wiki/Precision_and_recall), defined from the point of view of the person who relies on the result. It says nothing about which stage did the work. That is deliberate.

A topline number earns its place by being harder to game than any stage score, as long as you pair it with a measure of false alarms or reviewer workload. Capture on its own rewards a system that flags everything, which is [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart's_law) in miniature. It is easy to make discovery look better by returning more links, or classification look better by labelling fewer sources as relevant. Neither helps if the reviewer ends up with the same missed event. One end-to-end number keeps everyone, including the people building each stage, pointed at the outcome.

It also forces you to write down what "known" means. Before you can measure capture you need a set of subjects whose events have been established independently, by people, and you need to agree on how an event counts as found. Most of the real work of evaluation is in that set, not in the scoring code.

## Six diagnostics to explain it

The topline tells you whether the system works. It cannot tell you why, or what to fix. For that, each stage gets its own question:

| Stage | The question it answers |
|---|---|
| Discovery | Did we find the sources that matter, not just many sources? |
| Ingestion | Of the sources we found, how many did we actually read? |
| Classification | Did we label the category correctly, at the right depth? |
| Extraction | Are the extracted facts specific and correct? |
| Entity resolution | Is it really the same entity? |
| Advice | Could a reviewer act on it, and audit every claim? |

When the topline moves, these tell you where it moved. When it does not move but a stage improves, they tell you that the gain was lost further down the pipeline, or that the stage was never the bottleneck. Both are worth knowing.

## Label your cohorts honestly

The system was built against one set of subjects. Over weeks of development, every prompt change, threshold and filter was checked against that set. However careful you are, that means the system is tuned to it. A strong result on that set is a statement about fit.

The honest test came from a second set of subjects that the system had never seen. In our write-ups we started labelling the two explicitly: a **development cohort** and a **[held-out cohort](https://en.wikipedia.org/wiki/Training,_validation,_and_test_data_sets)**. It sounds like a small edit. It was the most valuable change to how we reported results, because it stopped readers from treating the development number as a forecast of production.

If I did it again, I would set the held-out cohort aside on day one, keep it locked, and run it rarely. Every look at a held-out set [leaks](https://en.wikipedia.org/wiki/Leakage_%28machine_learning%29) a little of it into your decisions.

## Change one thing at a time

Between two of our evaluation runs, too much had changed at once: prompts, models, filters, the sources available. When the numbers moved, we could not say with confidence which change moved them.

Agent systems make this worse than ordinary software, because so much of the behaviour lives in prompts and model versions that do not look like code. What helps is boring: version every prompt, model and configuration alongside the code, snapshot the evaluation data, and run the same fixed evaluation on every change. If a run cannot tell you what changed since the last one, it is a demo, not an experiment. When you do need to know what each part contributes, remove or swap one part at a time, the way an [ablation study](https://en.wikipedia.org/wiki/Ablation_%28artificial_intelligence%29) does.

## Finding is not deciding

The system was very good at surfacing the right sources. That was the most important thing, and the hardest. But it did not always turn those sources into a positive finding. Sometimes the evidence was in front of the reviewer, and the system's own verdict said there was nothing to see.

With a person in the loop this is survivable, because a good reviewer reads the sources. It still matters. It means that measuring retrieval alone would have overstated the system, and that the reviewer was doing work the system claimed to have done. I would now measure both, separately: did the system find the evidence, and did it reach the right decision about it?

## Look for losses between the stages

The most useful diagnostics were not inside any stage. They were the counts between them.

Two patterns stood out. First, filters in the later stages were sometimes too aggressive, removing relevant material in the name of precision. Second, and less obviously, some sources were found in discovery but their content was never retrieved during ingestion. The link was there; the text was not. Every later stage then had nothing to work with, entity resolution included, so a real event could fall through without any stage reporting an error. Our working theory is that this explains many of the missed findings.

Neither problem shows up in the score of any later stage, because each stage is scored only on the inputs that reach it. The ingestion question in the table above is meant to catch the second problem, but we were not counting it for every subject. Both show up when you follow each subject through the pipeline and [count what enters and leaves](https://en.wikipedia.org/wiki/Funnel_analysis) every stage. A source that is found but empty should be a number on a dashboard, not something an analyst discovers by opening links by hand.

## What I would keep

- One end-to-end number, defined by the person who relies on the result.
- A diagnostic question for every stage, used to explain the topline rather than replace it.
- A held-out cohort, set aside early, labelled as such in every report.
- One change at a time, with prompts, models and data versioned together.
- Separate measures for finding the evidence and deciding on it.
- Counts between stages, so silent losses become visible.

None of this is new. Forecast verification has worked this way for decades: score against observations the forecast never saw, keep the test set honest, and separate whether something works from why it works. I bring the same habit to agents, and I think they need it more than most systems, because they are so good at producing an answer that sounds right. The way from a promising demo to a system people rely on every day is to judge it by evidence, not by how convincing it looks.
