# REIGN 3: computation report

Built from raw statistics only, by `scripts/reign3_compute.py`. Nothing here is fitted to earlier REIGN scores, and no ranking was used as a constraint. **REIGN 3 is the score the site shows**; the score it replaced is kept in the season files as `reign_v1`.

This version follows the audit recorded in [`REIGN_3_AUDIT_LOG.md`](REIGN_3_AUDIT_LOG.md): assists before 1996-97 are now shrunk for scorekeeper reliability, and seasons split by a mid-season trade are scored as one season. Four further changes were tested against a pre-declared scorecard and rejected.

Three owner decisions made after the audit are also in: assist trust before 1996-97 set to 0.92, rebound trust before 1973-74 lowered to 0.70–0.80, and rebounds before 1973-74 measured against players at the same listed position, at full strength through 1967-68 and fading out by 1973-74.

## Weights

Fitted once, on 9,612 regular seasons from 1996-97 to 2024-25: a minutes-weighted regression of net on-off per 100 possessions on league-relative z-scores. Units are points per 100 possessions per standard deviation.

| Component | What it is | Weight |
|---|---|---|
| OFF | Points per 36 minutes | +0.46 |
| OFF | Points added over a league-average shooter, per 36 | +1.42 |
| OFF | Assists per 36 | +1.36 |
| OFF | Turnovers per 36 (from 1977-78) | -1.22 |
| OFF | Offensive rebounds per 36 (from 1973-74) | +0.23 |
| DEF | Steals per 36 (from 1973-74) | +1.07 |
| DEF | Blocks per 36 (from 1973-74) | +0.72 |
| DEF | Defensive rebounds per 36 (total rebounds 1950-51 to 1972-73) | +0.56 |
| Both | Minutes a game (60% to OFF, 40% to DEF) | +1.26 |

Team defense supplies 30% of DEF spread from 1973-74 and 50% before. Measured on-off earns half weight at 20,000 minutes (about 9% for a 2,000-minute season): the part of on-off the box score misses carries to the next season at 0.24 for players who stay (2,575 pairs) but only 0.10 for players who change teams (971 pairs), so most of it is team context. Offense is declared to carry 60% of the spread in scores and defense 40%.

## Checks

### 1. No cliffs at era boundaries

Average change in score for the same players between consecutive seasons. "Normal" is the largest change in the eight surrounding years.

| Seasons | REIGN 3 | normal | previous REIGN | normal |
|---|---|---|---|---|
| 1962-63 to 1963-64 | -1.19 | ±1.24 | -3.19 | ±1.00 |
| 1972-73 to 1973-74 | +0.25 | ±1.11 | +1.41 | ±2.09 |
| 1995-96 to 1996-97 | -0.27 | ±0.83 | -0.32 | ±0.36 |
| 2012-13 to 2013-14 | +0.15 | ±0.92 | +0.74 | ±0.43 |

### 2. The scale holds across decades (qualified regular seasons)

| Decade | REIGN 3 mean | 99th pct | best | seasons at +20 | previous mean | 99th pct | best | at +20 |
|---|---|---|---|---|---|---|---|---|
| 1940s | +1.9 | 16.6 | 27.0 | 2 | +1.0 | 10.1 | 16.1 | 0 |
| 1950s | +2.3 | 17.3 | 27.9 | 3 | +3.6 | 14.3 | 20.0 | 0 |
| 1960s | +2.4 | 18.4 | 24.4 | 6 | +3.2 | 15.8 | 18.2 | 0 |
| 1970s | +2.4 | 17.9 | 23.9 | 8 | +2.9 | 14.4 | 20.3 | 2 |
| 1980s | +2.4 | 17.3 | 23.8 | 5 | +2.6 | 17.7 | 26.6 | 15 |
| 1990s | +2.4 | 17.2 | 24.5 | 11 | +2.5 | 18.2 | 25.9 | 11 |
| 2000s | +2.4 | 17.1 | 26.1 | 7 | +2.6 | 18.5 | 26.5 | 16 |
| 2010s | +2.3 | 18.4 | 28.8 | 21 | +2.7 | 18.6 | 27.7 | 20 |
| 2020s | +2.4 | 17.1 | 25.7 | 9 | +3.0 | 15.6 | 24.7 | 7 |

### 3. Agreement with MVP voting

MVP votes were never used to build the model. Players with 40 or more games; "rank correlation" is among players who received votes.

