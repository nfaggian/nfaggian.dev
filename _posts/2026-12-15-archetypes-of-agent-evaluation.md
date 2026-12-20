---
title: "The archetypes of agent evaluation"
date: 2026-12-15 08:30:00 +1100
description: "Most ways of evaluating an agent are variations on eight patterns. What each one measures, where it fits, how it misleads, and how they fit together."
tags: [evaluation, agents]
series: evaluation
part: 3
glossary: [benchmark-contamination, pass-at-k, user-simulation, llm-as-a-judge, inter-rater-reliability, cohens-kappa, pairwise-comparison, trajectory-evaluation, goodharts-law, red-teaming, prompt-injection, ab-testing, held-out-set]
reading: [contamination-survey, swe-bench, tau-bench, chen-2021-codex, zheng-2023-judge, chatbot-arena]
---

Ask ten teams how they evaluate their agents and you will hear ten different answers. Listen for long enough and the same few patterns come back. I think of them as archetypes: each answers a different question, and each misleads in its own way.

Three questions separate them. What is being scored: the final outcome, or the path the agent took to get there? Who does the scoring: code, a model or a person? And when: before release, or once real people rely on it? Every archetype below is a different set of answers to those three questions.

## 1. The exam

A fixed set of tasks with known answers, scored by code. Exact match, unit tests and checklists all belong here. [SWE-bench](https://arxiv.org/abs/2310.06770) is the best-known agent example: it gives a model a real software issue and checks the result by running the tests from the project's real fix, which the model never sees.

Exams are cheap, repeatable and hard to argue with, which makes them the backbone of regression testing. Their weakness is that they only work where a right answer can be written down in advance, and they age badly. Once the tasks or their answers leak into training data, a high score measures memory rather than ability. This is [benchmark contamination](https://arxiv.org/abs/2406.04244), and it is the [held-out set](https://en.wikipedia.org/wiki/Training,_validation,_and_test_data_sets) problem again at the scale of the whole field.

## 2. The sandbox

The agent works in a simulated environment, and you check the state of the world when it finishes. [τ-bench](https://arxiv.org/abs/2406.12045) does this for customer service agents: a model plays the customer, the agent uses tools against a database, and success means the database ends up in the expected state.

Sandboxes suit agents that change things, because they grade the outcome and leave the agent free to reach it any way it likes. They also make it practical to run every task many times, which matters more than it first appears. [pass@k](https://arxiv.org/abs/2107.03374) asks whether at least one of k attempts succeeds, which is the right question for a tool that offers several drafts. τ-bench introduced pass^k, which asks whether all k attempts succeed. That is the right question for an agent people rely on, and it never rises as k grows. For many agents it falls fast. The catch is fidelity. A simulated user is often more patient and more predictable than a real one, and a sandbox only tests what its builders thought to put in it.

## 3. The rubric judge

A language model grades the output against a written rubric. [LLM-as-a-judge](https://arxiv.org/abs/2306.05685) is the main automated way to grade open-ended work like summaries, research reports and advice, which is why nearly every team ends up using it.

It is also the easiest to trust too much. Judges have measurable biases: when comparing answers they can favour whichever comes first, they tend to prefer longer answers, and there is some evidence they rate their own model's output more kindly. A judge is an instrument, and instruments need calibrating. Have people grade a sample, measure how often the judge agrees with them using a chance-corrected statistic such as [Cohen's kappa](https://en.wikipedia.org/wiki/Cohen%27s_kappa), and recalibrate whenever the rubric, the judge model or the task changes.

## 4. The expert panel

People with the right knowledge grade the work. For judgement-heavy tasks this is the reference that every other archetype is ultimately checked against, and it is usually how the answers for an exam get written in the first place.

Expert time is slow and expensive, and experts disagree more than most teams expect. Measure that disagreement before you rely on the labels, because [inter-rater reliability](https://en.wikipedia.org/wiki/Inter-rater_reliability) limits what any automated score can show: once a judge agrees with the experts about as often as they agree with each other, you can no longer tell whether further gains are real. Where they disagree, the rubric is usually unclear, and fixing it is often the most valuable outcome of the exercise.

## 5. The arena

Show a judge two outputs for the same task and ask which is better, then turn many such comparisons into a ranking. [Chatbot Arena](https://arxiv.org/abs/2403.04132) does this with crowds of people and a Bradley–Terry rating model, a close relative of the [Elo system](https://en.wikipedia.org/wiki/Elo_rating_system) used in chess.

[Pairwise comparison](https://en.wikipedia.org/wiki/Pairwise_comparison_(psychology)) is easier and more consistent than absolute grading, because people are better at saying which of two answers is better than at saying how good one answer is. That makes it good for choosing between versions. It cannot tell you whether either version is good enough, and it rewards whatever the judges notice first, which is often style rather than substance.

## 6. The trajectory audit

Score the path rather than the destination: which tools the agent called, in what order, with what arguments, at what cost, and whether any step broke a rule. Trajectory evaluation is how you debug an agent, and it is the most direct way to catch an agent that reached the right answer by an unsafe or wasteful route.

The danger is grading against one reference path. Agents often find valid routes their builders never considered, and penalising them for it teaches the system to imitate rather than to solve, which is [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law) at the level of individual steps. Audit trajectories for rules that must never be broken, and for cost, but grade success on the outcome.

## 7. The red team

Try to make the agent fail on purpose. A [red team](https://en.wikipedia.org/wiki/Red_team) looks for the inputs that produce harmful, embarrassing or insecure behaviour, including [prompt injection](https://en.wikipedia.org/wiki/Prompt_injection), where instructions hidden in a web page or a document the agent reads take over its behaviour.

Red teaming answers a different question from the other archetypes. They estimate how often the agent succeeds on typical work. A red team looks for the worst case, so its findings are not a rate and should not be averaged into one. Each serious finding becomes a new test case, which is how a red team feeds the exam.

## 8. The field trial

Measure the agent where it actually works: [A/B tests](https://en.wikipedia.org/wiki/A/B_testing) between versions, how often people accept, edit or override its output, how often they escalate, and what it costs. This is the only archetype that measures the outcome directly, with real users and real inputs.

Its weaknesses are time and missing answers. The truth often arrives weeks later or never, a person who quietly fixes the agent's mistake leaves no trace, and you can only trial a version you are already willing to put in front of people.

## How they fit together

No archetype is enough on its own, and the mature setups I have seen use most of them, each for its own job:

- **The exam and the sandbox** run on every change, as regression tests.
- **The rubric judge** covers open-ended work, calibrated against **the expert panel**.
- **The arena** helps choose between candidate versions.
- **The trajectory audit** explains failures and enforces the rules that must never be broken.
- **The red team** runs before each release, and its findings become new exam questions.
- **The field trial** has the final word, once a version is good enough to put in front of people.

Weather forecasting settled into the same shape long ago. Forecasters verify against observations with a range of scores, compare new models against old ones on the same cases, have forecasters assess difficult cases by eye, and watch how forecasts perform once people act on them. No single score is trusted on its own. I have written about [choosing one number to trust](/blog/evaluating-an-agent-pipeline/) and about [scoring agent labels like forecasts](/blog/score-agent-labels-like-forecasts/). This post is the wider map those two sit on: before choosing a metric, choose the archetype, because it decides which questions any metric can answer.
