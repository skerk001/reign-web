import { eraOf } from '../utils/eras';

// Era shown as its name beside a swatch from the era ramp. A word reads faster
// than a glyph the reader has to learn.
export default function EraBadge({ era, short = false, className = '' }) {
  const e = eraOf(era);
  if (!e) return null;
  return (
    <span className={`era-tag ${className}`} title={`${e.name} era, ${e.start}–${e.end}`}>
      <i style={{ background: e.color }} aria-hidden="true" />
      {short ? e.name.slice(0, 3) : e.name}
    </span>
  );
}