| Metric | Seasons | MVP ranked first | MVP in top 3 | Median rank of MVP | Rank correlation with votes |
|---|---|---|---|---|---|
| REIGN 3 | 70 | 51% | 76% | 1 | 0.56 |
| Previous REIGN | 70 | 49% | 77% | 2 | 0.61 |
| BPM (1973-74 on) | 52 | 52% | 81% | 1 | 0.60 |
| Win Shares | 70 | 53% | 77% | 1 | 0.62 |

### 4. Out of sample

Weights fitted on even-numbered seasons only, then used to predict measured on-off in odd-numbered seasons (2,535 seasons of 1,500+ minutes): rank correlation **0.47**. BPM on the same seasons: 0.44.

### 5. Sensitivity

Each declared number moved on its own. "Top 50 kept" counts how many of the 50 best seasons stay in the top 50.

| Change | Top 50 kept | Rank correlation, all seasons | Best season |
|---|---|---|---|
| scor weight x0.75 | 48 | 1.000 | Stephen Curry 2015-16 |
| scor weight x1.25 | 48 | 1.000 | Stephen Curry 2015-16 |
| eff weight x0.75 | 46 | 0.997 | Stephen Curry 2015-16 |
| eff weight x1.25 | 47 | 0.998 | Stephen Curry 2015-16 |
| ast weight x0.75 | 44 | 0.995 | George Mikan 1950-51 |
| ast weight x1.25 | 45 | 0.996 | Stephen Curry 2015-16 |
| tov weight x0.75 | 46 | 0.996 | Stephen Curry 2015-16 |
| tov weight x1.25 | 48 | 0.997 | George Mikan 1950-51 |
| oreb weight x0.75 | 48 | 1.000 | Stephen Curry 2015-16 |
| oreb weight x1.25 | 50 | 1.000 | Stephen Curry 2015-16 |
| stl weight x0.75 | 46 | 0.998 | Stephen Curry 2015-16 |
| stl weight x1.25 | 46 | 0.998 | Stephen Curry 2015-16 |
| blk weight x0.75 | 47 | 0.999 | Stephen Curry 2015-16 |
| blk weight x1.25 | 48 | 0.999 | Stephen Curry 2015-16 |
| dreb weight x0.75 | 46 | 0.999 | Stephen Curry 2015-16 |
| dreb weight x1.25 | 48 | 0.999 | Stephen Curry 2015-16 |
| min weight x0.75 | 48 | 0.997 | Stephen Curry 2015-16 |
| min weight x1.25 | 48 | 0.998 | Stephen Curry 2015-16 |
| team defense share 0.15 | 46 | 0.995 | Stephen Curry 2015-16 |
| team defense share 0.45 | 47 | 0.997 | Stephen Curry 2015-16 |
| offense share of spread 0.5 | 48 | 0.998 | Stephen Curry 2015-16 |
| offense share of spread 0.7 | 45 | 0.998 | Stephen Curry 2015-16 |
| no on-off nudge | 44 | 0.996 | George Mikan 1950-51 |
| on-off half-weight at 10000 min | 45 | 0.997 | Stephen Curry 2015-16 |
| on-off half-weight at 40000 min | 47 | 0.999 | Stephen Curry 2015-16 |
| no scorekeeper shrinkage | 48 | 0.999 | Stephen Curry 2015-16 |

Largest gains if scorekeeper shrinkage is switched off: Slick Watts 1973-74 (+1.5), Quinn Buckner 1976-77 (+1.5), Slick Watts 1974-75 (+1.5), Johnny Moore 1983-84 (+1.4), Eddie Jordan 1977-78 (+1.4).

## Known limits

