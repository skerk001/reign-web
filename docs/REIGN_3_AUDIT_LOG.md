# REIGN 3 audit log

Each round is written in two parts: the pre-registration (hypothesis, change, metric, rejection rule), recorded before the experiment is run, and the result. Rejections are logged in the same detail as acceptances. No top list or movers list was viewed during the rounds.

## Protocol

**Lockbox.** Every season whose start year ends in 3 or 7 (1953-54, 1957-58, … 2023-24). Excluded from all fitting and all evaluation below. Opened once, at the end.

**Scorecard** (`scripts/reign3_audit.py`), non-lockbox seasons only, 400 season-clustered bootstrap resamples, paired between the old and new model:

| | Metric | How it is computed |
|---|---|---|
| a | Player-attributable prediction | Players who changed teams: this season's REIGN against next season's net on-off (1,000+ minutes), rank correlation |
| b | Out-of-sample on-off | Weights fitted on even seasons; box estimate against measured on-off (1,500+ minutes) in odd seasons, rank correlation |
| c | Team additivity | Five times the minutes-weighted mean of a team's box estimates against team net rating, odd seasons, even-season weights, correlation |

Interpretations made before any experiment:
- **b and c use the box estimate only.** The on-off adjustment contains metric b's target, and the team-defense share contains part of metric c's target, so including either would be circular. Changes that act only after the box estimate (offense/defense spread, team-defense share, on-off weight) can therefore be judged by metric a alone.
- **"Improves beyond its bootstrap interval"** means the 95% interval of the paired difference (new minus old) lies wholly above zero; "falls" means wholly below.
- **Guardrail d next to a lockbox season.** 1962-63, 1972-73 and 2012-13 are each followed by a lockbox season, so during the rounds those three boundaries are measured across a two-season gap (1962-63 to 1964-65, and so on) and compared with other two-season gaps within five years. All four are measured across one season on the full data at the end.
- **Guardrails are "must not get worse".** The starting engine already sits at +0.58 over the normal range on the 1962 boundary and has a 99th-percentile range of 2.37 across decades on non-lockbox seasons. A change breaks d if any boundary's margin rises by more than 0.15 above its starting value while positive, breaks e if the range rises by more than 0.15, and breaks f if any single 25% move keeps fewer than 40 of the top 50.

**Baseline** (engine as committed at the start of the audit, weights refitted without lockbox seasons):

| Metric | Value | 95% interval | n |
|---|---|---|---|
| a | 0.185 | 0.123 to 0.232 | 1,097 player pairs |
| b | 0.446 | 0.403 to 0.481 | 1,404 seasons |
| c | 0.758 | 0.733 to 0.788 | 253 team-seasons |

Guardrails at baseline: d margins +0.58 (1962), −1.61 (1972), −0.19 (1995), −0.71 (2012); e range 2.37; f worst case 45 of 50 (assist weight ×0.75).

## Round 1: assist reliability (owner-fixed) and the size of every reliability factor

**Pre-registration**

- *Assumption audited.* The sizes of the scorekeeper-reliability factors are declared numbers with no evidence behind them, and assists have no factor at all. This ranks first because the owner requires the assist factor and because none of the primary metrics can see a pre-1997 factor.
- *Owner-fixed part, implemented regardless.* Assists get a reliability factor that reaches full trust by 1996-97 with no step. Starting declared value: 0.85 through 1984-85, rising linearly to 1.0 at 1996-97.
- *Evidence to be used for sizing.* Carry-over across a team change. For players who changed teams between two consecutive qualified, non-lockbox seasons, take the correlation of the stat's unshrunk per-36 z-score between the two seasons. A stat inflated by home scorekeepers should carry over worse. Reference era: 2001-02 on (audited). Earlier eras: assists and rebounds 1950-72, 1973-84, 1985-95; steals and blocks 1973-84, 1985-95, 1996-2000.
- *Rule.* For each stat and era, estimated reliability = era carry-over ÷ reference carry-over, capped at 1. If the 95% bootstrap interval (resampling player pairs) of the difference between the era and the reference includes zero, there is no evidence: the declared value stays and is labelled declared. If the interval excludes zero, the factor is set to the estimated ratio at that era's midpoint, joined linearly, reaching 1.0 at the stat's full-trust season (assists 1996, steals and blocks 2001, rebounds 1985).
- *Would reject the sizing if* an evidence-based factor breaks guardrail d, e or f; in that case the declared values stay. The existence of the assist factor is not subject to rejection.
- *Published home-versus-road studies* are not reachable from this environment and are not relied on.

**Result**

Carry-over across a team change (correlation of the unshrunk per-36 z-score in consecutive seasons; reference 2001-02 on):

| Stat | Reference | 1950-72 | 1973-84 | 1985-95 | 1996-2000 |
|---|---|---|---|---|---|
| Assists | 0.860 | 0.809 (−0.105 to 0.000) | 0.884 (−0.007 to +0.053) | 0.915 (+0.028 to +0.080) | |
| Total rebounds | 0.933 | 0.909 (−0.056 to +0.003) | 0.952 (+0.005 to +0.032) | | |
| Defensive rebounds | 0.887 | | 0.935 (+0.028 to +0.067) | 0.908 (+0.001 to +0.042) | |
| Offensive rebounds | 0.929 | | 0.914 (−0.040 to +0.005) | 0.898 (−0.059 to −0.006) | |
| Steals | 0.729 | | 0.823 (+0.040 to +0.145) | 0.807 (+0.028 to +0.128) | 0.690 (−0.141 to +0.043) |
| Blocks | 0.877 | | 0.906 (−0.002 to +0.061) | 0.925 (+0.019 to +0.076) | 0.890 (−0.033 to +0.063) |
| Points (control) | 0.751 | 0.739 | 0.782 | 0.767 | |

Brackets are the 95% interval of era minus reference. Seven intervals lie above zero (the stat carried over *better* in the earlier era), one lies below (offensive rebounds 1985-95), and assists 1950-72 touches zero.

Scorecard for adding the assist factor: a 0.1851 → 0.1849 (difference −0.0003 to +0.0001), b and c unchanged. Guardrails: d margins +0.58 → +0.60, −1.61 → −1.63, −0.19 → −0.19, −0.71 → −0.71; e range 2.37 → 1.92; f 45 → 46. With every factor set to 1 the top 50 keeps 48 and the rank correlation with the shrunk scores is 0.992; with every factor's shrinkage doubled, 49 and 0.992. The factors move scores little because each composite is re-standardized within its window, so a factor only reweights one stat against the others by 15 to 25%.

**Reviewer's finding: flaw found.**

1. *The pre-registered rule was not applied as written.* Read literally, the seven upward intervals set those factors to 1.0, which is removal of the shrinkage, and the one downward interval sets offensive rebounds 1985-95 to 0.97. Neither was applied.
2. *The carry-over test cannot size these factors.* It is blind to league-wide inflation (z-scoring removes it) and to inflation that follows a player; a home-only bias is far smaller than the interval widths; and the points control shows the same era pattern, so the era differences reflect era structure, not scorekeeping.
3. *Traded seasons were unmerged.* 296 player-seasons from 1988-89 to 2012-13 were stored as one row per team with no combined line. The harness kept only the last stint and the calibration counted each stint with the full-season on-off.
4. *Off by one.* The 0.85 anchor sat at 1985-86, not 1984-85 as pre-registered.
5. *Wording.* From 1996-97 the assist z-scores are untouched, but totals still move by up to 0.04 through the five-season window and the shared rescale.
6. *Rank ties* were ignored (effect about 0.0001).

**Verdict**

- **Evidence-based sizing: rejected.** The reviewer is right that the test is not valid for this purpose (finding 2), so the pre-registered rule should not be applied in either direction. No reliability size in the engine rests on evidence. All are declared: steals and blocks 0.75 (1973-74) → 0.85 (1990-91) → 1.0 (2001-02); rebounds 0.80 (1950-51) → 0.90 (1973-74) → 1.0 (1985-86); assists 0.85 through 1984-85 → 1.0 (1996-97).
- **Assist factor: implemented** as the owner requires, with the anchor corrected to 1984-85. It is exempt from the acceptance test. No guardrail breaks.
- **What the evidence does say**, for the owner: the only test this repo can run gives no support for the idea that these stats were less reliable before 1997, and cannot rule it out either. Sizing them properly needs home-and-road splits, which are not reachable from here.

### Correction 1 (bug fix, not a model change)

`merge_splits()` in the engine now joins the per-team rows of a traded season into one games-weighted season row when they are plainly one player (same age, different teams, 85 games or fewer), and drops two exact duplicates. 294 seasons merged; no duplicate player-seasons remain. Rank ties now share the mean rank. The live site's own loader has the same gap and is untouched.

**Baseline after round 1 and correction 1**, used for every later comparison:

| Metric | Value | 95% interval | n |
|---|---|---|---|
| a | 0.196 | 0.135 to 0.245 | 1,170 |
| b | 0.448 | 0.404 to 0.482 | 1,404 |
| c | 0.761 | 0.737 to 0.790 | 253 |

Guardrails: d margins +0.59 (1962), −1.64 (1972), −0.12 (1995), −0.79 (2012); e range 1.91; f worst case 46 of 50.

## Round 2: the declared 60/40 split between offense and defense

**Pre-registration**

- *Assumptions ranked by how little supports them.* (1) Offense carries 60% of the spread: a bare declaration. (2) Team defense supplies 30% of defensive spread, 50% before 1973-74: declared. (3) On-off compares a player with his backup: a known bias, unmeasured. (4) Per-36 rates instead of per possession: untested. (5) Unused play-by-play inputs. (6) Window of five seasons, z cap of 5, qualification thresholds: conventional, untested. (7) On-off weight: measured in the first build. (8) Playoff samples.
- *Picked:* (1).
- *Hypothesis.* The split need not be declared. Offense and defense composites are already in common units (points per 100 possessions, from the on-off fit), so each can keep the spread it has there. This predicts metric a does not fall.
- *Change.* `off_spread=None`: offense and defense are weighted by the standard deviation of their own composites over qualified regular seasons from 1996-97, and the minutes term is divided in proportion to the spread of the offensive and defensive box terms.
- *Metric.* a only (b and c do not depend on the split).
- *Decision rule.* Reject if the paired-difference interval for a lies wholly below zero, or any guardrail breaks. Accept if it lies wholly above zero. If it straddles zero the two models score the same, and the simpler one is kept, where simpler means fewer declared constants: that is the natural-spread version.

**Result**

Natural spreads came out at 2.244 (offense) and 1.871 (defense), an offense share of 0.590. Metric a 0.1960 → 0.1959 (difference −0.0005 to +0.0003): the same. Guardrails: d margins unchanged to within 0.01; e range 1.91 → 1.99; f 46 → 46.

**Reviewer's finding: flaw found.**

