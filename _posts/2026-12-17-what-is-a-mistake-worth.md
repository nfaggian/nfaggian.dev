---
title: "What is a mistake worth? Weighing agent errors by what they cost"
description: "Accuracy counts every error the same. Forecasters learned to ask what each error costs the person using the forecast. The same forecast, or the same agent, can be worth a lot to one user and leave another worse off."
tags: [evaluation, agents, verification]
series: evaluation
part: 5
glossary: [cost-loss-model, relative-value, base-rate, hit-rate, peirce-skill-score, probability-calibration, accuracy, contingency-table, forecast-verification, hill-climbing]
reading: [jwgfvr-faq, richardson-2000]
math: true
---

Most agent evals count mistakes. A wrong label is a wrong label, and the score is the share the agent got right. But the people who use an agent never experience its mistakes that way. An agent that misses an urgent email and one that marks a routine email as urgent have both made an error, and nobody who receives them would call the two equal.

Weather forecasters faced this decades ago. A forecast of rain means one thing to someone deciding whether to take an umbrella and another to someone running an outdoor event. Their answer was the cost-loss model: work out what the forecast is worth to each user, given what acting and not acting cost that user. I spent years verifying forecasts this way, and it changed how I think about scoring anything that makes decisions for people.

This is the fifth post in a short series on evaluating agents. [One number to trust](/blog/evaluating-an-agent-pipeline/) is about what to measure, [scoring agent labels like forecasts](/blog/score-agent-labels-like-forecasts/) is about how to score, [the archetypes of agent evaluation](/blog/archetypes-of-agent-evaluation/) is about which kind of evaluation fits the job, and [climb by consensus](/blog/climb-by-consensus/) is about improving an agent without chasing noise. This one is about what an error is worth.

## The cost-loss model