- **On-off compares a player with his own backup.** Skills a backup also supplies are undervalued, offensive rebounding most of all. MVP winners the model ranks tenth or lower among 40-game players: Wes Unseld 1968-69 (13th, behind Walt Frazier); Moses Malone 1978-79 (49th, behind Kareem Abdul-Jabbar); Moses Malone 1981-82 (17th, behind Magic Johnson); Allen Iverson 2000-01 (12th, behind Shawn Marion); Steve Nash 2004-05 (12th, behind Tim Duncan); Steve Nash 2005-06 (14th, behind Kevin Garnett); Derrick Rose 2010-11 (12th, behind Chris Paul); Russell Westbrook 2016-17 (15th, behind Kevin Durant).
- **An alternative was tested and rejected.** Averaging the weights with a team-level fit (1,293 team-seasons; it values offensive rebounds at +1.42 and defensive rebounds at +2.36) lifts the worst MVP rank from 49 to 31, but MVP-ranked-first moves only from 51% to 53%, rank correlation with votes goes from 0.56 to 0.53, and prediction of on-off falls from 0.48 to 0.41. The simpler model was kept.
- **Before 1973-74 defense is mostly inferred** from rebounds, minutes and team defense, and before 1950-51 from minutes and team results alone. Those DEF scores separate players less than later ones.
- **The offense/defense split of the on-off adjustment is a rule, not a measurement.** Net on-off does not say which end a difference came from.
- **No discount for league depth**, by decision: a score is dominance over the league of its day.
- **Playoff runs are small samples.** Boards here require eight games.

## Results

Rank correlation with the previous REIGN over all qualified regular seasons: **0.87**.

### Top 25 regular seasons

| # | Player | Season | REIGN 3 | Off | Def | Previous |
|---|---|---|---|---|---|---|
| 1 | Stephen Curry | 2015-16 | **+28.8** | +20.6 | +8.2 | +26.6 |
| 2 | George Mikan | 1950-51 | **+27.9** | +16.3 | +11.6 | +20.0 |
| 3 | George Mikan | 1948-49 | **+27.0** | +21.1 | +5.8 | +15.3 |
| 4 | Chris Paul | 2008-09 | **+26.1** | +16.0 | +10.2 | +24.2 |
| 5 | LeBron James | 2008-09 | **+25.9** | +14.1 | +11.8 | +26.5 |
| 6 | Shai Gilgeous-Alexander | 2025-26 | **+25.7** | +17.3 | +8.4 | +22.3 |
| 7 | Stephen Curry | 2014-15 | **+25.2** | +16.5 | +8.8 | +23.2 |
| 8 | LeBron James | 2012-13 | **+25.1** | +17.3 | +7.9 | +27.7 |
| 9 | Nikola Jokić | 2023-24 | **+25.0** | +16.3 | +8.7 | +21.8 |
| 10 | Kevin Durant | 2016-17 | **+25.0** | +15.1 | +9.9 | +17.7 |
| 11 | Nikola Jokić | 2022-23 | **+24.9** | +18.2 | +6.7 | +19.7 |
| 12 | Nikola Jokić | 2024-25 | **+24.7** | +18.3 | +6.4 | +24.4 |
| 13 | Shai Gilgeous-Alexander | 2024-25 | **+24.5** | +14.3 | +10.2 | +24.7 |
| 14 | David Robinson | 1991-92 | **+24.5** | +7.7 | +16.8 | +19.8 |
| 15 | Wilt Chamberlain | 1967-68 | **+24.4** | +10.8 | +13.6 | +18.2 |
| 16 | LeBron James | 2009-10 | **+24.0** | +15.1 | +8.9 | +25.6 |
| 17 | Kareem Abdul-Jabbar | 1971-72 | **+23.9** | +13.2 | +10.7 | +15.6 |
| 18 | Michael Jordan | 1987-88 | **+23.8** | +12.8 | +10.9 | +26.6 |
| 19 | John Stockton | 1987-88 | **+23.6** | +13.0 | +10.6 | +17.7 |
| 20 | John Stockton | 1988-89 | **+23.4** | +11.0 | +12.4 | +18.7 |
| 21 | Chris Paul | 2007-08 | **+23.2** | +14.4 | +8.9 | +21.9 |
| 22 | Chris Paul | 2013-14 | **+23.1** | +15.2 | +7.9 | +20.5 |
| 23 | Stephen Curry | 2016-17 | **+23.1** | +14.4 | +8.7 | +19.9 |
| 24 | Michael Jordan | 1990-91 | **+23.1** | +13.6 | +9.6 | +25.9 |
| 25 | Kawhi Leonard | 2015-16 | **+22.9** | +10.9 | +12.1 | +20.0 |

### Best season per player, top 10 by era

**Pioneer** (1946–1962)

