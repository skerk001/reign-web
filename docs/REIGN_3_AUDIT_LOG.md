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
