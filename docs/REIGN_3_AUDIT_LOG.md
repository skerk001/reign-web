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
