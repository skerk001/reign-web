import { REIGN_RAMP, OFF_RAMP, DEF_RAMP } from '../utils/heatmap';

// Decodes the three heat columns. Swatches come straight from the ramps in
// utils/heatmap.js so the legend can never drift from the cells.
const ITEMS = [['REIGN', REIGN_RAMP], ['Offense', OFF_RAMP], ['Defense', DEF_RAMP]];

export default function HeatLegend() {
  return (
    <div className="heat-legend">
      <span>REIGN = offense + defense. Deeper color is a better season.</span>
      {ITEMS.map(([label, cols]) => (
        <span className="hl-item" key={label}>
          {label}
          <span className="hl-bar" aria-hidden="true">{cols.map(c => <i key={c} style={{ background: c }} />)}</span>
        </span>
      ))}
      <span><span className="hl-neg" aria-hidden="true" />below zero</span>
    </div>
  );
}
