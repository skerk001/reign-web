# REIGN 3: computation report

Built from raw statistics only, by `scripts/reign3_compute.py`. Nothing here is fitted to earlier REIGN scores, and no ranking was used as a constraint. The live site is unchanged.

## Weights

Fitted once, on 9,906 regular seasons from 1996-97 to 2024-25: a minutes-weighted regression of net on-off per 100 possessions on league-relative z-scores. Units are points per 100 possessions per standard deviation.

| Component | What it is | Weight |
|---|---|---|
| OFF | Points per 36 minutes | +0.46 |
| OFF | Points added over a league-average shooter, per 36 | +1.39 |
| OFF | Assists per 36 | +1.34 |
| OFF | Turnovers per 36 (from 1977-78) | -1.20 |
| OFF | Offensive rebounds per 36 (from 1973-74) | +0.19 |
| DEF | Steals per 36 (from 1973-74) | +1.05 |
| DEF | Blocks per 36 (from 1973-74) | +0.74 |
| DEF | Defensive rebounds per 36 (total rebounds 1950-51 to 1972-73) | +0.56 |
| Both | Minutes a game (60% to OFF, 40% to DEF) | +1.22 |

Team defense supplies 30% of DEF spread from 1973-74 and 50% before. Measured on-off earns half weight at 20,000 minutes (about 9% for a 2,000-minute season): the part of on-off the box score misses carries to the next season at 0.24 for players who stay (2,640 pairs) but only 0.10 for players who change teams (906 pairs), so most of it is team context. Offense is declared to carry 60% of the spread in scores and defense 40%.

## Checks

### 1. No cliffs at era boundaries

Average change in score for the same players between consecutive seasons. "Normal" is the largest change in the eight surrounding years.

| Seasons | REIGN 3 | normal | current REIGN | normal |
|---|---|---|---|---|
| 1962-63 to 1963-64 | -1.14 | ±1.17 | -3.19 | ±1.00 |
| 1972-73 to 1973-74 | +0.25 | ±1.09 | +1.41 | ±2.09 |
| 1995-96 to 1996-97 | -0.16 | ±0.80 | -0.26 | ±0.41 |
| 2012-13 to 2013-14 | +0.14 | ±0.98 | +0.73 | ±0.40 |

### 2. The scale holds across decades (qualified regular seasons)

| Decade | REIGN 3 mean | 99th pct | best | seasons at +20 | current mean | 99th pct | best | at +20 |
|---|---|---|---|---|---|---|---|---|
| 1940s | +1.9 | 16.7 | 26.9 | 2 | +1.0 | 10.1 | 16.1 | 0 |
| 1950s | +2.3 | 18.2 | 28.7 | 3 | +3.6 | 14.3 | 20.0 | 0 |
| 1960s | +2.4 | 18.3 | 25.1 | 8 | +3.2 | 15.8 | 18.2 | 0 |
| 1970s | +2.4 | 17.4 | 24.1 | 8 | +2.9 | 14.4 | 20.3 | 2 |
| 1980s | +2.4 | 17.4 | 24.1 | 5 | +2.6 | 17.7 | 26.6 | 15 |
| 1990s | +2.4 | 17.3 | 24.5 | 11 | +2.5 | 18.2 | 25.9 | 11 |
| 2000s | +2.4 | 17.1 | 26.2 | 7 | +2.5 | 18.1 | 26.5 | 16 |
| 2010s | +2.3 | 18.5 | 28.9 | 21 | +2.7 | 18.6 | 27.7 | 20 |
| 2020s | +2.4 | 17.2 | 25.9 | 9 | +3.0 | 15.6 | 24.7 | 7 |

### 3. Agreement with MVP voting

MVP votes were never used to build the model. Players with 40 or more games; "rank correlation" is among players who received votes.

| Metric | Seasons | MVP ranked first | MVP in top 3 | Median rank of MVP | Rank correlation with votes |
|---|---|---|---|---|---|
| REIGN 3 | 70 | 49% | 79% | 2 | 0.55 |
| Current REIGN | 70 | 49% | 77% | 2 | 0.61 |
| BPM (1973-74 on) | 52 | 52% | 81% | 1 | 0.60 |
| Win Shares | 70 | 53% | 77% | 1 | 0.62 |

