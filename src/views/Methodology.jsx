import { reignBg, heatStyle } from '../utils/heatmap';
import { useJSON } from '../hooks/useData';
import './Methodology.css';

// What each fitted weight stands for. The numbers themselves come from
// /data/reign3_model.json, written by scripts/reign3_compute.py whenever the
// scores are regenerated, so this page cannot drift from the data.
const COMPONENTS = [
  ['eff', 'Offense', 'Shooting efficiency', 'Points added over what a league-average shooter would score on the same shots'],
  ['ast', 'Offense', 'Assists', 'Per 36 minutes'],
  ['scor', 'Offense', 'Points', 'Per 36 minutes. Volume counts for less than efficiency'],
  ['oreb', 'Offense', 'Offensive rebounds', 'Per 36 minutes, from 1973-74'],
  ['tov', 'Offense', 'Turnovers', 'Per 36 minutes, from 1977-78. Counts against the player'],
  ['stl', 'Defense', 'Steals', 'Per 36 minutes, from 1973-74'],
  ['blk', 'Defense', 'Blocks', 'Per 36 minutes, from 1973-74'],
  ['dreb', 'Defense', 'Defensive rebounds', 'Per 36 minutes. Total rebounds stand in from 1950-51 to 1972-73'],
  ['min', 'Both', 'Minutes a game', 'How much a coach plays someone says something the box score does not'],
];

const RELIABILITY = [
  ['Steals and blocks', '75% in 1973-74, 85% by 1990-91, full from 2001-02'],
  ['Rebounds', '70% in 1950-51, 80% by 1972-73, 90% in 1973-74, full from 1985-86'],
  ['Assists', '92% through 1984-85, full from 1996-97'],
];

const TIERS = [
  { v: 26, label: 'All-time great', ex: 'Stephen Curry in 2016, LeBron James in 2009' },
  { v: 22, label: 'MVP-caliber season' },
  { v: 16, label: 'All-NBA level' },
  { v: 11, label: 'All-Star level' },
  { v: 6, label: 'Solid starter' },
  { v: 1, label: 'Rotation player' },
  { v: -3, label: 'Below replacement' },
];