The [cost-loss model](https://jwgfvr.github.io/forecastverification/#relative_value) is about as simple as a decision model gets. A user can take protective action at a cost *C*. If they don't act and the event happens, they suffer a loss *L*. If they act, the loss is avoided, at least in this simplified model. Nothing else matters.

If the user believes the event has probability *p*, acting costs *C* and not acting costs *pL* on average. So they should act whenever

$$
p > \frac{C}{L}
$$

Everything about the user that matters for the decision is in that one ratio. A user with a ratio of 0.05 should act on anything above a 1 in 20 chance. A user with a ratio of 0.4 should wait until the chance is above 4 in 10. The same forecast can tell one user to act and the other to wait, and both are right.

## Two people, one rain forecast

Here are two people who use the same forecast of heavy rain. The numbers are illustrative, chosen to show the arithmetic. Say heavy rain falls on 1 day in 10, so the [base rate](https://en.wikipedia.org/wiki/Base_rate) is 0.1.

**An events company.** It runs outdoor functions most days. Hiring a marquee costs money, but a function ruined by rain costs far more: refunds, a lost client and a bad review. Say the marquee costs 5% of what a rained-out function does, a ratio of 0.05.

**A cyclist.** They ride to work. On a wet day they can take the train instead, which costs a fare and an extra half hour. Getting soaked is unpleasant, but not much worse than that. Say they rate the train at 40% as bad as a soaking, a ratio of 0.4.

## Relative value

To compare forecasts for a given user, forecasters measure expected expense, in units of the loss *L*, against two reference points ([Richardson, 2000](https://doi.org/10.1002/qj.49712656313)). The first is the best the user can do with no forecast at all: always act or never act, whichever is cheaper. With a ratio *α* = *C*/*L* and base rate *ō*, that costs min(*α*, *ō*). The events company should always hire the marquee, and the cyclist should always ride. The second reference is a perfect forecast, which acts only when it rains and costs *αō*.

A forecast that warns of rain with [hit rate](https://en.wikipedia.org/wiki/Sensitivity_and_specificity) *H* and false alarm rate *F*, the share of dry days with a warning, costs

$$
E = F\alpha(1-\bar{o}) + H\alpha\bar{o} + (1-H)\bar{o}
$$

The three terms are the false alarms, the hits and the misses. Relative value puts the forecast on a scale from no information to perfect information:

$$
V = \frac{\min(\alpha,\bar{o}) - E}{\min(\alpha,\bar{o}) - \alpha\bar{o}}
$$

A value of 1 means the forecast is as good as a perfect one for this user. Zero means the user would do as well by always acting or never acting. Below zero, the user would be better off ignoring the forecast.

## The same forecast, two different answers

Take two rain warnings. The first is cautious: it warns on 90% of rainy days, but also on 20% of dry ones. The second is sparing: it warns on only 60% of rainy days, but on just 5% of dry ones.

| Relative value | Events company (ratio 0.05) | Cyclist (ratio 0.4) |
|---|---|---|
| Warns on 90% of rainy days, 20% of dry days | 0.59 | −0.3 |
| Warns on 60% of rainy days, 5% of dry days | 0.11 | 0.3 |

The cautious warning is worth about 60% of a perfect forecast to the events company. Over 100 days it warns 27 times and misses only 1 rainy day, so the company hires a marquee about a quarter of the time instead of every day. The cyclist using the same warning takes the train 27 times to stay dry on 9 days and still gets soaked once, and that costs more than getting soaked on all 10. They would do better ignoring it and always riding.

The sparing warning is the mirror image. It is worth 30% of a perfect forecast to the cyclist, and very little to the events company, which can't afford the 4 rainy days in 10 it misses.

Neither warning is the better one. Each is better for one user. An accuracy figure cannot show this, because accuracy has no idea what an error costs.

## Peak value and a familiar score

If you plot relative value against the cost-loss ratio, the curve peaks where the ratio equals the base rate. At that point the value is exactly *H* − *F*, the hit rate minus the false alarm rate. Forecasters call it the [Peirce skill score](https://en.wikipedia.org/wiki/Youden%27s_J_statistic), and statisticians know it as Youden's J. For the two warnings above, the peaks are 0.7 and 0.55.

So the Peirce skill score is not an arbitrary choice: it is the most value a given yes or no forecast can give any user. Users whose ratio is far from the base rate get less, and sometimes nothing at all. That is why one score can't tell you whether a forecast, or an agent, is worth using for a particular person.

## Probabilities serve every user at once

A yes or no warning has one threshold baked in, so it can only suit some users. A [chance of rain](https://en.wikipedia.org/wiki/Probability_of_precipitation) lets each user choose their own threshold, *p* > *C*/*L*. The events company hires a marquee whenever the chance is above 5%, and the cyclist takes the train only when it is above 40%. Plotted together, the best threshold for each ratio traces an envelope over all the yes or no warnings, and that envelope is the value of the probabilistic forecast. Richardson used this to show why ensemble forecasts are worth more than a single forecast, and the argument carries straight across to agents.

There is a catch. The rule *p* > *C*/*L* only works if the probabilities are [calibrated](https://en.wikipedia.org/wiki/Probabilistic_classification#Probability_calibration): on all the days the forecast gives a 30% chance of rain, it should rain on about 30% of them. Forecasters check this with a reliability diagram. Language models are often not calibrated out of the box, so a probability from an agent needs the same check before anyone sets a threshold with it.

## From rain to agents

An agent that flags things is a forecast, and the people who act on its flags are its users. Picture an agent that marks incoming emails as urgent. For someone on call, a missed urgent email is far worse than a false alarm, so their ratio is low, like the events company's. For someone who protects long stretches of focus time, every false alarm is an interruption that costs a good share of what a late reply would, so their ratio is high, like the cyclist's. One version of the agent can suit the first person and leave the second worse off than having no flag at all.

## What I would do with an agent eval

- **Ask who acts on the output, and what each mistake costs them.** A range is enough: "a miss is 10 to 50 times worse than a false alarm" already narrows the ratio.
- **Report value at those ratios, not accuracy.** Show the relative value or the expected cost for each user, and the whole value curve when there are many users.
- **Weight your graders by cost.** If an LLM judge or a rubric scores errors, a miss and a false alarm should lose points in proportion to what they cost, not equally.
- **Ask the agent for a probability, and check its calibration.** Then each user can set their own threshold, and you evaluate one agent instead of one per user.
- **Climb the right hill.** When you [hill climb](https://en.wikipedia.org/wiki/Hill_climbing) on an eval, climb the value at the user's ratio. A change that raises accuracy can lower value, and the reverse.

## What it doesn't capture

The cost-loss model is a simplification. Real losses vary: a shower is not a storm, and an urgent email that waits an hour is not one that waits a day. Costs are hard to state, and different people sharing one agent will have different ratios. And protective action is rarely all or nothing.

None of this makes accuracy the better choice. A rough ratio is far closer to the truth than the hidden assumption in accuracy, that every error costs the same. Forecasters have lived with that simplification for decades, and it has served them well. Writing down what a mistake is worth, even roughly, changes which agent you ship and who you ship it to.