### 4. Out of sample

Weights fitted on even-numbered seasons only, then used to predict measured on-off in odd-numbered seasons (2,625 seasons of 1,500+ minutes): rank correlation **0.46**. BPM on the same seasons: 0.44.

### 5. Sensitivity

Each declared number moved on its own. "Top 50 kept" counts how many of the 50 best seasons stay in the top 50.

| Change | Top 50 kept | Rank correlation, all seasons | Best season |
|---|---|---|---|
| scor weight x0.75 | 48 | 1.000 | Stephen Curry 2015-16 |
| scor weight x1.25 | 48 | 1.000 | Stephen Curry 2015-16 |
| eff weight x0.75 | 46 | 0.997 | Stephen Curry 2015-16 |
| eff weight x1.25 | 47 | 0.998 | George Mikan 1950-51 |
| ast weight x0.75 | 43 | 0.995 | George Mikan 1950-51 |
| ast weight x1.25 | 44 | 0.996 | Stephen Curry 2015-16 |
| tov weight x0.75 | 47 | 0.996 | Stephen Curry 2015-16 |
| tov weight x1.25 | 46 | 0.997 | George Mikan 1950-51 |
| oreb weight x0.75 | 49 | 1.000 | Stephen Curry 2015-16 |
| oreb weight x1.25 | 49 | 1.000 | Stephen Curry 2015-16 |
| stl weight x0.75 | 45 | 0.998 | George Mikan 1950-51 |
| stl weight x1.25 | 46 | 0.998 | Stephen Curry 2015-16 |
| blk weight x0.75 | 47 | 0.999 | Stephen Curry 2015-16 |
| blk weight x1.25 | 48 | 0.999 | George Mikan 1950-51 |
| dreb weight x0.75 | 47 | 0.999 | Stephen Curry 2015-16 |
| dreb weight x1.25 | 49 | 0.999 | George Mikan 1950-51 |
| min weight x0.75 | 49 | 0.997 | Stephen Curry 2015-16 |
| min weight x1.25 | 46 | 0.998 | Stephen Curry 2015-16 |
| team defense share 0.15 | 48 | 0.995 | Stephen Curry 2015-16 |
| team defense share 0.45 | 45 | 0.997 | Stephen Curry 2015-16 |
| offense share of spread 0.5 | 49 | 0.998 | George Mikan 1950-51 |
| offense share of spread 0.7 | 45 | 0.998 | Stephen Curry 2015-16 |
| no on-off nudge | 42 | 0.996 | George Mikan 1950-51 |
| on-off half-weight at 10000 min | 45 | 0.997 | Stephen Curry 2015-16 |
| on-off half-weight at 40000 min | 46 | 0.999 | George Mikan 1950-51 |
| no scorekeeper shrinkage | 47 | 1.000 | George Mikan 1950-51 |

Largest gains if scorekeeper shrinkage is switched off: Quinn Buckner 1976-77 (+1.2), Larry Steele 1973-74 (+1.2), Dudley Bradley 1979-80 (+1.2), Gar Heard 1973-74 (+1.2), Eddie Jordan 1977-78 (+1.1).

## Known limits

- **On-off compares a player with his own backup.** Skills a backup also supplies are undervalued, offensive rebounding most of all. MVP winners the model ranks tenth or lower among 40-game players: Moses Malone 1978-79 (54th, behind Kareem Abdul-Jabbar); Moses Malone 1981-82 (19th, behind Magic Johnson); Allen Iverson 2000-01 (12th, behind Shawn Marion); Steve Nash 2004-05 (13th, behind Tim Duncan); Steve Nash 2005-06 (13th, behind Kevin Garnett); Derrick Rose 2010-11 (12th, behind Chris Paul); Russell Westbrook 2016-17 (15th, behind Kevin Durant).
- **An alternative was tested and rejected.** Averaging the weights with a team-level fit (1,293 team-seasons; it values offensive rebounds at +1.42 and defensive rebounds at +2.36) lifts the worst MVP rank from 54 to 31, but MVP-ranked-first moves only from 49% to 51%, rank correlation with votes goes from 0.55 to 0.53, and prediction of on-off falls from 0.47 to 0.41. The simpler model was kept.
- **Before 1973-74 defense is mostly inferred** from rebounds, minutes and team defense, and before 1950-51 from minutes and team results alone. Those DEF scores separate players less than later ones.
- **The offense/defense split of the on-off adjustment is a rule, not a measurement.** Net on-off does not say which end a difference came from.
- **No discount for league depth**, by decision: a score is dominance over the league of its day.
- **Playoff runs are small samples.** Boards here require eight games.

