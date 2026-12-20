---
title: "Climb by consensus: hill climbing on evals without fooling yourself"
description: "Most agents improve by hill climbing on an eval set. Weather forecasters learned long ago how to tell a real improvement from noise. Their answer is a consensus, not a single run."
tags: [evaluation, agents, verification]
series: evaluation
part: 4
glossary: [hill-climbing, overfitting, goodharts-law, held-out-set, adaptive-overfitting, winners-curse, ensemble-forecasting, ensemble-spread, paired-difference-test, multiple-comparisons, verification-scorecard, llm-as-a-judge, llm-jury, forecast-verification]
reading: [bjarnason-2026, cawley-talbot-2010, dwork-2015, blum-hardt-2015, roelofs-2019, karwowski-2023, leutbecher-palmer-2007, hagedorn-2005, buizza-2018, geer-2015, miller-2024-error-bars, verga-2024-juries]
---

Most agents get better by [hill climbing](https://en.wikipedia.org/wiki/Hill_climbing) on an eval set. Change a prompt, a tool or a model, run the eval, and keep the change if the score goes up. It is simple, it works, and it is how most of the progress on any agent I have seen was made.

It also goes wrong in ways that are easy to miss, because every single step looks like progress. This post is about doing it well, how it fails, and an idea I borrow from weather forecasting: only climb when a consensus agrees the step is up.

It is also the fourth post in a short series on evaluating agents. The first, [one number to trust](/blog/evaluating-an-agent-pipeline/), is about what to measure: an end-to-end number and a question for each stage. The second, [scoring agent labels like forecasts](/blog/score-agent-labels-like-forecasts/), is about how to score. The third, [the archetypes of agent evaluation](/blog/archetypes-of-agent-evaluation/), is about which kind of evaluation fits the job. This one is about how to use all of that to improve an agent without chasing noise.

## Doing it well

The basics are not glamorous, and they carry most of the value:

- **An eval set you trust.** Examples whose answers people have checked, that look like the real work, and that you agreed on before you started changing things.
- **One change at a time.** If a run changes the prompt, the model and a filter together, the score cannot tell you which one helped. I wrote more about this in [one number to trust](/blog/evaluating-an-agent-pipeline/).
- **A log of every run.** The prompt, model, configuration, data version and score, so any number can be traced back to what produced it.
- **A held-out set you rarely look at.** A second set of examples, kept apart from the climb and checked only at milestones.
- **Reading real failures.** The score tells you whether you moved. Only the failures themselves tell you which way to go next.

## How it goes wrong

### Climbing the noise

An agent is not deterministic. Run the same agent on the same eval twice and the score moves. A study of 60,000 agent trajectories on a well-known coding benchmark, SWE-Bench-Verified, found that a single run's score could land anywhere in a range of 2 to 6 percentage points, depending only on which run you happened to take, and the standard deviation still exceeded 1.5 points with the model's temperature set to zero ([Bjarnason et al., 2026](https://arxiv.org/abs/2602.07150)). Many of the improvements that teams report, and many that they keep, are smaller than that.

Hill climbing on a noisy score has a particular flaw: you keep the steps that look like gains, and some of them are lucky draws. Each one is small, but they accumulate, and the eval score drifts up faster than the agent improves. Statisticians call this selection bias, and its popular name, borrowed from auction theory, is the [winner's curse](https://en.wikipedia.org/wiki/Winner%27s_curse). [Cawley and Talbot (2010)](https://www.jmlr.org/papers/v11/cawley10a.html) showed that the variance of a selection criterion alone can cause overfitting comparable in size to real differences between methods.

### Climbing the eval set

Every change you keep because it helped on the eval set is a small fit to that set. Over hundreds of steps the agent learns the eval rather than the work, which is [overfitting](https://en.wikipedia.org/wiki/Overfitting) by many small decisions rather than one big one. [Dwork et al. (2015)](https://arxiv.org/abs/1506.02629) and [Blum and Hardt (2015)](https://arxiv.org/abs/1502.04585) showed how reusing the same test data to make decisions can make it overstate performance, which is called adaptive overfitting.

To be fair to the evidence, on large public test sets this effect has turned out smaller than the theory warns: a study of over a hundred Kaggle competitions found little sign of it ([Roelofs et al., 2019](https://papers.nips.cc/paper/9117-a-meta-analysis-of-overfitting-in-machine-learning)). Agent eval sets are usually far smaller, often a few dozen to a few hundred tasks, and I know of no study that says they are safe. A held-out set is cheap insurance.

### Climbing the wrong hill

The score is a stand-in for what you want. Push on it long enough and the two come apart, which is [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law): there is formal work showing that in reinforcement learning, optimising an imperfect proxy past a certain point can make true performance worse ([Karwowski et al., 2023](https://arxiv.org/abs/2310.09144)). An eval set also goes stale as the work and the users change. A climb can be perfectly honest and still head somewhere nobody needs.

## What forecasters do instead

A weather model is never judged on one forecast. Forecasters run an [ensemble](https://en.wikipedia.org/wiki/Ensemble_forecasting): the same model many times from slightly different starting conditions, often with small changes to the model's physics, and sometimes several different models. Averaged over many cases, the ensemble mean has lower error than any single member in the medium range, because errors that are not shared partly cancel. The [spread](https://en.wikipedia.org/wiki/Ensemble_forecasting) between members is information in its own right: when the members disagree, the forecast is uncertain ([Leutbecher and Palmer, 2007](https://www.ecmwf.int/node/10729)). In seasonal forecasting, multi-model ensembles help not only by cancelling errors but by being more consistent and reliable than any single model ([Hagedorn et al., 2005](https://tellusjournal.org/articles/10.3402/tellusa.v57i3.14657)).

The same discipline applies when a weather centre changes its model. Before an upgrade goes live, it is tested on many past cases and compared with the current model on a [scorecard](https://www.ecmwf.int/sites/default/files/elibrary/2018/18658-development-and-evaluation-process-followed-ecmwf-upgrade-integrated-forecasting-system-ifs.pdf): many variables, regions, seasons and lead times, each with a test of whether the difference is significant ([Buizza et al., 2018](https://www.ecmwf.int/sites/default/files/elibrary/2018/18658-development-and-evaluation-process-followed-ecmwf-upgrade-integrated-forecasting-system-ifs.pdf)). Forecasters also learned to be humble about small gains. With 60 forecasts, a five-day score has to change by more than 1% before a standard test calls it significant, while many useful changes are smaller than half that, and testing many scores at once raises the chance of a false win ([Geer, 2015](https://www.ecmwf.int/node/15287)).

## Consensus hill climbing

Put those together and you get a simple rule for climbing: **keep a change only when a consensus agrees it is better.**

- **Repeat the runs.** Run the current agent and the candidate several times on the same tasks and compare averages, not single runs. Compare them task by task, as a [paired comparison](https://en.wikipedia.org/wiki/Paired_difference_test), which removes the variation between tasks and leaves the difference you care about. Put error bars on the result, as [Miller (2024)](https://arxiv.org/abs/2411.00640) argues every eval should.
- **Use more than one judge.** Where a model grades the output, a panel of smaller judges from different model families agrees with people better than a single large judge, and costs less ([Verga et al., 2024](https://arxiv.org/abs/2404.18796)). Choose judges that fail differently, because judges that share a blind spot will agree and still be wrong.
- **Judge on a scorecard, not one number.** Keep the topline you trust, and check the slices and secondary measures beside it. Accept a change that improves the topline without a loss elsewhere that you would mind. Small slices have little power, so read their failures instead of trusting a result that is not significant. Because more measures mean more chances of a false alarm, [correct for multiple comparisons](https://en.wikipedia.org/wiki/Multiple_comparisons_problem) rather than celebrate every green cell.
- **Treat spread as a signal.** If repeated runs or judges disagree about whether a change helped, you do not know yet. Hold the change, add runs or tasks, and decide when the evidence is clear. Not climbing is a valid move.
- **Check the held-out set at milestones.** If the climb is real, the held-out score should follow it. If it doesn't, you have been climbing the eval.

## A worked example

The numbers here are made up, but the pattern is one I see often. Say your eval has 100 tasks and the current agent scores 62. You change the prompt, run the eval once, and get 65. Three points looks like a clear win.

Now run each version five times. Suppose the current agent's runs land between 59 and 65, with an average of 62, and the candidate's land between 61 and 67, with an average of 64. The averages are two points apart, but the ranges overlap over most of their width. On the scores alone, the most you can say is that the candidate might be a little better. About a third of the three points from the single run was luck, and from one run you could not have known which third.

Look task by task and the picture sharpens. Most tasks are passed by both versions on every run, or failed by both, and they say nothing about the change. Suppose the candidate passes 6 tasks on every run that the current agent fails on every run, and fails 4 that the current agent always passes, while a dozen more flip back and forth from run to run in both versions. Now you know far more than a score can tell you: the change is a real net gain of two tasks on this eval set, smaller than the single run suggested, and it costs you something. Six wins against four losses is still too few to promise a gain on new tasks; that takes more tasks, not more runs. The 10 tasks that moved consistently are the ones to read. The 6 tell you what the change did, and the 4 tell you what it broke.

A consensus did more than stop a false step. It turned the step into understanding.

## What it costs, and what it doesn't fix

Consensus is not free. Five runs cost five times one run, so spend them where a decision is close, and use a quick single run to discard obvious losers. A power calculation, a standard statistical tool for deciding how many runs or tasks a test needs, tells you how many runs and tasks a given size of improvement needs. Past a few runs, extra tasks buy more than extra runs.

It also has limits, and the weather analogy is looser than it sounds. Weather ensembles explore the uncertainty of a chaotic system; repeated eval runs are simply repeated measurements. Averaging removes noise, not bias: a flawed metric or a set of judges with the same blind spot will survive any number of reruns. And "spread means wait" is a borrowed instinct, not a tested rule. Weather centres sometimes accept a change that is neutral or mixed on the scorecard because it sets up later gains ([Buizza et al., 2018](https://www.ecmwf.int/sites/default/files/elibrary/2018/18658-development-and-evaluation-process-followed-ecmwf-upgrade-integrated-forecasting-system-ifs.pdf)), and consensus should not mean waiting for every number to agree.

The habit is the part worth borrowing. Forecasters stopped trusting single runs because chaos theory and hard experience both taught them to, and they built scorecards because one score could not capture what mattered. Agent teams are learning the same lessons, quickly and in public. The [archetypes of agent evaluation](/blog/archetypes-of-agent-evaluation/) are the tools; consensus is a way to use them without fooling yourself.