1. *The natural split is not free of declared numbers.* The defensive spread includes the team-defense term, whose size is the declared team share. With that share at 0, 0.15, 0.30 and 0.45 the offense share comes out at 0.69, 0.64, 0.59 and 0.53. Landing next to 0.60 is a coincidence of the declared 0.30.
2. *Metric a cannot tell splits apart.* Offense shares of 0.3, 0.5 and 0.7 all score the same as 0.6 (paired intervals straddle zero); only 0.9 is worse (−0.038 to −0.005).
3. *Guardrail f was not like for like* (two fewer trials when the split is not a number); the equivalent count is 47, so the reported 46 stands.
4. *Lockbox seasons helped set the new quantities.* The pool used for the spreads included lockbox seasons. The numerical effect is nil (0.590 either way), but it breaches the protocol on paper.

**Verdict: rejected.** The tie-break "fewer declared constants" does not hold, because the change swaps one declared number for dependence on another. The declared 0.60 stays, and stays labelled declared.

What this round established:
- An offense share anywhere from 0.3 to 0.7 is indistinguishable on this scorecard. The split affects how a score divides into offense and defense far more than it affects the total.
- **The team-defense share is untestable here for the same reason.** It acts only through the defensive spread and the ordering within defense, which only metric a can see, and metric a has just been shown not to resolve changes of that size. It is moved to the list of unsupported assumptions without spending a round.

### Correction 2 (protocol, not a model change)

`score()` now takes `fit_ok`, and the harness passes the non-lockbox test, so the pools that set the team-defense coefficient and the scale's anchor points no longer include lockbox seasons during the rounds. One interpretation is recorded here: the five-season windows that standardize each stat necessarily include neighbouring lockbox seasons' box statistics. That is part of how every season's score is defined, uses no outcome data, and is left as is.

## Round 3: on-off compares a player with his own backup

**Pre-registration**

- *Assumptions ranked.* (1) Backup comparison bias in the weights: a known bias, never measured. (2) Per-36 rates instead of per possession. (3) Unused play-by-play inputs. (4) Window length, z cap, qualification thresholds. (5) On-off weight (already measured). (6) Playoff samples. Unsupported and untestable here: offense share, team-defense share, reliability sizes.
- *Picked:* (1).
- *Hypothesis.* When a player sits, his minutes mostly go to someone at the same position, so on-off understates skills that are common within a position (rebounding and shot-blocking for centres, passing for point guards). Fitting the weights with position held constant should give weights that add up to team results better.
- *Change.* `calibrate(controls=...)`: the on-off regression gains the player's share of minutes at point guard, shooting guard, small forward and power forward (centre is the reference), from the play-by-play file, 1996-97 on. The position coefficients are discarded; only the box weights are taken. Position is not used in scoring, so no season gains an input another lacks.
- *Metrics.* c is expected to rise. a and b must not fall.
- *Decision rule.* Accept if at least one of a, b, c has a paired-difference interval wholly above zero, none has one wholly below zero, and no guardrail breaks. Otherwise reject.
- *Data.* Position shares from `Player Play By Play.csv` in sumitrodatta/bball-reference-datasets (retrieved 2026-11-28, no licence file in the repository). Committed only if the change is accepted.

**Result**

Position shares joined to 10,974 regular seasons. Same 7,643 seasons in the fit before and after.

| Weight | Before | Position held constant |
|---|---|---|
| Points | 0.489 | 0.475 |
| Efficiency | 1.444 | 1.462 |
| Assists | 1.368 | 1.708 |
| Turnovers | −1.240 | −1.241 |
| Offensive rebounds | 0.265 | 0.367 |
| Steals | 1.048 | 1.005 |
| Blocks | 0.734 | 0.848 |
| Defensive rebounds | 0.525 | 0.392 |
| Minutes | 1.252 | 1.179 |

| Metric | Before | After | Paired difference, 95% | |
|---|---|---|---|---|
| a | 0.1959 | 0.1973 | −0.0057 to +0.0079 | same |
| b | 0.4484 | 0.4452 | −0.0101 to +0.0029 | same |
| c | 0.7608 | 0.7607 | −0.0027 to +0.0024 | same |

Guardrails: d margins +0.58 → +0.46, −1.63 → −1.61, −0.12 → −0.11, −0.79 → −0.74; e range 1.90 → 1.95; f 46 → 44. None breaks.

The weights move in the direction the hypothesis predicts for assists, offensive rebounds and blocks, and against it for defensive rebounds. No metric moves beyond its interval, so under the decision rule the change is **rejected**.

**Reviewer's finding: flaw found (in the test's design, not the code).**

- Implementation, sample and join are sound; no lockbox season reaches the fit or the metrics; the numbers reproduce.
- *Metric c is nearly blind to this change.* Every team fields much the same position mix, so position-level shifts cancel in team sums; old and new team predictions correlate 0.9986. A null on c was close to guaranteed.
- *Metric b is biased against the change.* Its target is raw on-off, for which the uncontrolled fit is already the least-squares optimum, so b can only fall or tie.
- *Metric c also carries a confound unrelated to this round:* drift between seasons in the average box estimate. Centring within season, with no other change, lifts c from 0.761 to 0.778.
- The reviewer tried four exploratory variants; one (scoring with position-relative stats) raised c by +0.002 to +0.010 and lowered b by −0.023 to +0.003. It was not pre-registered, used position in scoring, and is recorded here only as a lead.

**Verdict: rejected**, as the pre-registered rule requires. What the round supports is narrow: position-controlled weights on their own do not move this scorecard. It does not show the backup bias is absent, because two of the three metrics could not have detected it.

### Correction 3 (scorecard, not the model)

Metric c now centres both the team's box estimate and its net rating within each season before correlating, removing the between-season drift the reviewer identified. This changes the yardstick for every later round and is applied to the baseline at the same time; it is not used to revisit rounds 1 to 3.

**Baseline after correction 3:** a 0.196 (0.135 to 0.245), b 0.448 (0.404 to 0.482), c 0.787 (0.751 to 0.819). Guardrails unchanged.

## Round 4: play-by-play inputs the engine does not use

Two rounds in a row have accepted nothing, which would normally end the audit. This round runs regardless because the brief requires at least one round on play-by-play and tracking data.

**Data sources checked** (2026-11-28)

| Source | Reachable | Used |
|---|---|---|
| sumitrodatta/bball-reference-datasets, `Player Play By Play.csv` (raw.githubusercontent.com; no licence file; data originates from Basketball-Reference) | yes | this round |
| Same repository, `Player Shooting.csv` (shot distance and zone shares, dunks, corner threes) | yes | not tested: shares and rates of shot type describe style, not counts of events, and need a separate design |
| Same repository, `Player Totals.csv` (listed position for every season) | yes | not tested; see round 3's lead |
| shufinskiy/nba_data (raw play-by-play, shot detail, matchups; needed for stints and an in-repo adjusted plus-minus) | index only; archives are on github.com, which the proxy refuses (403) | not tested |
| stats.nba.com and cdn.nba.com (tracking: deflections, contested shots, rim protection; offense and defense on-off separately) | no | not tested |
| pbpstats.com, basketball-reference.com, Kaggle, Hugging Face, Zenodo, archive.org | no | not tested |
| FiveThirtyEight RAPTOR files | yes | barred: a finished rating |

**Pre-registration**

- *Inputs*, each per 36 minutes and z-scored against qualified players in the five-season window, regular seasons from 1996-97: shooting fouls drawn, and-ones, points generated by assists, bad-pass turnovers, lost-ball turnovers, offensive fouls committed, own shots blocked (offense); shooting fouls committed (defense). Charges drawn are excluded: recorded only from 2005-06, a second coverage block.
- *Hypothesis.* These events carry information about impact that points, assists and turnovers totals do not (how points and turnovers arise), so they improve out-of-sample prediction of on-off.
- *Change.* An adjustment on top of the all-era box estimate, never inside it:
  1. Fit: minutes-weighted regression of the on-off residual (measured on-off minus box estimate) on the eight z-scores.
  2. Weight from persistence: among players who changed teams, the slope (through the origin, clipped to 0–1) of next season's on-off residual on this season's fitted adjustment. The adjustment is multiplied by that slope.
  3. Offense inputs adjust OFF, the defensive input adjusts DEF. Where a season already has a measured on-off adjustment, this one is scaled by one minus that adjustment's weight so the two do not double-count.
  4. Applied after scoring, in score units, centred to zero within each season among qualified players, so seasons before 1996-97 are exactly unchanged and the scale's anchors are untouched.
- *Metrics.* b and c use the even-season fit (steps 1 and 2 fitted on even non-lockbox seasons) on odd seasons; a uses the full adjusted score.
- *Guardrail h.* Pre-1996-97 scores identical to the last digit. Over qualified regular seasons from 1996-97: change in mean, standard deviation and 99th percentile each within 0.3. Seasons at +20 per thousand qualified seasons by decade, before and after. If spread or the 99th percentile moves by more than 0.3, each covered season is rescaled about its mean to its previous spread and the check repeated; if it still fails, reject.
- *Decision rule.* Accept if at least one of a, b, c has a paired-difference interval wholly above zero, none wholly below, and guardrails d, e, f, h hold. If the persistence slope in step 2 is zero, reject without scoring.

**Result**

Play-by-play inputs joined to 10,974 regular seasons.

| Fit | Seasons | Team-change pairs | Persistence slope | Coefficients (points per 100 per standard deviation) |
|---|---|---|---|---|
| Even seasons | 5,004 | 602 | 0.00 (clipped) | fouls drawn +0.37, and-ones −0.03, points from assists −0.31, bad-pass turnovers +0.51, lost-ball turnovers −0.37, offensive fouls +0.05, own shots blocked −0.31, shooting fouls committed +0.02 |
| All non-lockbox seasons | 7,643 | 1,183 | 0.32 | +0.30, −0.05, −0.29, +0.42, −0.24, +0.10, −0.34, −0.04 |

| Metric | Before | After | Paired difference, 95% | |
|---|---|---|---|---|
| a | 0.1959 | 0.1965 | −0.0021 to +0.0028 | same |
| b | 0.4484 | 0.4484 | 0 | same (slope was zero on the even fit) |
| c | 0.7871 | 0.7871 | 0 | same |

Guardrail h: 0 of 17,857 uncovered rows changed. Covered qualified seasons: mean 2.343 → 2.343, standard deviation 5.701 → 5.731, 99th percentile 17.37 → 17.53; all within 0.3. Seasons at +20 per thousand qualified seasons unchanged in every decade except the 2010s (6.4 → 6.8). Guardrails d and e essentially unchanged (e range 1.90 → 1.99).

No metric improves, and the persistence slope is zero on one half of the data and 0.32 on the whole, which is not a stable signal. **Rejected** under the pre-registered rule.

## Lockbox procedure (written before opening it)

- Model: the engine as it stands after round 1 and the corrections. Weights fitted on non-lockbox seasons only, as throughout the rounds.
- Lockbox metrics: a on every team-change pair in which either season is a lockbox season; b on lockbox seasons of 1,500+ minutes (both parities, since the weights never saw them); c on lockbox team-seasons, centred within season. Same bootstrap.
- Guardrail d measured across one season on all four boundaries, and e over every decade, on the full data.
- No change was accepted on the scorecard, so there is nothing for the lockbox to contradict; the owner-fixed assist factor is exempt. The comparison shows whether the in-sample figures were optimistic.
- After the lockbox is read, the shipped engine fits its weights on every season from 1996-97 to 2024-25, lockbox included, and nothing else changes.

