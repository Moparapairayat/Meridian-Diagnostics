'use client';

import { useId, useState } from 'react';

/*
 * Smooth line chart of orders per day. Hover or arrow keys move a marker and a
 * value bubble; a visually hidden table carries the same numbers for screen
 * readers. Pure SVG, no chart library.
 */

const W = 420;
const H = 250;
const PAD_X = 14;
const PAD_TOP = 58;
const PAD_BOTTOM = 30;

function label(day: string, style: 'short' | 'long'): string {
  const d = new Date(`${day}T12:00:00+06:00`);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'short',
    ...(style === 'long' ? { weekday: 'short' } : {}),
  }).format(d);
}

/** Catmull-Rom spline through the points, as cubic Bézier segments. */
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function OrderWave({ data }: { data: { day: string; orders: number }[] }) {
  const id = useId();
  const max = Math.max(4, ...data.map((d) => d.orders));
  const step = (W - PAD_X * 2) / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => ({
    x: PAD_X + i * step,
    y: PAD_TOP + (1 - d.orders / max) * (H - PAD_TOP - PAD_BOTTOM),
  }));
  const peak = data.reduce((best, d, i) => (d.orders > data[best].orders ? i : best), 0);
  const [active, setActive] = useState(data.length - 1);
  const [touched, setTouched] = useState(false);
  const shown = touched ? active : peak;
  const line = smoothPath(pts);
  const area = pts.length ? `${line} L ${pts[pts.length - 1].x} ${H - PAD_BOTTOM} L ${pts[0].x} ${H - PAD_BOTTOM} Z` : '';
  const p = pts[shown];
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => PAD_TOP + f * (H - PAD_TOP - PAD_BOTTOM));

  const pick = (clientX: number, rect: DOMRect) => {
    const x = ((clientX - rect.left) / rect.width) * W;
    setActive(Math.min(data.length - 1, Math.max(0, Math.round((x - PAD_X) / step))));
    setTouched(true);
  };

  return (
    <div>
      <div
        tabIndex={0}
        role="group"
        aria-label="Orders per day chart. Use the left and right arrow keys to read each day."
        aria-describedby={`${id}-live`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            setTouched(true);
            setActive((a) => Math.min(data.length - 1, Math.max(0, (touched ? a : shown) + (e.key === 'ArrowRight' ? 1 : -1))));
          }
        }}
        onMouseMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onMouseLeave={() => setTouched(false)}
        className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d6b70" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0d6b70" stopOpacity="0" />
            </linearGradient>
          </defs>
          {grid.map((y) => (
            <line key={y} x1={PAD_X} x2={W - PAD_X} y1={y} y2={y} stroke="var(--color-line)" strokeDasharray="3 5" />
          ))}
          <path d={area} fill={`url(#${id}-fill)`} />
          <path d={line} fill="none" stroke="#0d6b70" strokeWidth="2.75" strokeLinecap="round" />
          {p && (
            <>
              <line x1={p.x} x2={p.x} y1={p.y} y2={H - PAD_BOTTOM} stroke="#e8b038" strokeWidth="2" strokeDasharray="3 4" />
              <circle cx={p.x} cy={p.y} r="7" fill="#fff" stroke="#e8b038" strokeWidth="3" />
            </>
          )}
          {data.map((d, i) =>
            i % 2 === (data.length - 1) % 2 ? (
              <text key={d.day} x={pts[i].x} y={H - 6} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="fill-ink-muted text-[12px]">
                {label(d.day, 'short')}
              </text>
            ) : null,
          )}
        </svg>
        {p && (
          <span
            className={`pointer-events-none absolute -translate-y-full rounded-lg ${p.x / W > 0.8 ? '-translate-x-[85%]' : p.x / W < 0.2 ? '-translate-x-[15%]' : '-translate-x-1/2'} bg-ink px-2.5 py-1.5 text-center text-xs whitespace-nowrap text-white shadow-md`}
            style={{ left: `${(p.x / W) * 100}%`, top: `calc(${(p.y / H) * 100}% - 12px)` }}
          >
            <span className="tabular block text-sm font-bold">{data[shown].orders}</span>
            <span className="block text-[0.68rem] text-white/85">{label(data[shown].day, 'long')}</span>
          </span>
        )}
      </div>
      <p id={`${id}-live`} className="sr-only" aria-live="polite">
        {touched ? `${label(data[shown].day, 'long')}: ${data[shown].orders} orders` : ''}
      </p>
      <table className="sr-only">
        <caption>Orders created per day, last {data.length} days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Orders</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <td>{label(d.day, 'long')}</td>
              <td>{d.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
