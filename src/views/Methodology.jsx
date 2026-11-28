import { reignBg, heatStyle } from '../utils/heatmap';
import EraBadge from '../components/EraBadge';
import './Methodology.css';

const ERA_MODELS = [
  { id: 'Pioneer', years: '1946–62', off: 0.93, def: 0.67, inputs: ['OWS', 'PTS', 'AST', 'TS%'],
    note: 'Steals, blocks and BPM did not exist yet. Offense is recovered cleanly from scoring and Win Shares. Defense has no individual signal, so REIGN_DEF uses a role-relative floor calibrated to the earliest measurable seasons.' },
  { id: 'Legacy', years: '1963–95', off: 0.87, def: 0.83, inputs: ['OWS', 'DWS', 'DREB', 'STL', 'DBPM'],
    note: 'Steals and blocks arrive in 1973-74, giving the first real defensive signal.' },
  { id: 'Classic', years: '1996–2012', off: 0.94, def: 0.86, inputs: ['OWS', 'OBPM', 'STL', 'DREB', 'DBPM'],
    note: 'The richest box and advanced data. Both halves are reconstructed strongly as the three-point era takes hold.' },
  { id: 'Modern', years: '2013–26', off: 0.84, def: 0.51, inputs: ['PTS×TS%', 'OWS', 'STL', 'BLK', 'DBPM'],
    note: 'Advanced stats are fully backfilled from Basketball-Reference for regular season and playoffs. Offense is recovered strongly. Modern defense is the hardest part to reconstruct linearly from box-score inputs.' },
];

const TIERS = [
  { v: 26, label: 'All-time great', ex: 'LeBron James in 2013, Michael Jordan in 1988' },
  { v: 22, label: 'MVP-caliber season' },
  { v: 16, label: 'All-NBA level' },
  { v: 11, label: 'All-Star level' },
  { v: 6, label: 'Solid starter' },
  { v: 1, label: 'Rotation player' },
  { v: -3, label: 'Below replacement' },
];

const FACTS = [
  ['29,200', 'player-seasons'],
  ['3,609', 'players'],
  ['1946–2026', 'seasons covered'],
  ['4', 'era models'],
];

export default function Methodology() {
  return (
    <div className="page mth">
      <div className="band">
        <div className="band-inner">
          <h1 className="band-title">Method</h1>
          <p className="band-lede">What REIGN measures, and how it is worked out across 80 years of basketball.</p>
          <div className="band-tools">
            <a className="btn" href="/REIGN_Methodology_Paper.pdf" target="_blank" rel="noopener noreferrer">Read the paper</a>
          </div>
        </div>
      </div>

      <div className="wrap">
        <section className="mth-formula" aria-label="REIGN equals offense plus defense">
          <div className="mth-term mth-term-reign">
            <span className="mth-word">REIGN</span>
            <span className="mth-counts">A player's total impact on the court in one season: how much better they made their team.</span>
          </div>
          <span className="mth-op" aria-hidden="true">=</span>
          <div className="mth-term mth-term-off">
            <span className="mth-word">Offense</span>
            <span className="mth-counts">Scoring, efficiency, playmaking and floor spacing. Everything a player adds with the ball.</span>
          </div>
          <span className="mth-op" aria-hidden="true">+</span>
          <div className="mth-term mth-term-def">
            <span className="mth-word">Defense</span>
            <span className="mth-counts">Rim protection, steals, defensive rebounding and overall stopping power at the other end.</span>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">One scale for every era</h2>
          <div className="mth-body">
            <p>
              Basketball in 1960 barely resembles basketball in 2024. The pace changed, the three-pointer arrived,
              and even which stats were written down changed. So REIGN does not compare raw numbers across time.
            </p>
            <p>
              Every statistic is <strong>standardized against the player's own era</strong>: a z-score that says how
              far above or below the league that player actually competed in, not a fixed all-time yardstick.
            </p>
            <p className="mth-pull">
              A +20 REIGN means the same level of dominance over the league whether it was earned in 1988 or 2024.
            </p>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">Four era models</h2>
          <div className="mth-body mth-body-wide">
            <p className="mth-measure">
              The statistics available differ so much across NBA history that REIGN uses a <strong>separate
              regression model for each era</strong>, each trained on the richest data its years offer. R² is how
              closely the model fits, where 1.00 is a perfect fit.
            </p>
            <div className="tbl-scroll">
              <table className="tbl mth-tbl">
                <thead>
                  <tr>
                    <th>Era</th>
                    <th>Years</th>
                    <th className="r">Offense fit R²</th>
                    <th className="r">Defense fit R²</th>
                    <th>Main inputs</th>
                    <th>What shapes it</th>
                  </tr>
                </thead>
                <tbody>
                  {ERA_MODELS.map(e => (
                    <tr key={e.id}>
                      <td className="mth-era"><EraBadge era={e.id} /></td>
                      <td className="num">{e.years}</td>
                      <td className="r mth-r2 mth-r2-off" data-label="Offense fit R²">{e.off.toFixed(2)}</td>
                      <td className="r mth-r2 mth-r2-def" data-label="Defense fit R²">{e.def.toFixed(2)}</td>
                      <td className="mth-inputs" data-label="Main inputs">{e.inputs.join(', ')}</td>
                      <td className="mth-note">{e.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
          <h2 className="h2">Playoffs and clutch</h2>
          <div className="mth-body">
            <h3 className="h3">Opponent-adjusted playoffs</h3>
            <p>
              Playoff REIGN can be scaled by the quality of the opposing team. Production against elite
              competition counts for more, and production against weaker opponents counts for less.
            </p>
            <h3 className="h3">Clutch</h3>
            <p>
              Clutch numbers cover the final five minutes of games within five points: scoring, plus-minus and
              win rate when it matters most. They are kept separate from the season-long REIGN.
            </p>
          </div>
        </section>

        <section className="mth-sec">
          <h2 className="h2">The full paper</h2>
          <div className="mth-body">
            <p>
              The formal write-up is <cite>REIGN: A Composite Metric for Quantifying NBA Player Impact Across
              Eras</cite>, by Samir Kerkar of Courtside Analytics.
            </p>
            <p><a className="btn" href="/REIGN_Methodology_Paper.pdf" target="_blank" rel="noopener noreferrer">Read the paper</a></p>
            <dl className="mth-facts">
              {FACTS.map(([n, l]) => (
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
