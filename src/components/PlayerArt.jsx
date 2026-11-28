import { useMemo } from 'react';
import { crestSVG } from '../utils/playerArt';

// Team banner. `size` is the width in px (height = size * 1.25).
// Pass compact for small placements (table rows): a plain two-tone tab.
export function PlayerCrest({ name, team, off, def, peak, size = 56, compact = false, className = '' }) {
  const html = useMemo(
    () => crestSVG({ name, team, off, def, peak, size, compact }),
    [name, team, off, def, peak, size, compact]
  );
  return (
    <span
      className={`player-crest ${className}`}
      style={{ display: 'inline-flex', lineHeight: 0, flex: 'none' }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