## Results

Rank correlation with current REIGN over all qualified regular seasons: **0.87**.

### Top 25 regular seasons

| # | Player | Season | REIGN 3 | Off | Def | Current |
|---|---|---|---|---|---|---|
| 1 | Stephen Curry | 2015-16 | **+28.9** | +20.8 | +8.1 | +26.6 |
| 2 | George Mikan | 1950-51 | **+28.7** | +16.1 | +12.7 | +20.0 |
| 3 | George Mikan | 1948-49 | **+26.9** | +21.0 | +5.8 | +15.3 |
| 4 | Chris Paul | 2008-09 | **+26.2** | +16.1 | +10.1 | +24.2 |
| 5 | LeBron James | 2008-09 | **+26.1** | +14.2 | +11.8 | +26.5 |
| 6 | Shai Gilgeous-Alexander | 2025-26 | **+25.9** | +17.5 | +8.4 | +22.3 |
| 7 | Stephen Curry | 2014-15 | **+25.3** | +16.6 | +8.7 | +23.2 |
| 8 | LeBron James | 2012-13 | **+25.3** | +17.4 | +7.9 | +27.7 |
| 9 | Kevin Durant | 2016-17 | **+25.2** | +15.3 | +10.0 | +17.7 |
| 10 | Nikola Jokić | 2023-24 | **+25.2** | +16.4 | +8.8 | +21.8 |
| 11 | Wilt Chamberlain | 1967-68 | **+25.1** | +10.9 | +14.2 | +18.2 |
| 12 | Nikola Jokić | 2022-23 | **+25.1** | +18.3 | +6.8 | +19.7 |
| 13 | Nikola Jokić | 2024-25 | **+24.8** | +18.4 | +6.4 | +24.4 |
| 14 | Shai Gilgeous-Alexander | 2024-25 | **+24.7** | +14.5 | +10.2 | +24.7 |
| 15 | David Robinson | 1991-92 | **+24.5** | +7.6 | +16.9 | +19.8 |
| 16 | LeBron James | 2009-10 | **+24.2** | +15.2 | +8.9 | +25.6 |
| 17 | Kareem Abdul-Jabbar | 1971-72 | **+24.1** | +13.0 | +11.1 | +15.6 |
| 18 | John Stockton | 1987-88 | **+24.1** | +13.6 | +10.5 | +17.7 |
| 19 | Michael Jordan | 1987-88 | **+23.8** | +12.9 | +10.9 | +26.6 |
| 20 | John Stockton | 1988-89 | **+23.8** | +11.4 | +12.3 | +18.7 |
| 21 | Wilt Chamberlain | 1966-67 | **+23.4** | +14.4 | +9.0 | +16.4 |
| 22 | Chris Paul | 2007-08 | **+23.3** | +14.6 | +8.7 | +21.9 |
| 23 | Stephen Curry | 2016-17 | **+23.3** | +14.6 | +8.7 | +19.9 |
| 24 | Chris Paul | 2013-14 | **+23.2** | +15.4 | +7.8 | +20.5 |
| 25 | Michael Jordan | 1990-91 | **+23.2** | +13.6 | +9.6 | +25.9 |

### Best season per player, top 10 by era

**Pioneer** (1946–1962)

