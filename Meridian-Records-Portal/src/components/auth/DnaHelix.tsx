import type { CSSProperties } from 'react';

const RUNGS = 30;
const RUNGS_PER_TURN = 12;

/** Decorative rotating DNA helix (CSS only, see `.helix` in globals.css). */
export function DnaHelix({ className = '', turnSeconds = 6 }: { className?: string; turnSeconds?: number }) {
  return (
    <div aria-hidden="true" className={`helix pointer-events-none flex-col ${className}`} style={{ '--t': `${turnSeconds}s` } as CSSProperties}>
      {Array.from({ length: RUNGS }, (_, i) => (
        <div key={i} className="helix-rung" style={{ '--d': `${(-i * turnSeconds) / RUNGS_PER_TURN}s` } as CSSProperties}>
          <span className="helix-bar" />
          <span className="helix-dot is-a" />
          <span className="helix-dot is-b" />
        </div>
      ))}
    </div>
  );
}