| # | Player | Season | REIGN 3 | Off | Def | Previous |
|---|---|---|---|---|---|---|
| 1 | George Mikan | 1950-51 | **+27.9** | +16.3 | +11.6 | +20.0 |
| 2 | Andy Phillip | 1950-51 | **+20.8** | +11.0 | +9.8 | +11.1 |
| 3 | Bob Cousy | 1956-57 | **+20.0** | +9.8 | +10.2 | +15.1 |
| 4 | Bob Davies | 1948-49 | **+19.6** | +14.2 | +5.4 | +7.8 |
| 5 | Vern Mikkelsen | 1951-52 | **+19.2** | +6.8 | +12.3 | +11.4 |
| 6 | Alex Groza | 1949-50 | **+19.1** | +15.9 | +3.2 | +11.5 |
| 7 | Bill Russell | 1961-62 | **+19.0** | +4.2 | +14.8 | +16.5 |
| 8 | Paul Arizin | 1950-51 | **+19.0** | +8.5 | +10.5 | +10.8 |
| 9 | Wilt Chamberlain | 1961-62 | **+17.7** | +11.1 | +6.6 | +16.6 |
| 10 | Paul Seymour | 1954-55 | **+17.3** | +7.2 | +10.2 | +9.7 |

**Legacy** (1963–1995)

| # | Player | Season | REIGN 3 | Off | Def | Previous |
|---|---|---|---|---|---|---|
| 1 | David Robinson | 1991-92 | **+24.5** | +7.7 | +16.8 | +19.8 |
| 2 | Wilt Chamberlain | 1967-68 | **+24.4** | +10.8 | +13.6 | +18.2 |
| 3 | Kareem Abdul-Jabbar | 1971-72 | **+23.9** | +13.2 | +10.7 | +15.6 |
| 4 | Michael Jordan | 1987-88 | **+23.8** | +12.8 | +10.9 | +26.6 |
| 5 | John Stockton | 1987-88 | **+23.6** | +13.0 | +10.6 | +17.7 |
| 6 | Walt Frazier | 1969-70 | **+22.9** | +11.4 | +11.4 | +15.7 |
| 7 | Bobby Jones (1976-86) | 1976-77 | **+21.8** | +8.7 | +13.1 | +12.0 |
| 8 | Oscar Robertson | 1963-64 | **+21.7** | +16.7 | +5.1 | +13.8 |
| 9 | Magic Johnson | 1980-81 | **+20.5** | +9.7 | +10.8 | +18.5 |
| 10 | Hakeem Olajuwon | 1992-93 | **+20.4** | +6.7 | +13.6 | +17.6 |

**Classic** (1996–2012)

| # | Player | Season | REIGN 3 | Off | Def | Previous |
|---|---|---|---|---|---|---|
| 1 | Chris Paul | 2008-09 | **+26.1** | +16.0 | +10.2 | +24.2 |
| 2 | LeBron James | 2008-09 | **+25.9** | +14.1 | +11.8 | +26.5 |
| 3 | Shaquille O'Neal | 1999-00 | **+22.1** | +12.4 | +9.8 | +23.8 |
| 4 | Kevin Garnett | 2003-04 | **+21.9** | +9.5 | +12.4 | +24.1 |
| 5 | Kevin Durant | 2012-13 | **+21.1** | +12.9 | +8.2 | +21.6 |
| 6 | Karl Malone | 1996-97 | **+20.8** | +13.8 | +6.9 | +19.9 |
| 7 | Dirk Nowitzki | 2002-03 | **+20.3** | +12.7 | +7.6 | +19.1 |
| 8 | Dwyane Wade | 2008-09 | **+19.4** | +10.6 | +8.8 | +23.6 |
| 9 | Mookie Blaylock | 1996-97 | **+18.7** | +8.3 | +10.5 | +16.0 |
| 10 | Tim Duncan | 2001-02 | **+18.7** | +8.9 | +9.8 | +20.9 |

**Modern** (2013–2026)

| # | Player | Season | REIGN 3 | Off | Def | Previous |
|---|---|---|---|---|---|---|
| 1 | Stephen Curry | 2015-16 | **+28.8** | +20.6 | +8.2 | +26.6 |
| 2 | Shai Gilgeous-Alexander | 2025-26 | **+25.7** | +17.3 | +8.4 | +22.3 |
| 3 | Nikola Jokić | 2023-24 | **+25.0** | +16.3 | +8.7 | +21.8 |
| 4 | Kevin Durant | 2016-17 | **+25.0** | +15.1 | +9.9 | +17.7 |
| 5 | Chris Paul | 2013-14 | **+23.1** | +15.2 | +7.9 | +20.5 |
| 6 | Kawhi Leonard | 2015-16 | **+22.9** | +10.9 | +12.1 | +20.0 |
| 7 | Giannis Antetokounmpo | 2018-19 | **+22.9** | +11.2 | +11.7 | +20.2 |
| 8 | Victor Wembanyama | 2025-26 | **+21.1** | +6.8 | +14.3 | +17.6 |
| 9 | Draymond Green | 2015-16 | **+20.2** | +9.0 | +11.1 | +15.9 |
| 10 | Anthony Davis | 2017-18 | **+19.6** | +10.0 | +9.6 | +20.1 |