export default function Methodology() {
  const { data: model } = useJSON('/data/reign3_model.json');
  const w = model?.weights;
  const facts = model ? [
    [model.player_seasons.toLocaleString(), 'player-seasons'],
    [model.players.toLocaleString(), 'players'],
    [`${model.first_year}–${model.last_year + 1}`, 'seasons covered'],
    [model.fit_seasons.toLocaleString(), 'seasons behind the weights'],
  ] : [];
  return (
    <div className="page mth">
      <div className="band">
        <div className="band-inner">
          <h1 className="band-title">Method</h1>
          <p className="band-lede">
            What REIGN measures, what goes into it, and what it cannot see. This is the third version of the
            formula, rebuilt from raw statistics.
          </p>
        </div>
      </div>

      <div className="wrap">
        <section className="mth-formula" aria-label="REIGN equals offense plus defense">
          <div className="mth-term mth-term-reign">
            <span className="mth-word">REIGN</span>
            <span className="mth-counts">A player's impact on the court in one season, measured against the league he played in.</span>
          </div>
          <span className="mth-op" aria-hidden="true">=</span>
          <div className="mth-term mth-term-off">
            <span className="mth-word">Offense</span>
            <span className="mth-counts">Shooting efficiency, playmaking, scoring, offensive rebounds, and turnovers against.</span>
          </div>
          <span className="mth-op" aria-hidden="true">+</span>
          <div className="mth-term mth-term-def">
            <span className="mth-word">Defense</span>
            <span className="mth-counts">Steals, blocks, defensive rebounds, and a share of how well the team defended.</span>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">One scale for every era</h2>
          <div className="mth-body">
            <p>
              Basketball in 1960 barely resembles basketball in 2024. The pace changed, the three-pointer arrived,
              and even which stats were written down changed. So REIGN never compares raw numbers across time.
            </p>
            <p>
              Each stat is taken per 36 minutes and measured against the players of <strong>that season and the
              two either side of it</strong>: how far above or below the league a player stood. A season is judged
              against the league it was played in, with no discount for older, smaller leagues.
            </p>
            <p className="mth-pull">
              A +20 REIGN means the same level of dominance over the league whether it was earned in 1988 or 2024.
            </p>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">What goes in</h2>
          <div className="mth-body mth-body-wide">
            <p className="mth-measure">
              Only raw statistics. No other all-in-one rating is used. The weights below were not chosen: they
              come from <strong>what happens to a team when a player sits</strong>, measured across
              {model ? ` ${model.fit_seasons.toLocaleString()} ` : ' thousands of '}
              player-seasons since 1996-97, when that data begins. The same weights are applied to every era,
              using whichever stats were recorded that year. A stat that did not exist is never estimated.
            </p>
            <div className="tbl-scroll">
              <table className="tbl mth-tbl">
                <thead>
                  <tr>
                    <th>Stat</th>
                    <th>Counts toward</th>
                    <th className="r">Weight</th>
                    <th>How it is taken</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPONENTS.map(([key, side, name, how]) => (
                    <tr key={key}>
                      <td className="mth-era"><strong>{name}</strong></td>
                      <td data-label="Counts toward">{side}</td>
                      <td className={`r mth-r2${side === 'Offense' ? ' mth-r2-off' : side === 'Defense' ? ' mth-r2-def' : ''}`} data-label="Weight">
                        {w ? `${w[key] >= 0 ? '+' : '−'}${Math.abs(w[key]).toFixed(2)}` : '…'}
                      </td>
                      <td className="mth-note">{how}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note mth-measure">
              A weight is the points per 100 possessions a team gains when a player is one standard deviation
              above the league in that stat. Efficiency and assists carry the most; scoring volume by itself
              carries little.
            </p>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">Defense, and what the box score misses</h2>
          <div className="mth-body">
            <p>
              Steals, blocks and rebounds see only part of defense, so every player also receives a share of his
              team's defensive rating, scaled by his minutes. It supplies about 30% of the spread in defensive
              scores from 1973-74 and about half before then, when no individual defensive stat except rebounds
              was kept.
            </p>
            <p>
              Before 1973-74 rebounds are compared with players at the same position, so a centre is credited for
              out-rebounding other centres. That rule is at full strength through 1967-68 and fades out by
              1973-74.
            </p>
            <p>
              From 1996-97 a player's own on-off record nudges his score, by about a tenth of its face value
              for a full season. Most of a single season's on-off turns out to be team context: it carries over
              far better for players who stay put than for players who change teams.
            </p>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">Older record-keeping</h2>
          <div className="mth-body">
            <p>
              Hand-kept stats from earlier decades were recorded less consistently, so they are pulled toward
              the league average. Extreme totals shrink most; average seasons barely move. These trust levels
              are judgments, not measurements.
            </p>
            <dl className="mth-trust">
              {RELIABILITY.map(([stat, how]) => (
                <div key={stat}><dt>{stat}</dt><dd>{how}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">How to read the number</h2>
          <div className="mth-body">
            <p>
              REIGN runs from below zero, which is worse than a replacement-level player, up to the high 20s for
              the greatest seasons ever played. As a rough guide:
            </p>
            <ol className="mth-scale">
              {TIERS.map(t => (
                <li key={t.label}>
                  <span className="mth-chip num" style={heatStyle(reignBg(t.v))}>{t.v >= 0 ? '+' : '−'}{Math.abs(t.v)}</span>
                  <span className="mth-tier">
                    <strong>{t.label}</strong>
                    {t.ex && <span className="mth-ex">{t.ex}</span>}
                  </span>
                </li>
              ))}
            </ol>
            <p className="note">These are the same shades used in the REIGN column of the leaderboard.</p>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">What it cannot see</h2>
          <div className="mth-body">
            <ul className="mth-limits">
              <li><strong>Teammates.</strong> A player on a strong defensive team gets some credit his teammates earned. The effect is measured; no correction tested so far could be shown to improve the scores.</li>
              <li><strong>Scoring volume.</strong> The weights value efficiency and passing well above points, so high-volume scorers rank lower here than in most all-time lists.</li>
              <li><strong>Defense before 1973-74.</strong> It rests on rebounds, minutes and team results. It separates players less surely than later seasons.</li>
              <li><strong>Anything before 1996-97</strong> cannot be checked against on-off data, which starts then. Scores for 1973-74 on do track how teams changed when players moved; earlier than that the sample is too small to say.</li>
              <li><strong>Who shared the floor.</strong> The data knows rosters and minutes, not lineups.</li>
            </ul>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">Playoffs and clutch</h2>
          <div className="mth-body">
            <h3 className="h3">Playoffs</h3>
            <p>
              Playoff scores use the same formula, measured against playoff players only. That is a stronger
              group than the regular season, so the same number is harder to reach. The leaderboard hides runs
              shorter than eight games unless you ask for them.
            </p>
            <h3 className="h3">Clutch</h3>
            <p>
              Clutch numbers cover the final five minutes of games within five points: scoring, plus-minus and
              win rate. They are kept separate from REIGN.
            </p>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">Behind this version</h2>
          <div className="mth-body">
            <p>
              REIGN 3 was built from scratch, then audited in rounds against measures fixed in advance, each
              round checked by an independent reviewer. Most proposed changes were rejected. The full report and
              audit log are in the project repository.
            </p>
            <p>
              The original write-up, <cite>REIGN: A Composite Metric for Quantifying NBA Player Impact Across
              Eras</cite> by Samir Kerkar of Courtside Analytics, describes the earlier formula, which this
              version replaces.
            </p>
            <p><a className="btn ghost" href={`${import.meta.env.BASE_URL}REIGN_Methodology_Paper.pdf`} target="_blank" rel="noopener noreferrer">Read the paper on the earlier formula</a></p>
            <dl className="mth-facts">
              {facts.map(([n, l]) => (
                <div key={l}>
                  <dt>{l}</dt>
                  <dd className="num">{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}