## Round 4 (continued)

**Reviewer's finding: flaw found (in the test's design; the code matches the pre-registration).**

- *The persistence slope is noise, and it gated b and c.* Unclipped, the even-season slope is −0.13 (95% −0.96 to +0.70) and the all-season slope +0.32 (−0.27 to +0.98). The zero was the clip on a small negative estimate.
- *b and c at exactly zero were mechanical*, so the reviewer ran the direct test: coefficients fitted on even seasons at full weight, odd seasons out of sample. b 0.4484 → 0.4487 (−0.0057 to +0.0070); c 0.7871 → 0.7957 (−0.0015 to +0.0170). A joint fit with the box stats gives b 0.4494 (−0.0057 to +0.0089), c 0.7907 (−0.0064 to +0.0132). A half-weight variant chosen after the fact puts c at +0.0016 to +0.0108; that one is exploratory.
- *Rule ambiguity:* "reject without scoring if the slope is zero" did not say which fit; the script scored anyway.
- *Metric a was partly in-sample* for the all-season fit (bias in the change's favour; a was still null).
- Sound: z-scores, the join (241 of 10,974 rows more than 10% off on minutes, one name collision), score-unit conversion, no lockbox leak, no change to any baseline z-score or weight.

**Verdict: rejected.** The direct test confirms there is no out-of-sample gain in predicting on-off. Team additivity leans positive but does not clear its interval in either pre-registered form. Recorded as a lead: these inputs may help team additivity at a weight below what the regression gives, which would need its own pre-registered round and more seasons than are on hand.

**Stopping.** Rounds 2, 3 and 4 accepted nothing. The rounds end here.

## Lockbox (opened once)

Weights fitted on non-lockbox seasons; metrics read on seasons no fit or evaluation had touched.

| Metric | Non-lockbox | 95% interval | Lockbox | 95% interval |
|---|---|---|---|---|
| a | 0.196 | 0.135 to 0.245 | 0.249 | 0.199 to 0.297 |
| b | 0.448 | 0.404 to 0.482 | 0.487 | 0.452 to 0.518 |
| c | 0.791 | 0.750 to 0.830 | 0.802 | 0.768 to 0.834 |

(The non-lockbox c is 0.791 on 229 team-seasons here rather than 0.787 on 253, because the lockbox code path also drops the 2025-26 season, which lies outside the calibration years.)

The lockbox figures are at least as high as the in-sample ones on every metric, so the figures used during the rounds were not optimistic.

Guardrails on the full data, one-season gaps:

| Boundary | Jump | Normal range | Margin |
|---|---|---|---|
| 1962-63 to 1963-64 | −1.16 | 1.16 | 0.00 |
| 1972-73 to 1973-74 | +0.25 | 1.11 | −0.87 |
| 1995-96 to 1996-97 | −0.27 | 0.84 | −0.57 |
| 2012-13 to 2013-14 | +0.14 | 0.91 | −0.77 |

Guardrail d holds everywhere. **Guardrail e does not hold on the full data.** With the shipped weights the 99th percentile runs from 16.6 (1940s) to 18.9 (1960s), a range of 2.3 against the limit of 2. The cause is the assist factor: without it the range is 1.8 (1960s 18.2, 1980s 17.4); with it the 1960s rise to 18.9 and the 1980s fall to 17.1, because shrinking assists compresses guards in those decades and the within-window re-standardization lifts everyone else. On the non-lockbox seasons alone the same change had narrowed the range (2.37 → 1.92), which is why it passed in round 1.

The brief says to revert an accepted change the lockbox contradicts. The assist factor is owner-fixed and exempt from the acceptance test, so it is **kept and flagged**: at its declared size of 0.85 it breaks guardrail e by 0.3 on the full data. Its size was not re-tuned after the lockbox was opened, since that would be fitting to it.

## Outcome

**Changed**
- Assists before 1996-97 carry a reliability factor (0.85 through 1984-85, rising to 1.0 at 1996-97). Owner-fixed.
- Seasons split by a mid-season trade (294, from 1988-89 to 2012-13) are scored as one season. Bug fix.
- The shipped weights are fitted on every season from 1996-97 to 2024-25, as before.

**Tried and rejected**
1. Sizing the reliability factors from carry-over across team changes: the test cannot measure scorekeeper bias.
2. A data-derived offense/defense split: it inherits the declared team-defense share, and the scorecard cannot distinguish offense shares from 0.3 to 0.7.
3. Weights fitted with position held constant: no metric moved; two of three could not have.
4. Eight play-by-play inputs as an adjustment: no out-of-sample gain on on-off; team additivity leaned positive without clearing its interval.

**Reliability factors.** None rests on evidence. All are declared: steals and blocks, rebounds, assists.

**Assumptions still unsupported by evidence**
- The sizes of every scorekeeper-reliability factor (needs home-and-road splits).
- Offense carries 60% of the spread.
- Team defense supplies 30% of defensive spread, 50% before 1973-74.
- The division of the on-off adjustment between offense and defense.
- The backup-comparison bias in the weights is unmeasured: round 3 could not detect it either way.
- Window of five seasons, z cap of 5, the 15-minute and games thresholds, per-36 rates rather than per possession, and playoff sample handling: not reached before the stopping rule.

**Limits of this audit**
- The scorecard is weak where it matters most. Metric a has an interval about 0.11 wide; b cannot improve under any change that only reweights existing inputs; c is blind to position-level changes. Three of four reviewers found the test design, not the code, to be the limiting factor.
- Everything the scorecard measures comes from 1996-97 on. No part of it can judge how seasons before then are scored.

**Leads for a future run**, each needing its own pre-registration: position-relative rebounds, blocks and assists using listed positions (available for every season); play-by-play inputs at a reduced weight judged on team additivity; an adjusted plus-minus computed in the repo from raw stints, if the stint archives can be reached.

## After the audit: owner decision on the assist factor

The owner set the assist factor to 0.92 (through 1984-85, rising to 1.0 at 1996-97) in place of 0.85. This is an owner decision made after the lockbox was opened, not an audit result. On the full data the 99th-percentile range across decades is now 2.0 (16.6 in the 1940s to 18.6 in the 1960s), at the guardrail's limit.

How much each shrinkage moves the players it is aimed at (average change in REIGN for the top tenth in that stat, against no shrinkage for that stat):

| Group | Shrinkage | Average change |
|---|---|---|
| Top passers, 1960-61 to 1984-85 | assists 0.92 | −0.33 |
| Top rebounders, 1950-51 to 1972-73 | rebounds 0.80 to 0.90 | −0.22 |
| Top rebounders, 1973-74 to 1984-85 | rebounds 0.90 to 1.0 | −0.12 |
| Top shot-blockers, 1973-74 to 1989-90 | blocks 0.75 to 0.85 | −0.52 |
| Top in steals, 1973-74 to 1989-90 | steals 0.75 to 0.85 | −0.69 |

Blocks and steals were not recorded before 1973-74, so big men of the 1950s and 60s are touched only by the rebound factor.

## After the audit: owner decision on the rebound factor before 1973-74

The owner lowered rebound trust before 1973-74 from 0.80–0.90 to 0.70 (1950-51) rising to 0.80 (1972-73). From 1973-74 the factor is unchanged (0.90 rising to 1.0 at 1985-86). An owner decision, not an audit result.

- Top rebounders of 1950-51 to 1972-73 now lose 0.37 on average against no shrinkage (was 0.22).
- No cliff at the join: the same players' average change from 1972-73 to 1973-74 is +0.24, as before (normal range 1.11). From 1973-74 the engine uses the offensive and defensive split, so the factor's own step from 0.80 to 0.90 does not appear in scores.
- The 99th-percentile range across decades narrows from 2.0 to 1.8 (1960s 18.6 → 18.4, 1950s 18.3 → 18.1).

## After the audit: owner decision on position-relative rebounds before 1973-74

Before 1973-74 a season's rebounds are now measured against players at the same listed position (centre, forward or guard) rather than the whole league. An owner decision, not an audit result; it was not run through the scorecard, which cannot see any season before 1996-97.

- *Data.* Listed positions from `Player Totals.csv`, sumitrodatta/bball-reference-datasets (raw.githubusercontent.com, retrieved 2026-11-28, no licence file; data originates from Basketball-Reference). Trimmed to `scripts/inputs/positions_pre1973.csv` (season, player key, position group). Coverage of qualified regular seasons: complete from 1951-52; 54 of 112 in 1950-51, where players without a listed position stay league-relative. Rebounds were not recorded before 1950-51.
- *Effect, against league-relative rebounds.* Centres from 1950-51 to 1972-73 fall 0.96 on average (0.70 for seasons at +15 or more); forwards fall 0.32; guards rise 0.71 (0.97 for seasons at +15 or more). All of it is in the defensive score. No season from 1975-76 on moves by more than 0.02.
- *Guardrails.* 99th-percentile range across decades stays 1.8 (1950s 18.1 → 17.3, 1970s 17.5 → 17.9). The all-player change from 1972-73 to 1973-74 is +0.27 (normal range 1.11).
- **Flag: a jump by position at 1973-74.** The rule switches off in one season. Centres who played both years rise 2.36 on average across that boundary, against 1.12 without the rule, so about 1.2 points of a centre's rise in 1973-74 is the rule ending, not the player. Guards go the other way by about 0.7. Two ways to remove it: phase the rule out over several seasons, or apply position-relative rebounds in every era (which would change modern scores and needs the scorecard).

## After the audit: the position rule is phased out (owner decision)

The same-position comparison for rebounds now runs at full strength through 1967-68 and fades in a straight line to nothing at 1973-74 (`POS_REL_FADE`), replacing the one-season switch-off.

- *The jump is gone.* The part of a centre's season-to-season change that comes from the rule is now between +0.14 and +0.33 in each step from 1967-68 to 1973-74, against +1.24 in the single step to 1973-74 before. For guards it is −0.12 to −0.33 a step.
- *Cost.* Centres of 1968-69 to 1972-73 fall 0.54 on average instead of 1.11; guards of those seasons rise 0.36 instead of 0.75. Seasons through 1967-68 are unchanged from the previous entry (centres −0.89, guards +0.69).
- *Guardrails.* 99th-percentile range across decades 1.8. All-player change from 1972-73 to 1973-74: +0.25 (normal range 1.11).

# Teammate-strength review

Same rules as the audit above: pre-registration before each experiment, non-lockbox seasons only, an independent reviewer after each round, no top list viewed until the end. The lockbox (start years ending in 3 or 7) was opened once at the end of the first audit; it is the holdout again here, and **this is its second use**.

## Protocol

**Teammate strength.** For each regular-season player-season, the minutes-weighted average quality of the other players on his team, leaving him out. Harness: `scripts/reign3_teammates.py`.

- *Quality of a teammate, two versions.* "Recent": the minutes-weighted mean of his box-only estimate (offense plus defense, in points per 100 possessions, before the team-defense share and the on-off adjustment) over the previous three seasons. It cannot be contaminated by playing with the player in question this season, and averaging three seasons means one injury-shortened year does not define him. A teammate with no previous season gets the average of that season's first-year players. "Same-season": his box-only estimate this season.
- *Injuries.* The repo has no injury records; games and minutes are the only trace. Each teammate is weighted by the minutes he actually played for that team this season, so a star who missed 60 games counts for the 22 he played. Team-change comparisons require 1,000 minutes in the second season. What this cannot see: a teammate playing hurt, or the order in which injuries overlapped with the player's own games.
- *Trades.* A player's teammate strength is the minutes-weighted mean over his stints. Stint minutes come from the per-team rows where they exist (1988-89 to 2012-13) and the play-by-play file (1996-97 on); earlier traded seasons are split evenly.
- *Limit.* This is roster-level strength. It does not know who shared the floor.

**Scorecard**, non-lockbox seasons, season-clustered paired bootstrap, 95% intervals:

| | Metric | Computation |
|---|---|---|
| a | Portability | Team-changers: this season's score against next season's net on-off, rank correlation |
| b | Context sensitivity | Team-changers: slope of the change in score on the change in recent teammate strength. Zero is ideal. Reported for total, offense and defense |
| c | Stay-versus-move gap | Year-to-year correlation of scores for players who stayed, minus the same for players who moved |
| d | Team additivity | As metric c of the first audit (centred within season). Must not fall |

Guardrails e to j as in the brief: boundary jumps, decade 99th percentile within 2, top-50 stability, determinism, era balance of any adjustment, no double counting.

Notes fixed before any experiment:
- Metric b's slope has a legitimate non-zero part: a player who joins better teammates may really play better or worse. The metric cannot separate that from mis-credit. A change is counted as better on b only if the absolute slope falls and metric a does not fall, since a real effect removed would cost portability.
- Metrics a to c need consecutive seasons. b and c can be computed in every era; a only from 1995-96.
- Adjustment sizes are estimated on non-lockbox team-changers and never chosen.

## Round 0: measurement (no change to the model)

**Pre-registration.** Measure, for team-changers, the slope of the change in each of the following on the change in recent teammate strength: total score, offense, defense, each stat's z-score (points, efficiency, assists, turnovers, offensive and defensive rebounds, steals, blocks, minutes), the team-defense term and the on-off adjustment term. Report each with its interval, separately for 1996-97 on and for earlier seasons. The channel with the largest standardized effect whose interval excludes zero is tested first. If no interval excludes zero, the review ends with no adjustment.

**Result.** 13,318 qualified non-lockbox seasons carry a teammate-strength value (standard deviation 1.12 points per 100; recent and same-season versions correlate 0.74). 1,935 team-change pairs and 4,878 stay pairs. Stay-versus-move gap in year-to-year correlation: 0.202.

Slope of the change in each quantity on the change in recent teammate strength, team-changers (standardized effect in brackets; * = interval excludes zero):

| Quantity | 1996-97 on (n = 1,064) | Before 1996-97 (n = 871; 500–555 for stats recorded later) |
|---|---|---|
| Total score | +0.72 (+0.23) * | +0.17 (+0.06) |
| Offense | +0.19 (+0.08) * | −0.26 (−0.13) * |
| Defense | +0.53 (+0.28) * | +0.43 (+0.23) * |
| Team-defense term | +0.39 (+0.43) * | +0.35 (+0.38) * |
| Minutes | −0.14 (−0.24) * | −0.19 (−0.33) * |
| Turnovers | −0.15 (−0.29) * | −0.07 (−0.13) * |
| Assists | −0.10 (−0.28) * | −0.04 (−0.11) * |
| Efficiency | +0.13 (+0.20) * | +0.04 (+0.07) |
| Points | −0.06 (−0.13) * | −0.11 (−0.24) * |
| Defensive rebounds | −0.03 (−0.08) * | −0.01 (−0.05) |
| Offensive rebounds | +0.02 (+0.07) * | −0.02 (−0.09) |
| Blocks | +0.02 (+0.06) * | 0.00 (−0.02) |
| Steals | −0.01 (−0.03) | −0.02 (−0.07) * |
| On-off adjustment | +0.01 (+0.01) | 0.00 |

Reading: a player who joins stronger teammates sees his score rise, and the largest single channel in both periods is the team-defense term. With stronger teammates he also plays fewer minutes, handles the ball less (fewer assists and turnovers), scores a little less and shoots more efficiently. The on-off adjustment is not sensitive to teammate strength at its current small weight.

## Round 1: the team-defense share

**Pre-registration**

- *Channel.* Team-defense term, the largest standardized effect in both periods (+0.43, +0.38).
- *Hypothesis.* Each player is credited with a minutes-scaled slice of his whole team's defensive rating, so he is credited for his teammates' defense. Removing the part his teammates' own defensive quality predicts will cut the sensitivity of defense and of the total to teammate strength without hurting portability.
- *Change.* Teammates' defensive strength = minutes-weighted mean, leaving the player out, of teammates' defensive box estimate over their previous three seasons, weighted by minutes actually played this season. The team-defense input becomes (team defense z − λ × (teammates' defensive strength − that season's average)) × minutes/36. λ is the slope, among non-lockbox team-changers, of the change in a player's team defense z on the change in his teammates' defensive strength. It is estimated, not chosen. If its interval includes zero, no adjustment.
- *Metrics.* b for defense and total should move toward zero. a must not fall. c should not rise. d is unaffected by construction (it uses the box estimate).
- *Decision rule.* Accept if the absolute slope for defense or total falls with a paired interval wholly below zero, a's paired interval is not wholly below zero, c's is not wholly above zero, and guardrails hold. Report the average size of the adjustment by decade (guardrail i), and confirm the adjusted team term no longer correlates with teammates' defensive strength beyond what the unadjusted box defense does (guardrail j).

**Result**

λ = 1.33 (1.18 to 1.52), from 1,929 team-change pairs. Standard deviation of teammates' defensive strength: 0.33 points per 100.

| Metric | Before | After | Paired 95% | |
|---|---|---|---|---|
| a portability | 0.1960 | 0.1976 | −0.0096 to +0.0118 | same |
| b slope, defense | +0.481 | +0.072 | change in absolute slope −0.454 to −0.358 | better |
| b slope, total | +0.454 | +0.044 | change in absolute slope −0.453 to −0.155 | better |
| b slope, offense | −0.028 | −0.028 | | same |
| c stay-versus-move gap | 0.2017 | 0.1920 | −0.0184 to −0.0011 | better |
| d team additivity | unchanged by construction | | | |

By period, total slope: 1996-97 on +0.718 → +0.270; before 1996-97 +0.173 → −0.195. Defense: +0.531 → +0.082 and +0.428 → +0.062.

Guardrails: boundary margins 1962 +0.51 → +0.71 (jump −1.40 → −1.46, normal range 0.89 → 0.75); 1972 −1.63 → −1.48; 1995 −0.12 → −0.17; 2012 −0.79 → −0.85. Decade 99th-percentile range 2.33 → 2.06. Top-50 retention 44 → 45. Era balance: mean absolute change by decade 0.07 (1940s), 0.35, 0.50, 0.54, 0.68, 0.63, 0.66, 0.60, 0.58 (2020s); mean change for seasons at +15 or more between −0.27 and +0.49 with no trend. Double counting: correlation of the team term with teammates' defensive strength 0.368 → −0.013.

Under the tolerance set in the first protocol, the 1962 margin rises by 0.20, more than the 0.15 allowed, although the jump itself moves by only 0.06 and most of the rise is the neighbouring years becoming smoother. Sent to review with that stated.

**Reviewer's finding: flaw found in the change, and separate flaws in the test.**

In the change:
- *One pooled λ does not fit every era.* It is 2.16 before 1973-74 (n = 316), 1.72 for 1973-74 to 1995-96 and 1.12 from 1996-97, because teammates' defensive strength is rebounds-only early (standard deviation 0.15–0.18 against 0.35 later). Before 1973-74 the defense slope only falls 0.48 → 0.19; from 1996-97 it is slightly over-corrected (−0.06).
- *Guardrail d is broken by the letter* at 1962 (margin +0.51 → +0.71). The jump itself moved 0.06; the other 0.14 is the comparator, which is set by one neighbouring pair of seasons (n = 42).
- *Some real credit may be removed.* Portability for the quarter of players with the largest team term falls 0.256 → 0.240 (−0.035 to −0.002). One of five subgroups looked at after the fact, so suggestive only.
- *Playoff rows were not adjusted.*

In the test:
- *Ordering bug in the experiment script:* the guardrail trials overwrote the box estimates before teammate strength was computed. Clean λ is 1.25, inside the reported interval.
- *Guardrail j too weak:* correlation of the new team term with the player's own box defense rises 0.10 → 0.18, and of the defense score with teammates' strength flips +0.13 → −0.09; neither was reported.
- *Guardrail i reported unsigned pooled means only.*
- *The pre-1996-97 total slope* (+0.17 → −0.20) is not an improvement; it is the offense slope (−0.26) no longer masked.

Sound: leave-one-out, three-season and stint logic; no lockbox pairs in λ or the metrics; λ is not overfit (1.333 on even seasons, 1.329 on odd; cross-fitted defense slope +0.06 to +0.08); its size is plausible.

**Verdict: rejected as built.** The effect is real and the direction of the fix is supported, but a single correction size is wrong for two of three eras and playoff rows were missed.

### Correction 4 (the test)

- *Guardrail d.* The margin compared each boundary with a comparator that itself moves when the model changes. From here a boundary breaks if the absolute jump rises by more than 0.15 where it already exceeds the baseline's normal range; the comparator is fixed at the baseline's.
- *Guardrail j* now reports three correlations: team term with teammates' defensive strength, team term with the player's own box defense, and defense score with teammates' defensive strength.
- *Guardrail i* now reports signed means by era alongside the era's λ.
- Teammate strength is computed inside the engine before any guardrail trial runs.

## Round 2: the team-defense share, revised

**Pre-registration**

- *Change.* As round 1, with three differences. (1) Teammates' defensive strength is turned into a z-score within each season, so its scale is the same whether defense is measured by rebounds alone or by steals, blocks and rebounds. (2) λ is estimated separately for three periods defined by what the defensive box estimate contains: before 1973-74, 1973-74 to 1995-96, and from 1996-97. (3) Playoff rows use the same player's regular-season teammates' strength and the same λ.
- *Hypothesis.* The defense slope on teammate strength falls toward zero in each of the three periods, without loss of portability.
- *Primary.* b (defense and total, pooled) with λ cross-fitted: estimated on even seasons and applied to odd, and the reverse, so none of the drop is in-sample. c. a.
- *Secondary, now pre-registered.* Portability (metric a) for the quarter of players with the largest baseline team term must not fall beyond its interval. The defense slope must fall in each period taken alone.
- *Guardrails.* d under correction 4, with particular attention to 1972-73 and 1995-96, where λ changes; e; f; i (signed mean change by decade, and for seasons at +15 or more); j (three correlations).
- *Decision rule.* Accept if the absolute defense slope falls with a paired interval wholly below zero pooled and in each period; a is not worse overall or in the top-team-term quarter; c is not worse; no guardrail breaks. Otherwise reject.

**Result**

λ on the z-scored strength, by period (pairs): before 1973-74 0.32 (333); 1973-74 to 1995-96 0.55 (605); from 1996-97 0.43 (1,328). Even-season and odd-season fits: 0.27 / 0.37, 0.52 / 0.58, 0.46 / 0.39.

Defense slope on teammate strength, cross-fitted:

| | Pairs | Before | After | Change in absolute slope, 95% | |
|---|---|---|---|---|---|
| Pooled | 1,935 | +0.481 | −0.008 | −0.508 to −0.285 | better |
| Before 1973-74 | 316 | +0.479 | +0.045 | −0.496 to +0.293 | not shown |
| 1973-74 to 1995-96 | 555 | +0.401 | −0.178 | −0.486 to +0.094 | not shown; sign flips |
| From 1996-97 | 1,064 | +0.531 | +0.079 | −0.503 to −0.392 | better |

Total slope: pooled +0.454 → −0.036 (−0.509 to −0.068); from 1996-97 +0.718 → +0.265 (−0.504 to −0.394); the two earlier periods move to −0.42 and −0.33 with intervals straddling zero, as the offense slope (−0.46, −0.15) is no longer offset.

Other metrics: a 0.1960 → 0.1989 (−0.0070 to +0.0114), same. a for the quarter with the largest team term (n = 293) 0.2297 → 0.2275 (−0.0175 to +0.0186), same. c 0.2017 → 0.1936 (−0.0181 to +0.0012), same.

Guardrails: d, change in absolute jump +0.06 (1962), +0.03 (1972), −0.05 (1995), +0.03 (2012): holds. **e breaks: the decade 99th-percentile range goes from 2.33 to 3.27** (1940s 16.5 → 15.2, 1980s 17.1 → 16.8, 2010s 18.2 → 18.5). f 44 → 45. i: mean absolute change 0.53 to 0.83 by decade; seasons at +15 or more move between −0.58 (1940s, n = 7) and +0.42. j: correlation of the team term with teammates' defensive strength falls from +0.33 / +0.43 / +0.43 to +0.03 / −0.12 / +0.01 across the three periods; with the player's own box defense it rises from about +0.10 to +0.15–0.21; the defense score's correlation with teammates' strength goes from +0.12–0.25 to −0.01 / −0.15 / −0.09. 6,116 of 6,440 qualified playoff rows now move.

Against the pre-registered rule: the pooled defense slope and the 1996-97-on slope fall beyond their intervals, but the two earlier periods do not, the middle period over-corrects, and guardrail e breaks. **Rejected**, pending review.

**Reviewer's finding: flaw found in the change, and separately in the test.**

In the change:
- *The z-scoring magnifies an artefact in 1949-50 to 1952-53, and that alone breaks guardrail e.* Before rebounds were recorded, every player's defensive box value in a season is nearly the same number, so "teammates' defensive strength" there measures little but how many of a team's minutes went to newcomers (correlation 1.00 in 1949-50; −0.32, −0.85, −0.68 in the next three seasons). The spread is about 0.035 against 0.25–0.5 later, and z-scoring scales it up to 1. Leaving 1949-50 alone uncorrected gives a decade range of 1.97, better than the baseline's 2.33.
- *The break is not caused by the team term's coefficient*, whose spread is unchanged.
- *λ in the middle period is about 20% high* against the within-season level slope (0.55 against 0.45); the other two periods match.

In the test:
- *The change-in-absolute-slope statistic is underpowered where the after-slope is near zero.* On signed slopes the improvement is clear in every period: before 1973-74 +0.479 → +0.045 (change −0.568 to −0.324); 1973-74 to 1995-96 +0.401 → −0.178 (−0.684 to −0.485); from 1996-97 +0.531 → +0.079 (−0.504 to −0.393). "Not shown" for the earliest period was a false negative.
- *Zero is the wrong target for the defense slope.* Box defense has its own slope on teammate strength (−0.10, −0.14, −0.08), which the change does not touch. The team term's slope falls from about +0.35–0.39 to +0.05–0.13 and never goes negative; the middle period's −0.178 is mostly that box slope showing through.

Sound: no leak of a player's own data; no lockbox pairs in λ or the metrics; re-application from the stored team z; playoff rows; the λ values and the result table reproduce.

**Verdict: rejected as built**, because of the early-season artefact. The reviewer's evidence also says the test understated what the change achieves.

**Stopping.** Rounds 1 and 2 accepted nothing. Under the stopping rule the rounds end here, and no adjustment is added to the engine's scores.

## Holdout (second use)

Baseline model only, since no change was accepted. Weights from non-lockbox seasons.

| | Non-lockbox | 95% | Holdout | 95% |
|---|---|---|---|---|
| Team-change pairs / stay pairs | 1,935 / 4,878 | | 1,353 / 3,163 | |
| Slope of change in defense on change in teammate strength | +0.481 | +0.403 to +0.561 | +0.396 | +0.276 to +0.545 |
| Same, total score | +0.454 | +0.283 to +0.598 | +0.369 | +0.188 to +0.562 |
| Same, offense | −0.028 | −0.165 to +0.101 | −0.027 | −0.166 to +0.129 |
| Same, team-defense term (points per 100) | +0.370 | +0.323 to +0.417 | +0.286 | +0.225 to +0.355 |
| Stay-versus-move gap in year-to-year correlation | 0.202 | | 0.162 | |

The teammate effect is present in the held-out seasons at a similar size. It is a property of the scores, not of the seasons it was first measured on.

## Outcome of the teammate-strength review

**Finding.** REIGN 3 scores rise when a player joins stronger teammates, by about 0.4 to 0.5 score points for each point per 100 possessions of teammate strength (one standard deviation of teammate strength is 1.1). Nearly all of it runs through the team-defense term: every player receives a minutes-scaled slice of his team's whole defensive rating, including what his teammates earned. Offense as a whole is not sensitive, though its parts are: with stronger teammates a player plays fewer minutes, has fewer assists and turnovers, scores a little less and shoots more efficiently, and these largely cancel. The on-off adjustment is not sensitive at its current weight.

**Adjusted:** nothing. Scores are identical to those before this review (the preview file's checksum is unchanged).

**Tried and rejected**
1. One correction size for every era: under-corrects before 1973-74, slightly over-corrects from 1996-97, skipped playoff rows.
2. Era-specific sizes on a z-scored strength, playoffs included: removes the effect from the team term in every period, but magnifies noise in 1949-50 to 1952-53, where there is nothing individual to measure teammates' defense with, and so breaks the decade guardrail.

**Injuries and recent seasons, as built.** Teammates are rated on their previous three seasons, minutes-weighted, so one injury-shortened year does not define a teammate; each teammate counts for the minutes he actually played this season. What the repo cannot see is a teammate playing hurt, or which games an injury overlapped.

**Ready to run, as a decision for the owner.** The two reviews together describe a version that fixes each flaw found: the round 2 correction, not applied before 1953-54 (where teammates' defensive strength cannot be measured), with the middle-period size taken from the level slope, judged on signed slopes and on the team term's own slope instead of the defense total. On the reviewers' numbers it would bring the decade range to about 2.0 (from 2.33) and cut the team term's sensitivity by roughly two thirds to five sixths in every period, with no loss of portability. It has not been run as a pre-registered round, because the stopping rule ended the review first.

**Still unsupported or out of reach**
- Roster-level strength does not know who shared the floor. Lineup data would separate a player from the specific teammates he always played beside, and would allow an adjusted plus-minus as a direct test.
- Before 1996-97 there is no on-off, so portability (metric a) cannot be checked for any correction in those seasons; before 1953-54 teammates' defense cannot be measured at all.
- The offense-side effects (minutes, ball-handling, efficiency) were measured but not tested for correction.
- Channels 2 (on-off) and 4 (minutes) from the brief were not reached as rounds; round 0 measured them: on-off shows no sensitivity, minutes shows a clear one (−0.24 to −0.33 standardized).

## Round 3: the team-defense share, with the flaws from rounds 1 and 2 fixed (run at the owner's request)

The stopping rule had ended the review. The owner asked for this one further round.

### Correction 5 (the test), from the round 2 review

- Improvement is judged on the **signed** change in a slope, paired and cross-fitted, not on the change in its absolute value.
- The quantity under test is the **team-defense term's own slope** on teammate strength. The defense total is reported against the slope that box defense has by itself, since the change does not and should not remove that.

**Pre-registration**

- *Change.* Team-defense input = (team defense z − λ × teammates' defensive strength z) × minutes/36, where the strength is the leave-one-out, minutes-weighted mean of teammates' defensive box estimate over their previous three seasons, z-scored within the season. Differences from round 2:
  1. **Not applied before 1953-54.** Rebounds were first recorded in 1950-51, so 1953-54 is the first season in which a teammate's previous three seasons all carry an individual defensive stat. Earlier seasons keep the uncorrected team term.
  2. **One λ for all corrected seasons**, estimated from team-changers. The summary of the last review suggested taking the middle period's size from the within-season level slope; that would break the rule that sizes come from team-changers. Because the strength is z-scored, its scale is already common across periods, the three period estimates (0.32, 0.55, 0.43) sit around the level slopes (0.36, 0.45, 0.45), and one pooled value is the simpler model.
  3. Playoff rows are corrected with the player's regular-season value, as in round 2.
- *Hypothesis.* The team-defense term's slope on teammate strength falls in each of three periods (1953-54 to 1972-73, 1973-74 to 1995-96, from 1996-97) with no loss of portability, and the decade guardrail does not get worse.
- *Primary.* Signed, paired, cross-fitted change in the team term's slope (λ from even seasons applied to odd-start pairs and the reverse): interval wholly below zero pooled and in each period. a overall and for the quarter with the largest baseline team term: not worse. c: not worse.
- *Reported.* Defense and total slopes before and after, beside box defense's own slope.
- *Guardrails.* d under correction 4, plus the new start: the same players' change across 1952-53 → 1954-55 must not exceed the baseline's normal range for two-season gaps nearby. e must not exceed the baseline's 2.33 by more than 0.15. f at least 40 of 50. i: signed mean change by decade for all qualified seasons and for seasons at +15 or more. j: by period, correlation of the team term with teammates' defensive strength (should fall toward zero), with the player's own box defense (breaks above 0.30), and of the defense score with teammates' strength.
- *Decision rule.* Accept if every primary condition and every guardrail holds. Otherwise reject.
- *Holdout.* If accepted, the change is measured once on the lockbox seasons. That is the lockbox's third use, and it is the first time any correction is measured there. If the team term's slope does not fall there, the change is reverted.

**Result**

λ = 0.459 from 2,159 team-change pairs (0.468 on even seasons, 0.451 on odd).

Team-defense term's slope on teammate strength, points per 100, cross-fitted:

| | Pairs | Before | After (95%) | Signed change, 95% |
|---|---|---|---|---|
| All corrected seasons | 1,833 | +0.376 | +0.093 (+0.039 to +0.149) | −0.311 to −0.258 |
| 1953-54 to 1972-73 | 214 | +0.391 | +0.032 (−0.221 to +0.229) | −0.422 to −0.295 |
| 1973-74 to 1995-96 | 555 | +0.346 | +0.102 (+0.007 to +0.195) | −0.285 to −0.204 |
| From 1996-97 | 1,064 | +0.390 | +0.106 (+0.052 to +0.156) | −0.313 to −0.250 |
| Before 1953-54 (not corrected) | 102 | +0.196 | +0.189 | −0.019 to 0.000 |

Score slopes, for reference (box defense alone has a slope of −0.08 to −0.14 points per 100, which the change does not touch):

| | Defense | Total |
|---|---|---|
| All corrected seasons | +0.489 → −0.023 | +0.492 → −0.021 |
| 1953-54 to 1972-73 | +0.536 → −0.127 | +0.215 → −0.448 |
| 1973-74 to 1995-96 | +0.401 → −0.074 | +0.254 → −0.222 |
| From 1996-97 | +0.531 → +0.039 | +0.718 → +0.226 |

The total slope turns negative in the two earlier periods because the offense slope there is negative (players joining stronger teammates lose volume) and is no longer offset by team-defense credit.

Portability a: 0.1960 → 0.1988 (−0.0075 to +0.0118), same; for the quarter with the largest team term 0.2297 → 0.2246 (−0.0205 to +0.0122), same. Stay-versus-move gap c: 0.2017 → 0.1930 (−0.0179 to +0.0011), same.

Guardrails: d change in absolute jump +0.08 (1962), +0.06 (1972), −0.06 (1995), +0.04 (2012); new start, 1952-53 → 1954-55: −0.86 → −0.81 (n = 44), far inside the normal range for nearby two-season gaps. e 2.33 → 2.34. f 44 → 44. i: signed mean change by decade between −0.01 and +0.01; mean absolute change 0.01 (1940s), 0.54, 1.00 (1960s), 0.78, 0.68, 0.63, 0.64, 0.57, 0.60; seasons at +15 or more move between −0.35 and +0.47 with no trend. j: team term against teammates' defensive strength +0.39 / +0.43 / +0.43 → −0.04 / −0.02 / −0.02; against the player's own box defense +0.10–0.12 → +0.17–0.20 (limit 0.30); defense score against teammates' strength +0.13–0.29 → −0.07 to −0.11. Seasons before 1953-54 move by 0.04 on average (0.47 at most), through the shared window and rescale only.

Every pre-registered condition holds. Sent to review.

**Reviewer's finding: flaw found in the change, and in the test.** Every logged number reproduces.

In the change:
- *1953-54 is not a clean start.* In 1954-55 to 1956-57 teammates' strength does not predict team defense at all (team-level slope −0.16, −0.48 to +0.18, against +0.59 for 1958-62 and +0.58 for 1964-72), so subtracting 0.459 × strength there adds noise. The data point to 1958-59.
- *Before 1973-74 the "defensive strength" of teammates is mostly their previous minutes*: it correlates 0.88 with the minutes part of the defensive box estimate and 0.67 with the rebound part.
- Long-tenure defenders are not penalised (portability for movers in their fourth year or later with a team 0.151 → 0.156).

In the test:
- *The headline is largely mechanical.* Subtracting teammates' **offensive** strength from the team-defense input, at its own fitted size, cuts the same slope from 0.282 to 0.082; the actual change gives 0.061. Removing a variable from the team term lowers its slope on any correlated variable. Cross-fitting only rules out overfitting λ.
- *The independent evidence is null.* The corrected team term predicts a mover's next-season team term no better (0.107 → 0.108) and the destination team's defensive change no better (0.079 → 0.091, −0.014 to +0.037). Portability and the stay-versus-move gap were "same". For the quarter of movers the correction boosts most, portability falls 0.133 → 0.123 (−0.021 to −0.001); post hoc.
- *Guardrail e hid offsetting moves* (1950s 99th percentile 18.8 → 17.1, 1960s 17.8 → 18.9) and *guardrail i omitted spread* (standard deviation of the change 0.88; largest 5.2; largest among seasons at +15 or more, 4.0).
- The new-start comparator of 5.23 is the 1948-49 → 1950-51 merger gap; real neighbours are 0.25 to 2.77. The jump still passes.

**Verdict: rejected.** Two flaws in the change (the start season, and what "defensive strength" measures before 1973-74), and a more basic problem with the evidence: the one result that moved was bound to move, and nothing that was free to stay still got better.

## Final outcome of the teammate-strength review

**No adjustment is adopted. Scores are unchanged.**

What stands:
- The sensitivity is real and holds on held-out seasons: a player's team-defense credit rises with his teammates' strength.
- Three corrections of increasing care were tested; each was rejected on independent review.
- The third review identifies why the question cannot be settled with this data: with roster-level strength, a correction can always remove the measured association, but showing that it makes the score a better measure of the player needs evidence that is free to go either way, and none of the available checks (portability, year-to-year stability across a move, prediction of the next team's defense) moved.

What it would take: lineup or stint data, to compute an adjusted plus-minus as an independent target and to rate teammates by who actually shared the floor.

# Harness addition: the team before-and-after metric

Added to `scripts/reign3_audit.py` at the owner's request, as metric **t**, alongside a, b and c. It is reported by the baseline run, by `compare()` for any change, and by the lockbox report.

- *What it measures.* For players who changed teams between two full seasons (40+ games each, not traded mid-season), the correlation between this season's score, scaled by minutes played, and the new team's change in net rating minus the old team's.
- *Regression to the mean.* Each team's change is taken beyond what its previous rating predicts. Team net rating carries over at 0.67 from one season to the next, so good teams slip and poor teams recover whoever comes or goes, and stars tend to leave good teams. Without this step the metric credits players for that drift.
- *Why it matters.* Team ratings exist from 1950-51. This is the only metric that can judge a change in how seasons before 1996-97 are scored.

Baseline, non-lockbox seasons, shipped engine:

| | t | 95% | Moves |
|---|---|---|---|
| All seasons | +0.192 | +0.122 to +0.254 | 1,186 |
| 1950-51 to 1972-73 | +0.119 | −0.187 to +0.357 | 71 |
| 1973-74 to 1995-96 | +0.159 | +0.034 to +0.289 | 276 |
| From 1996-97 | +0.216 | +0.149 to +0.295 | 839 |

A first look, run on every season without the regression-to-the-mean step, gave +0.23 overall and +0.19 before 1973-74 with an interval that excluded zero. With the step and without the lockbox seasons, the earliest period is positive but not distinguishable from zero on 71 moves. The earlier reading overstated it.

Limits: few players moved between full seasons before free agency, so the early sample will stay small; a move changes more than one player on both teams; and the metric is about as noisy as metric a (interval about 0.13 wide), so only large changes will register.

# Cutover: REIGN 3 becomes the live score (owner decision)

`scripts/reign3_compute.py --apply` now writes REIGN 3 into the season files the site reads.

- `reign`, `reign_off` and `reign_def` in every season row are REIGN 3. The scores they replaced are kept as `reign_v1`, `reign_v1_off` and `reign_v1_def`.
- The 294 seasons stored only as per-team rows after a mid-season trade gained a combined row, so the site lists each player-season once.
- Stretches, career averages, the leaderboard index and the charts payload were rebuilt from the new scores.
- The nightly refresh no longer scores the current season with the old reconstructed formula. It fetches the stats, refreshes the team-rating and on-off inputs where it can, and re-scores every season with REIGN 3.
- `public/data/reign3_model.json` carries the fitted weights and declared constants behind the current scores; the Method page reads it.
- The scores written are identical to the last preview (0 of 28,903 differ by more than 0.01), and applying twice changes nothing.

# Assist and era review

Question from the owner: does REIGN 3 overvalue assists and undervalue scoring volume, and are scores comparable across eras? Harness: `scripts/reign3_assists.py`.

Same rules as the audits above. This section was written and committed before any of its tests was computed.

**Disclosures.**
- The question was prompted by one player's ranking. Before this review began, that player's season scores and a by-decade table of top scores were printed in conversation with the owner. Neither is used below: every test is on a class of players defined by statistics, every threshold is fixed here, and no individual's score is read again until the decisions are final.
- The lockbox (start years ending in 3 or 7) has been opened twice. It is the holdout again, and **this is its third use**. All fitting and exploring is on the other seasons.
- No positions exist in the data from 1973-74 on. Where a test calls for position groups, three role groups are used instead, by thirds of (assist z minus defensive-rebound z) within the sample: playmakers, wings, bigs.

**What a linear fit can and cannot show.** The weights are a minutes-weighted regression of net on-off on the z-scores. In the fitting sample the residual is uncorrelated with every input by construction, so "the assist weight is too high on average, by the on-off standard" cannot be found by looking at residuals against assists. Tests A and B can find a wrong *shape* (flattening at the top, an interaction with scoring). Tests C, D and W ask whether the on-off standard itself agrees with other evidence: stability, team totals, and what happens to teams when players move.

**Definitions used throughout.**
- *Sample S*: regular seasons 1996-97 to 2024-25, non-lockbox, on-off minutes of 1,500 or more, every input present.
- *Out-of-sample box estimate*: intercept plus weighted z-scores, with weights fitted on even seasons and applied to odd, and the reverse, so every season in S is predicted by weights that did not see it. Residual = measured on-off minus this.
- *High-assist, low-scoring cell* (HA-LS): top fifth of assist z and below the median of scoring z, within S. *Mirror cell* (LA-HS): below-median assist z and top fifth of scoring z.
- Intervals: season-clustered bootstrap, 400 resamples, 95%, paired where two things are compared.

## Hypotheses and tests (pre-registered)

**A. Calibration by level.** Minutes-weighted mean residual in fifths of assist z, in fifths of scoring z, in fifths of steal z, and in the HA-LS and LA-HS cells. *Supports "overvalued"* if the top assist fifth or the HA-LS cell has a negative mean residual whose interval excludes zero. *Supports "scoring undervalued"* if the top scoring fifth or the LA-HS cell is positive with an interval excluding zero.

**B. Shape.** Three added terms, each fitted with a free sign: B1 a hinge on assists, max(assist z − 1, 0); B2 the product assist z × scoring z; F1 a hinge on steals, max(steal z − 1, 0). *Gate:* a term goes to the scorecard only if the interval of its coefficient (season-clustered bootstrap of the fit on S) excludes zero.

**C. Stability.** Weights refitted on 1996-2004, 2005-2014 and 2015-2024; within each role group; and over 400 season-clustered resamples. Reported: the interval of the assist, scoring-volume, efficiency, steal and minutes weights, the ratio of assist to scoring weight, and the bootstrap correlations among the assist, scoring and minutes weights. No decision rests on C alone.

**W. Team totals as a second opinion (candidate W1).** `calibrate_team` already estimates each stat's worth from team offensive and defensive ratings, 1977-78 on. It does not depend on who a player's substitute is. Reported: its weights beside the on-off weights. Candidate W1 = the mean of the two sets of weights. No gate; it goes to the scorecard.

**D. Transfer to earlier eras, by what teams do when players move.** Movers as in metric t. For each, y = the new team's change in net rating minus the old team's, each beyond what its previous rating predicts.
- D1, groups: among movers, HA-LS and LA-HS are redefined on movers of that period (top third of assist z and below-median scoring z; the reverse). Fit y on score × minutes share over all movers of the period; report each group's mean residual and the difference. *Supports "overvalued"* if HA-LS minus LA-HS is negative with an interval excluding zero.
- D2, components: fit y on three regressors, each × minutes share: the assist part of the box estimate (weight × z), the scoring part (volume plus efficiency), and everything else in the score. If the score credits each part correctly the three coefficients are equal. Reported: the coefficients and the difference assist minus scoring, with intervals. *Supports "overvalued"* if that difference is negative with an interval excluding zero. From 1973-74 a steal part is split out as well (test F).
- Periods: 1973-74 to 1995-96, and 1996-97 on, separately. Before 1973-74 the sample is too small (71 moves) and is reported for D2 only as a description.

**E. Dependence on teammates.**
- E1: among team-changers in non-lockbox seasons with 1,000+ minutes in the second season, the slope of the change in assist z on the change in teammates' shooting (minutes-weighted true shooting of the other players on the roster, relative to league, leaving him out).
- E2: within the top fifth of assist z in S, the difference in mean residual between players whose roster includes an elite scorer (a teammate with scoring z of 1.5 or more and 1,500+ minutes) and those whose roster does not. *Gate for candidate E-c* (a control for teammate shooting inside the assist term): E2's interval excludes zero on the negative side.

**F. Steals.** A, B (F1) and D2 as above.

**G. Scorekeeping before 1996-97.** Team assists per made field goal, from summed player rows, by season: the league level, and the spread between teams within a season. Scorekeeper generosity varies by arena, so it widens the between-team spread. Implied trust f = (between-team SD in 1996-2024) / (between-team SD in 1984-1995), capped at 1. *Gate for candidate G1* (replace 0.92 with f for 1984-1995, same anchor years): |f − 0.92| > 0.03. Stated limit: style differences between teams also widen the spread, so f is a lower bound on trust, not an estimate of it.

**H. Era comparability.**
- H1, describe: by season, the score of the 1st, 5th, 20th and median qualified player, counts at +15 and +20, the number qualified, and the offense/defense split of the top five.
- H2, league size: resample each season down to the smallest decade's average pool size 500 times and compare the top score and 5th score by decade at equal pool size; and the 99th percentile by decade. Reported: the share of the rise in the top score from the 1950s-60s to the 2010s-20s that disappears at equal pool size.
- H3, inputs: skew and 99th percentile of each stat's z by decade; and for each season's top five, each input's weighted contribution, by decade.
- H4, outcomes: (i) 1996 on, in S: regress on-off on the score computed without the on-off adjustment, with a separate slope and level for 1996-2004, 2005-2014, 2015-2024; and the mean residual of each season's top 20 by period. (ii) movers: the slope of y on score × minutes share for 1973-1995 and 1996 on. *Supports "inflated in an era"* if that era's slope, or its top-20 residual, is below the others with an interval of the difference excluding zero.
- Candidates: Ha, standardize each window by median and 99th percentile instead of mean and SD; Hb, scale each season's deviations from its median by g(N0)/g(N), where g(n) is the expected maximum of n standard normals, N the season's qualified pool and N0 the smallest decade's; Hc, cap the efficiency z at ±3 instead of ±5. *Gate for Ha and Hb:* H4 supports "inflated in an era". Hc has no gate.
- Stated in advance: Ha and Hb do not change the order of players within a season, so metrics b and c cannot see them at all and a and t only slightly. If H4 does not support inflation they are rejected without a scorecard run. Level top scores across eras are not a goal.

## Decision rule

A candidate that passes its gate (or has none) is scored on non-lockbox seasons against the current engine with `reign3_audit.compare`. It is **adopted** only if at least one of a, b, c, t is better with an interval excluding zero, none is worse with an interval excluding zero, and the guardrails hold; and then only if the same comparison on the lockbox shows no metric worse. Everything else is rejected. Ten candidates are named here (B1, B2, F1, W1, E-c, G1, Ha, Hb, Hc, and B1 with B2 together if both pass), so one false "better" at the 95% level is likely by chance; a single marginal pass will be reported as such.

MVP voting is not used in any test or decision. It is reported once, after the decisions, as a side reading.

Nothing in this review changes the live scores.

## Round 1: results on non-lockbox seasons

Run: `python3 scripts/reign3_assists.py diag`, then `cand`. Numbers below are after the corrections in the next section.

**A. Calibration by level** (4,024 player-seasons; residual = measured on-off minus the out-of-sample box estimate, points per 100; two intervals, seasons resampled and players resampled):

| Group | Residual | Seasons | Players |
|---|---|---|---|
| Top fifth of assists | −0.31 | −0.56 to −0.01 | −0.74 to +0.08 |
| Top fifth of scoring | +0.28 | +0.08 to +0.50 | −0.11 to +0.67 |
| Top fifth of steals | +0.16 | −0.17 to +0.48 | −0.28 to +0.55 |
| High assists, low scoring (335 rows, 144 players) | −0.59 | −1.15 to −0.06 | −1.23 to +0.05 |
| Low assists, high scoring (237 rows, 108 players) | −0.20 | −0.78 to +0.36 | −0.98 to +0.61 |

The high-assist, low-scoring group is over-predicted by about 0.6 points per 100. The interval excludes zero when seasons are resampled and just fails to when players are.

**B. Shape.** Assist hinge +0.10 (−0.53 to +0.75): no flattening at the top. Steal hinge +0.02: none. Assist × scoring interaction **+0.33 (seasons +0.17 to +0.50; players +0.14 to +0.54): gate passes.** Assists are worth more from players who also score, and less from those who do not.

**C. Stability.** Assist weight 1.37 (1.23 to 1.52); scoring volume 0.49 (0.33 to 0.64); efficiency 1.44 (1.32 to 1.60); steals 1.05 (0.92 to 1.18). Ratio of assist to scoring-volume weight 2.8 (2.1 to 4.3). By period the assist weight is 1.33, 1.61, 1.35 and scoring volume 0.58, 0.59, 0.32. By role: among playmakers assists 1.36 and scoring 0.82; among bigs assists 2.26 and scoring 0.14. The estimates of the assist and scoring weights are nearly uncorrelated (+0.10); scoring and minutes trade off (−0.62).

**W. Team totals.** Fitted on team ratings, assists are worth 0.23 and scoring volume 0.49 (ratio 0.5, against 2.8 from on-off); the same fit puts defensive rebounds at 2.34 and offensive rebounds at 1.41. The two methods disagree sharply on assists and rebounds.

**D. Movers.** 1973-1995 (276 moves): assist part +0.20 (−0.13 to +0.59), scoring part +0.34 (+0.03 to +0.68), difference −0.14 (−0.59 to +0.42). From 1996 (839 moves): +0.46 and +0.44, difference +0.02 (−0.28 to +0.48). Group contrast, high-assist minus high-scoring movers: −0.32 (−2.06 to +1.76) and −0.58 (−1.68 to +0.49). No difference is distinguishable from zero in either period.

**E. Teammates.** With teammates who shoot one SD better, a player's assist z falls by 0.07 (−0.10 to −0.04); it does not rise. Within the top fifth of assists, the residual with an elite scorer on the roster minus without: +0.24 (−0.54 to +1.03). Gate fails.

**F. Steals.** No miscalibration at any level, no hinge, and the steal part predicts team change like the rest.

**G. Scorekeeping.** Between-team spread of assists per made basket: 0.0457 in 1984-1995, 0.0470 in 1996-2024. Ratio 1.03 (0.90 to 1.19). Teams differed no more before 1996-97 than after, so this evidence gives no sign of extra scorekeeper noise; implied trust 1.00. Gate passes on the point estimate (it differs from 0.92), in the direction of *more* trust.

**H. Eras.**
- H1/H2: the top score averages about 19 in the 1950s and 1960s and 23 in the 2010s and 2020s. Drawn down to the same pool size (67 players), the rise of +4.5 becomes −0.2: all of it is pool size. The 99th percentile is flat by decade (16.3 to 17.7).
- H3: the top five's offense rises after 2010 through efficiency (2.2 to 2.4 points per 100 in 1970-2009, 2.7 to 3.1 after) and assists. The efficiency z itself has not grown a longer tail (99th percentile 2.4 to 2.5 throughout): the best players now combine several strengths more than they out-shoot the league by more.
- H4: on-off per score point is 0.56, 0.54, 0.49 in the three periods; 2015-2024 minus 1996-2004 is −0.06 (−0.17 to +0.00). Top-20 residual +0.69, +0.64, −0.21; no difference excludes zero. Movers: 0.14 per point in 1973-1995, 0.22 from 1996; difference +0.08 (−0.07 to +0.26). Gate fails: no era is shown to be inflated.

**Scorecard** (against the current engine; difference, 95%):

| Candidate | a | b | c | t | Verdict |
|---|---|---|---|---|---|
| B2, assist × scoring | +0.000 (−0.007, +0.007) | +0.004 (−0.002, +0.009) | +0.001 (−0.007, +0.009) | −0.001 (−0.009, +0.005) | **rejected**: nothing better |
| W1, mean of on-off and team weights | −0.041 worse | −0.053 worse | +0.025 better | −0.010 same | **rejected**: two worse. The gain on c is close to built in, since c and the team fit share a target |
| G1, assist trust 1.00 for 1984-1995 | 0 | 0 | 0 | −0.000 | **rejected**: no metric can see it |
| Hc, efficiency capped at ±3 | 0 | −0.0002 worse | +0.000 | 0 | **rejected**: nothing better |
| B1, F1, E-c, Ha, Hb | | | | | **rejected** at their gates |

### Correction 6 (the harness, from the independent review)

A fresh reviewer was given the code and outputs, not conclusions. It found no leakage of consequence (rerunning with lockbox seasons deleted before standardizing moved weights by 0.012 at most and changed no reading) and confirmed the residuals, cells, movers and engine patches. What it found, and what was done:

1. *Test A's stars rested on resampling seasons only.* The cells hold the same players year after year. Resampling players instead, every starred reading in A lost its star. Both intervals are now reported and a reading counts only if both exclude zero.
2. *Residuals in A were not centred.* The intercept is fitted on the 500-minute sample and read on the 1,500-minute sample, leaving a mean of −0.08. Now centred inside each resample.
3. *B was fitted on the wrong sample* (500+ minutes instead of S). Refitted on S; gates unchanged.
4. *H4(ii) used three bands* where two were registered. Now two.
5. *G dropped the whole 1998-99 season* and some teams elsewhere through an absolute cut-off, and gave no interval. With a relative cut-off the ratio is 1.03, not 0.975.
6. *G1 changed every season before 1984-85 as well.* Now 1984-85 to 1995-96 only, as registered.
7. *H2's reference pool* was a decade average, so nine early seasons were not drawn down. Now the smallest season.
8. *My own bug, found before the review:* the first W1 run had no roster stints attached, so the team fit was empty and the weights printed were wrong. It now refuses to run without them.

Also noted by the reviewer and accepted as limits: with 7 to 14 seasons in a period, cluster bootstraps under-cover, so borderline intervals should not be leaned on; "steal minus everything else" in D2 compares across the offense/defense rescale and is exact only from 1996; one unregistered reading (scoring z in E1) was printed and is not used. Of 68 intervals in the diagnostics, two are registered decision readings: the high-assist, low-scoring cell and the interaction gate.

## Lockbox (third use, opened once)

`python3 scripts/reign3_assists.py lockbox`. No candidate reached the lockbox, so this is replication of the readings only. From 1996 the lockbox holds six seasons, two per period: its season intervals are too narrow to trust, and the player intervals are the ones to read.

| Reading | Non-lockbox | Lockbox |
|---|---|---|
| High assists, low scoring: residual | −0.59 (players −1.23 to +0.05) | −0.68 (players −1.63 to +0.12) |
| Low assists, high scoring: residual | −0.20 (−0.98 to +0.61) | +0.52 (−0.73 to +1.78) |
| Assist × scoring coefficient | +0.33 (players +0.14 to +0.54) | +0.29 (players −0.00 to +0.63) |
| Movers from 1996, assist minus scoring part | +0.02 (−0.28 to +0.48) | −0.20 (−0.81 to +0.22) |
| Movers 1973-1995, assist minus scoring part | −0.14 (−0.59 to +0.42) | +0.53 (−0.16 to +1.22) |
| Top assist fifth, elite scorer on roster minus not | +0.24 (−0.54 to +1.03) | −0.97 |
| On-off per score point, 2015-2024 minus 1996-2004 | −0.06 (−0.17 to +0.00) | −0.09 |
| Top-20 residual, 2015-2024 | −0.21 (−1.39 to +0.50) | −1.21 |
| Rise in top score explained by pool size | all of it | 85% |

The over-prediction of high-assist, low-scoring players and the interaction both reappear at the same size. Neither interval, read by players, excludes zero on the lockbox alone. The teammate reading (E2) flips sign between the two halves and is noise. The era readings lean the same way in both halves (recent top scores predicting slightly less on-off) without reaching the registered bar.

## Outcome of the assist and era review

**No change is adopted. Scores are unchanged.**

*Are assists overvalued?*
- Not across the board by any test available here. The assist weight is stable across periods and resamples, there is no flattening at the top, and when players change teams the assist part of a score predicts the team's change as well as the scoring part does, in both 1973-1995 and from 1996. That last test has wide intervals and would miss a moderate error.
- For one class, probably yes, modestly. Players in the top fifth for assists and below the median for scoring have on-off about 0.6 points per 100 lower than their box estimate predicts, and the fit supports an interaction: assists count for more from players who also score. Both appear at the same size in held-out seasons. On the score scale 0.6 points per 100 is roughly one REIGN point.
- Adding that interaction to the engine improved none of the four scorecard metrics measurably (the largest gain was +0.004 in out-of-sample on-off correlation). Under the rule it is rejected. It is the one near-miss, and it is one of ten candidates, so it should be read as a lead and not a finding.
- The team-rating method gives assists a sixth of the on-off weight. It also gives rebounds four times theirs, and using it made scores predict on-off and portability worse. The two methods' disagreement is real and unexplained; this review cannot say which is right about assists.

*Is scoring volume undervalued?* No evidence of it. The scoring-volume weight is small but stable (0.33 to 0.64), efficiency carries most of scoring's credit, and the high-scoring, low-assist group is not under-predicted.

*Steals:* no sign of overvaluing at any level.

*Pre-1997 assist trust:* the spread of assists per made basket between teams was no wider before 1996-97 than after. That gives no support for the 0.92 factor and would suggest 1.00, but no metric can tell the two apart, so the owner's setting stands.

*Eras:* the higher top scores of recent decades are a pool-size effect: the best of 340 sits further out than the best of 70. At equal pool size the top score is level from the 1950s on, and the 99th percentile is flat. Whether a larger league should produce higher top scores is a definitional choice, not something the data settles. There is a weak, consistent sign that the very top scores since 2015 predict slightly less on-off than earlier ones; it does not reach the bar.

*What cannot be tested with this data:*
- Anything about assists before 1973-74 beyond description (71 moves, no on-off).
- Whether on-off itself is biased for playmakers. A point guard's on-off compares him with his backup; the audit's round 3 could not correct that, and lineup data would be needed.
- Home-and-away assist splits, the standard test for scorekeeper generosity.
- Positions from 1973-74; role groups stood in for them.

*MVP voting* was not computed. With no change adopted there is nothing to compare, and it was never a target.

*Movers:* none, since nothing was adopted. The effect of the rejected interaction on individual players was not looked at.

# Scorekeeper check against team offence (owner request)

The owner's concern: home scorekeepers in the 1980s and 1990s credited extra
assists, steals, blocks and rebounds, most of all to stars. The engine already
discounts those stats league-wide (`RELIABILITY`). This check asks whether the
data support a different discount. Team offensive and defensive ratings come
from points and possessions, which a scorekeeper cannot pad, so they are the
yardstick.

## Pre-registration (written before any of this was computed)

Rules carried over from the assist and era review: no player is named or
looked up; MVP voting is not used; season-clustered bootstrap, 400 resamples;
tests are run on non-lockbox seasons, then read once on the lockbox (start
years ending in 3 or 7; this is its fourth use, and the early era has only
1977, 1983, 1987 and 1993 in it, so the lockbox can confirm a sign and little
more); an independent reviewer checks the code and the readings; live scores
are not changed.

Unit: a team-season. For each stat, the roster's minutes-weighted mean of the
players' league-relative values, times five, with the reliability discount
removed (z divided by the trust in force), so the test measures the stat as
recorded. Teams with under 80% of the season's largest minute total are
dropped. Targets: team offensive rating minus the league mean; league mean
minus team defensive rating. Eras: early = seasons starting 1977 to 1995
(offence) or 1973 to 1995 (defence); late = 1996 on.

- **T1, assists.** Regress relative offensive rating on team scoring,
  efficiency, assists, turnovers and offensive rebounds, each with its own
  early and late coefficient. Reading: early assist coefficient divided by
  late, and early minus late. Padding predicts a ratio below 1. Control: the
  same early-minus-late difference for the other four stats. If they all fall
  together the cause is not assist padding.
- **T2, steals, blocks, defensive rebounds.** The same on relative defensive
  rating with steals, blocks and defensive rebounds.
- **T3, the top passer.** Split each team's assist term into the share from
  its highest-assist player (at least 1,500 minutes) and the rest. Reading:
  (top coefficient minus rest coefficient) in the early era, minus the same in
  the late era. Padding aimed at stars predicts a negative value.
- **T4, add-up.** Regress relative offensive rating on the team's
  minutes-weighted sum of live REIGN offence scores, by era. Reading: early
  slope minus late slope. Scores inflated by padded stats predict a lower
  early slope.

Known limits, stated now. Team assist totals vary much less than player
totals, so T1 is noisy. A team-level test cannot say which player was padded;
a null result does not clear any individual. The assist coefficient from team
ratings is already known to be far below the on-off one in every era
(test W), so only the early-to-late comparison is read here, not the level.

Decision. The scorecard is built on on-off data from 1996-97 on and cannot
see a change to trust before then (candidate G1 showed this). So this check
does not adopt anything. It reports, for assists and for steals and blocks, a
measured early-to-late ratio with its interval. If an interval excludes 1 on
the non-lockbox seasons and the lockbox has the same sign, the ratio (held
between 0.5 and 1.0) is put to the owner as a candidate trust value, with the
scorecard run on it to confirm nothing measurable gets worse. Otherwise the
finding is "no evidence for a different discount" and nothing is proposed.

## Results (non-lockbox, then lockbox; fourth lockbox use)

`python3 scripts/reign3_scorekeeping.py` and `... lockbox`. Intervals are
season-clustered, 400 resamples.

| Reading | Non-lockbox | Lockbox |
|---|---|---|
| T1 assist coefficient, early / late | +0.22 / +0.20 | +0.69 / -0.08 |
| T1 assists, early minus late | +0.02 [-0.23, +0.28] | +0.77 [-0.03, +1.32] |
| T1 assists, early / late ratio | 1.09 [0.19, 3.95] | not usable (late near zero) |
| T1 controls, early minus late | none excludes zero | none excludes zero |
| T2 steals, early / late ratio | 0.82 [0.58, 1.15] | 1.20 [0.53, 2.06] |
| T2 blocks, early / late ratio | 1.93 [0.63, 15.6] | not usable |
| T3 early gap minus late gap | +0.15 [-0.11, +0.38] | -0.06 [-0.26, +0.39] |
| T4 slope, early minus late | +0.01 [-0.01, +0.04] | +0.01 [-0.04, +0.06] |

No interval excludes the no-difference value. By the registered rule nothing
is proposed.

## Independent review: the check has no power

A fresh reviewer reran the script and injected padding into the early-era
assists to see whether the tests would notice.

| Injected padding (share of home assists) | T1 ratio | T3 | T4 |
|---|---|---|---|
| none | 1.09 | +0.153 | +0.014 |
| 5-15%, varying by franchise | 0.87 | +0.155 | +0.013 |
| 0-30%, varying by franchise | 0.62 | +0.156 | +0.011 |
| 30%, top passer only | 0.97 | +0.111 | +0.017 |
| interval as run | [0.19, 3.95] | [-0.11, +0.38] | [-0.01, +0.04] |

Every scenario sits inside the as-run interval. The reasons:

1. Once scoring, efficiency, turnovers and offensive rebounds are in, team
   assists add 0.2 points of R-squared. There is almost nothing for padding to
   weaken.
2. Each stat is measured against the league of its own seasons, so padding
   that every arena did equally cancels before the test starts. Only
   differences between teams could show, and only as a weaker coefficient.
3. T4 is driven by efficiency, scoring and turnovers, which reproduce team
   offence almost mechanically. It cannot see assists.

Other findings, not fixed because they do not change the outcome:

- From 2013-14 on, traded players are credited to one team for the whole
  season, which also makes the 80% minutes filter drop 29 late team-seasons.
  With this repaired the late assist coefficient falls to about +0.10 and its
  interval covers zero, so the early / late ratio is not a usable number.
- Regressors are not centred within season. Centred, the assist coefficients
  are +0.14 early and +0.15 late.
- The ratio of two regression coefficients is not a trust value, and the
  assist coefficient varies as much inside each era (+0.38 for 1977-84, +0.09
  for 1985-95, -0.02 for 1996-2004, +0.39 for 2015-24) as between them. The
  registered plan to offer the ratio as a trust value is withdrawn.
- T2's late era starts in 1996 while steal and block trust is below 1 until
  2001; the cap on extreme values is not undone for 29 block and 3 steal
  seasons; T3 chose the top passer by rate where the text implies total.
- T4 used scores fitted on non-lockbox seasons, not the live ones.
- With 15 early seasons (4 on the lockbox) the intervals are too narrow.

## Outcome of the scorekeeper check

**Nothing proposed; scores unchanged.** The check is uninformative, not
reassuring: it would give the same reading with 5 to 30% of home assists
invented. It does not show that the current discounts are right and it clears
no individual. Steals lean the owner's way (0.82) without excluding 1.
Measuring scorekeeper padding needs each player's home and away splits for
1973-74 to 1995-96, which are not in the repository.