| # | Player | Season | REIGN 3 | Off | Def | Current |
|---|---|---|---|---|---|---|
| 1 | George Mikan | 1950-51 | **+28.7** | +16.1 | +12.7 | +20.0 |
| 2 | Andy Phillip | 1950-51 | **+21.2** | +11.4 | +9.8 | +11.1 |
| 3 | Bill Russell | 1961-62 | **+20.0** | +4.1 | +15.9 | +16.5 |
| 4 | Bob Davies | 1948-49 | **+19.9** | +14.6 | +5.4 | +7.8 |
| 5 | Bob Cousy | 1956-57 | **+19.8** | +10.2 | +9.5 | +15.1 |
| 6 | Vern Mikkelsen | 1951-52 | **+19.3** | +6.7 | +12.5 | +11.4 |
| 7 | Paul Arizin | 1950-51 | **+19.0** | +8.3 | +10.8 | +10.8 |
| 8 | Alex Groza | 1949-50 | **+18.8** | +15.6 | +3.2 | +11.5 |
| 9 | Wilt Chamberlain | 1961-62 | **+18.3** | +10.8 | +7.5 | +16.6 |
| 10 | Paul Seymour | 1954-55 | **+17.0** | +7.5 | +9.5 | +9.7 |

**Legacy** (1963–1995)

| # | Player | Season | REIGN 3 | Off | Def | Current |
|---|---|---|---|---|---|---|
| 1 | Wilt Chamberlain | 1967-68 | **+25.1** | +10.9 | +14.2 | +18.2 |
| 2 | David Robinson | 1991-92 | **+24.5** | +7.6 | +16.9 | +19.8 |
| 3 | Kareem Abdul-Jabbar | 1971-72 | **+24.1** | +13.0 | +11.1 | +15.6 |
| 4 | John Stockton | 1987-88 | **+24.1** | +13.6 | +10.5 | +17.7 |
| 5 | Michael Jordan | 1987-88 | **+23.8** | +12.9 | +10.9 | +26.6 |
| 6 | Walt Frazier | 1969-70 | **+22.1** | +11.6 | +10.5 | +15.7 |
| 7 | Bobby Jones (1976-86) | 1976-77 | **+21.7** | +8.5 | +13.2 | +12.0 |
| 8 | Magic Johnson | 1980-81 | **+20.8** | +10.1 | +10.7 | +18.5 |
| 9 | Hakeem Olajuwon | 1992-93 | **+20.5** | +6.7 | +13.8 | +17.6 |
| 10 | Jerry West | 1971-72 | **+20.3** | +13.2 | +7.1 | +14.3 |

**Classic** (1996–2012)

| # | Player | Season | REIGN 3 | Off | Def | Current |
|---|---|---|---|---|---|---|
| 1 | Chris Paul | 2008-09 | **+26.2** | +16.1 | +10.1 | +24.2 |
| 2 | LeBron James | 2008-09 | **+26.1** | +14.2 | +11.8 | +26.5 |
| 3 | Shaquille O'Neal | 1999-00 | **+22.4** | +12.4 | +10.0 | +23.8 |
| 4 | Kevin Garnett | 2003-04 | **+22.1** | +9.5 | +12.6 | +24.1 |
| 5 | Kevin Durant | 2012-13 | **+21.3** | +13.0 | +8.3 | +21.6 |
| 6 | Karl Malone | 1996-97 | **+21.0** | +14.0 | +7.0 | +19.9 |
| 7 | Dirk Nowitzki | 2002-03 | **+20.5** | +12.8 | +7.7 | +19.1 |
| 8 | Dwyane Wade | 2008-09 | **+19.5** | +10.8 | +8.7 | +23.6 |
| 9 | Tim Duncan | 2004-05 | **+18.9** | +6.4 | +12.5 | +19.0 |
| 10 | Mookie Blaylock | 1996-97 | **+18.8** | +8.4 | +10.4 | +16.0 |

**Modern** (2013–2026)

| # | Player | Season | REIGN 3 | Off | Def | Current |
|---|---|---|---|---|---|---|
| 1 | Stephen Curry | 2015-16 | **+28.9** | +20.8 | +8.1 | +26.6 |
| 2 | Shai Gilgeous-Alexander | 2025-26 | **+25.9** | +17.5 | +8.4 | +22.3 |
| 3 | Kevin Durant | 2016-17 | **+25.2** | +15.3 | +10.0 | +17.7 |
| 4 | Nikola Jokić | 2023-24 | **+25.2** | +16.4 | +8.8 | +21.8 |
| 5 | Chris Paul | 2013-14 | **+23.2** | +15.4 | +7.8 | +20.5 |
| 6 | Kawhi Leonard | 2015-16 | **+23.1** | +11.0 | +12.1 | +20.0 |
| 7 | Giannis Antetokounmpo | 2018-19 | **+23.0** | +11.3 | +11.8 | +20.2 |
| 8 | Victor Wembanyama | 2025-26 | **+21.4** | +6.9 | +14.6 | +17.6 |
| 9 | Draymond Green | 2015-16 | **+20.3** | +9.1 | +11.2 | +15.9 |
| 10 | Anthony Davis | 2017-18 | **+19.7** | +10.0 | +9.7 | +20.1 |

