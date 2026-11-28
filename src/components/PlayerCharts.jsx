// Percentile bars: the profile/compare "skill profile" as small labelled bars,
// one per category. Bar length maps linearly to percentile and the tick at the
// 50th percentile gives every row a common reference line.
import { C } from '../utils/eras';

// Ink for elite, grey below: the bar's length already carries the value.
const tierColor = v => (v >= 90 ? C.ink : v >= 50 ? '#6e6e6e' : '#b5b5b5');

export function PercentileBars({ data, accent }) {
  if (!data?.length) return null;
  return (
    <div className="pbars">
      {data.map(d => {
        const v = Math.max(0, Math.min(100, d.value));
        const color = accent || tierColor(d.value);
        return (
          <div className="pbar-row" key={d.label}>
            <span className="pbar-label">{d.label}</span>
            <div className="pbar-track">
              <span className="pbar-median" />
              <div className="pbar-fill" style={{ width: `${Math.max(1.5, v)}%`, background: color }} />
            </div>
            <span className="pbar-pct">{d.value >= 100 ? '99+' : d.value}</span>
            <span className="pbar-raw">{d.raw}</span>
          </div>
        );
      })}
      <div className="pbar-foot">Percentile among all qualifying seasons. The tick marks the league median.</div>
    </div>
  );
}