### Top 15 playoff runs (8 or more games)

Playoff scores are measured against the playoff field, a stronger group than the regular season.

| # | Player | Playoffs | Games | REIGN 3 | Off | Def | Previous |
|---|---|---|---|---|---|---|---|
| 1 | Kareem Abdul-Jabbar | 1976-77 | 11 | **+22.8** | +14.7 | +8.2 | +17.8 |
| 2 | LeBron James | 2008-09 | 14 | **+22.6** | +14.1 | +8.5 | +25.6 |
| 3 | George Mikan | 1948-49 | 10 | **+21.1** | +16.8 | +4.3 | +15.1 |
| 4 | Kawhi Leonard | 2016-17 | 12 | **+20.5** | +12.5 | +8.0 | +25.9 |
| 5 | Kareem Abdul-Jabbar | 1973-74 | 16 | **+19.4** | +11.3 | +8.1 | +16.8 |
| 6 | John Stockton | 1987-88 | 11 | **+19.4** | +8.8 | +10.6 | +17.6 |
| 7 | Bill Russell | 1961-62 | 14 | **+19.2** | +5.9 | +13.2 | +16.4 |
| 8 | Chris Paul | 2007-08 | 12 | **+19.1** | +14.0 | +5.0 | +19.9 |
| 9 | Kawhi Leonard | 2015-16 | 10 | **+19.0** | +6.7 | +12.3 | +15.2 |
| 10 | Walt Frazier | 1969-70 | 19 | **+19.0** | +7.4 | +11.6 | +11.6 |
| 11 | Larry Bird | 1985-86 | 18 | **+18.9** | +9.8 | +9.2 | +21.5 |
| 12 | Stephen Curry | 2016-17 | 17 | **+18.9** | +11.6 | +7.4 | +20.4 |
| 13 | Kevin Durant | 2016-17 | 15 | **+18.4** | +11.9 | +6.5 | +21.0 |
| 14 | LeBron James | 2009-10 | 11 | **+18.4** | +10.1 | +8.3 | +24.1 |
| 15 | Rajon Rondo | 2011-12 | 19 | **+18.1** | +8.6 | +9.4 | +10.4 |

### Biggest movers against the previous REIGN (40+ games)

| | Player | Season | Previous | REIGN 3 |
|---|---|---|---|---|
| up | Robert Williams III | 2020-21 | +3.1 | +15.3 |
| up | Bob Davies | 1948-49 | +7.8 | +19.6 |
| up | George Mikan | 1948-49 | +15.3 | +27.0 |
| up | John Stockton | 1986-87 | +4.1 | +15.2 |
| up | Nate McMillan | 1993-94 | +3.7 | +14.1 |
| up | Don Buse | 1977-78 | +3.1 | +13.5 |
| up | Maurice Cheeks | 1980-81 | +7.5 | +17.4 |
| up | Bobby Jones (1976-86) | 1976-77 | +12.0 | +21.8 |
| up | Arnie Risen | 1948-49 | +5.4 | +15.2 |
| up | Eric Snow | 1999-00 | +0.3 | +10.0 |
| down | Sharone Wright | 1996-97 | -1.8 | -15.7 |
| down | Winford Boynes | 1980-81 | -3.1 | -16.5 |
| down | Vasilije Micic | 2024-25 | -1.9 | -14.1 |
| down | Jim Fritsche | 1953-54 | +0.4 | -11.5 |
| down | Bud Stallworth | 1973-74 | -1.0 | -12.7 |
| down | Mark Workman | 1952-53 | +0.7 | -10.9 |
| down | Bird Averitt | 1976-77 | -0.8 | -12.4 |
| down | Gerald Wilkins | 1997-98 | -2.1 | -13.6 |
| down | Freeman Williams | 1981-82 | -1.2 | -12.1 |
| down | Irv Bemoras | 1956-57 | +0.8 | -9.7 |