### Top 15 playoff runs (8 or more games)

Playoff scores are measured against the playoff field, a stronger group than the regular season.

| # | Player | Playoffs | Games | REIGN 3 | Off | Def | Current |
|---|---|---|---|---|---|---|---|
| 1 | Kareem Abdul-Jabbar | 1976-77 | 11 | **+22.7** | +14.4 | +8.3 | +17.8 |
| 2 | LeBron James | 2008-09 | 14 | **+22.7** | +14.2 | +8.5 | +25.6 |
| 3 | George Mikan | 1948-49 | 10 | **+20.8** | +16.5 | +4.3 | +15.1 |
| 4 | Kawhi Leonard | 2016-17 | 12 | **+20.6** | +12.6 | +8.0 | +25.9 |
| 5 | Bill Russell | 1961-62 | 14 | **+20.4** | +5.9 | +14.5 | +16.4 |
| 6 | John Stockton | 1987-88 | 11 | **+19.7** | +9.2 | +10.6 | +17.6 |
| 7 | Kareem Abdul-Jabbar | 1973-74 | 16 | **+19.2** | +11.1 | +8.1 | +16.8 |
| 8 | Kawhi Leonard | 2015-16 | 10 | **+19.1** | +6.8 | +12.4 | +15.2 |
| 9 | Larry Bird | 1985-86 | 18 | **+19.1** | +9.9 | +9.2 | +21.5 |
| 10 | Chris Paul | 2007-08 | 12 | **+19.1** | +14.1 | +4.9 | +19.9 |
| 11 | Stephen Curry | 2016-17 | 17 | **+19.0** | +11.7 | +7.3 | +20.4 |
| 12 | Bill Russell | 1964-65 | 12 | **+18.9** | +6.1 | +12.8 | +13.9 |
| 13 | George Mikan | 1951-52 | 13 | **+18.8** | +5.7 | +13.1 | +12.9 |
| 14 | Kevin Durant | 2016-17 | 15 | **+18.6** | +12.0 | +6.6 | +21.0 |
| 15 | LeBron James | 2009-10 | 11 | **+18.5** | +10.2 | +8.3 | +24.1 |

### Biggest movers against current REIGN (40+ games)

| | Player | Season | Current | REIGN 3 |
|---|---|---|---|---|
| up | Robert Williams III | 2020-21 | +3.1 | +15.3 |
| up | Bob Davies | 1948-49 | +7.8 | +19.9 |
| up | John Stockton | 1986-87 | +4.1 | +15.8 |
| up | George Mikan | 1948-49 | +15.3 | +26.9 |
| up | Don Buse | 1977-78 | +3.1 | +13.7 |
| up | Nate McMillan | 1993-94 | +3.7 | +14.2 |
| up | Maurice Cheeks | 1980-81 | +7.5 | +17.8 |
| up | Andy Phillip | 1950-51 | +11.1 | +21.2 |
| up | Bobby Wanzer | 1948-49 | +4.4 | +14.2 |
| up | Eric Snow | 1999-00 | +0.3 | +10.0 |
| down | Sharone Wright | 1996-97 | -1.8 | -15.6 |
| down | Winford Boynes | 1980-81 | -3.1 | -16.5 |
| down | Vasilije Micic | 2024-25 | -1.9 | -14.2 |
| down | Bud Stallworth | 1973-74 | -1.0 | -12.7 |
| down | Jim Fritsche | 1953-54 | +0.4 | -11.1 |
| down | Gerald Wilkins | 1997-98 | -2.1 | -13.5 |
| down | Mark Workman | 1952-53 | +0.7 | -10.6 |
| down | Bird Averitt | 1976-77 | -0.8 | -12.1 |
| down | Freeman Williams | 1981-82 | -1.2 | -12.1 |
| down | Adam Morrison | 2008-09 | -0.8 | -11.1 |
