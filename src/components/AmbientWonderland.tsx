import type { CSSProperties } from 'react';
import type { AnimationSettings } from '../types/birthday';

interface AmbientWonderlandProps {
  animations: AnimationSettings;
  accentColor: string;
  pinkColor: string;
}

const BALLOONS = [
  { left: '5%', size: 48, dur: '19s', delay: '-2s', color: '#e9b8f2', shine: '#fdf4ff' },
  { left: '16%', size: 38, dur: '23s', delay: '-11s', color: '#f9c2d9', shine: '#fff5f9' },
  { left: '82%', size: 52, dur: '21s', delay: '-5s', color: '#d8b7f5', shine: '#faf5ff' },
  { left: '92%', size: 40, dur: '25s', delay: '-14s', color: '#fbd0e2', shine: '#fff6fa' },
  { left: '70%', size: 34, dur: '27s', delay: '-19s', color: '#f3d9a8', shine: '#fffcf0' },
  { left: '29%', size: 36, dur: '26s', delay: '-8s', color: '#e3cdf7', shine: '#fdfaff' },
];

const BUTTERFLIES = [
  { top: '18%', left: '12%', size: 28, dur: '12s', delay: '0s', fill: '#e59ad0' },
  { top: '28%', left: '84%', size: 30, dur: '14s', delay: '-4s', fill: '#b88ee3' },
  { top: '62%', left: '8%', size: 24, dur: '15s', delay: '-7s', fill: '#f2b1c9' },
  { top: '74%', left: '88%', size: 26, dur: '13s', delay: '-2s', fill: '#caa4ed' },
];

const SPARKLES = [
  { top: '14%', left: '22%', size: 14, dur: '2.8s', delay: '0s' },
  { top: '22%', left: '76%', size: 18, dur: '3.6s', delay: '-1.2s' },
  { top: '38%', left: '10%', size: 12, dur: '3.1s', delay: '-0.8s' },
  { top: '42%', left: '91%', size: 16, dur: '4.1s', delay: '-2.1s' },
  { top: '66%', left: '18%', size: 14, dur: '3.4s', delay: '-1.7s' },
  { top: '78%', left: '74%', size: 15, dur: '2.9s', delay: '-0.4s' },
  { top: '52%', left: '4%', size: 11, dur: '3.9s', delay: '-2.6s' },
  { top: '10%', left: '54%', size: 12, dur: '3.3s', delay: '-1.5s' },
];

const PETALS = [
  { left: '8%', size: 12, dur: '16s', delay: '-3s', kind: 'petal' as const },
  { left: '24%', size: 14, dur: '19s', delay: '-9s', kind: 'heart' as const },
  { left: '43%', size: 10, dur: '21s', delay: '-5s', kind: 'petal' as const },
  { left: '61%', size: 13, dur: '18s', delay: '-13s', kind: 'heart' as const },
  { left: '79%', size: 12, dur: '17s', delay: '-7s', kind: 'petal' as const },
  { left: '93%', size: 14, dur: '22s', delay: '-1s', kind: 'petal' as const },
];

/**
 * Ambient layered birthday wonderland background elements:
 * floating pastel balloons, fluttering SVG butterflies, twinkling stars,
 * and drifting flower petals/hearts. Pointer-events disabled so scrolling
 * and clicking always stay silky smooth.
 */
export function AmbientWonderland({ animations, accentColor, pinkColor }: AmbientWonderlandProps) {
  if (animations.reducedMotion) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Floating pastel balloons */}
      {animations.balloons &&
        BALLOONS.map((b, i) => (
          <div
            key={`balloon-${i}`}
            className="animate-balloon-rise absolute bottom-0 opacity-0"
            style={
              {
                left: b.left,
                '--dur': b.dur,
                '--delay': b.delay,
              } as CSSProperties
            }
          >
            <svg width={b.size} height={b.size * 1.48} viewBox="0 0 60 90" fill="none">
              <defs>
                <radialGradient id={`blg-${i}`} cx="34%" cy="30%" r="68%">
                  <stop offset="0%" stopColor={b.shine} />
                  <stop offset="100%" stopColor={b.color} />
                </radialGradient>
              </defs>
              <path
                d="M30 56 C32 66, 26 74, 30 88"
                stroke="rgba(143,78,176,0.34)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <ellipse cx="30" cy="28" rx="22" ry="26" fill={`url(#blg-${i})`} />
              <polygon points="27,53 33,53 30,57" fill={b.color} />
              <ellipse
                cx="22"
                cy="18"
                rx="4.2"
                ry="8"
                transform="rotate(-22 22 18)"
                fill="rgba(255,255,255,0.68)"
              />
            </svg>
          </div>
        ))}

      {/* Fluttering pastel butterflies */}
      {animations.butterflies &&
        BUTTERFLIES.map((bf, i) => (
          <div
            key={`butterfly-${i}`}
            className="animate-butterfly absolute opacity-75"
            style={
              {
                top: bf.top,
                left: bf.left,
                '--dur': bf.dur,
                '--delay': bf.delay,
              } as CSSProperties
            }
          >
            <svg
              width={bf.size}
              height={bf.size}
              viewBox="0 0 40 40"
              fill="none"
              className="animate-wing"
            >
              <path
                d="M20 20 C12 6, 2 10, 6 20 C8 25, 14 26, 20 22 Z"
                fill={bf.fill}
                fillOpacity="0.82"
              />
              <path
                d="M20 20 C28 6, 38 10, 34 20 C32 25, 26 26, 20 22 Z"
                fill={bf.fill}
                fillOpacity="0.82"
              />
              <path
                d="M20 22 C13 24, 9 32, 15 33 C18 33, 19 28, 20 24 Z"
                fill={bf.fill}
                fillOpacity="0.62"
              />
              <path
                d="M20 22 C27 24, 31 32, 25 33 C22 33, 21 28, 20 24 Z"
                fill={bf.fill}
                fillOpacity="0.62"
              />
              <line
                x1="20"
                y1="14"
                x2="20"
                y2="29"
                stroke="#5c3572"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        ))}

      {/* Twinkling four-point stars */}
      {animations.sparkles &&
        SPARKLES.map((s, i) => (
          <div
            key={`spark-${i}`}
            className="animate-twinkle absolute"
            style={
              {
                top: s.top,
                left: s.left,
                '--dur': s.dur,
                '--delay': s.delay,
              } as CSSProperties
            }
          >
            <svg width={s.size} height={s.size} viewBox="0 0 24 24" fill="none">
              <path
                d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z"
                fill={i % 2 === 0 ? '#f4c76b' : pinkColor}
                fillOpacity="0.72"
              />
            </svg>
          </div>
        ))}

      {/* Drifting flower petals & tiny hearts */}
      {animations.petals &&
        PETALS.map((p, i) => (
          <div
            key={`petal-${i}`}
            className="animate-petal-drift absolute top-0 opacity-0"
            style={
              {
                left: p.left,
                '--dur': p.dur,
                '--delay': p.delay,
              } as CSSProperties
            }
          >
            {p.kind === 'heart' ? (
              <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 21 C12 21 3 14.6 3 8.8 C3 5.8 5.4 3.5 8.2 3.5 C10 3.5 11.4 4.5 12 5.9 C12.6 4.5 14 3.5 15.8 3.5 C18.6 3.5 21 5.8 21 8.8 C21 14.6 12 21 12 21 Z"
                  fill={pinkColor}
                  fillOpacity="0.58"
                />
              </svg>
            ) : (
              <svg width={p.size} height={p.size} viewBox="0 0 20 20" fill="none">
                <ellipse
                  cx="10"
                  cy="10"
                  rx="5"
                  ry="8.5"
                  fill={i % 2 === 0 ? accentColor : '#f5b3cd'}
                  fillOpacity="0.34"
                />
              </svg>
            )}
          </div>
        ))}
    </div>
  );
}

/**
 * Delicate warm fairy-light string garland stretched along the top of a stage.
 */
export function FairyLightsGarland({ className = '' }: { className?: string }) {
  const bulbs = [8, 16, 25, 34, 43, 52, 61, 70, 79, 88, 95];
  return (
    <div className={`pointer-events-none select-none overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1200 72" preserveAspectRatio="none" className="w-full h-14 md:h-16">
        <path
          d="M0 10 Q 300 58 600 18 T 1200 12"
          stroke="rgba(120, 74, 145, 0.28)"
          strokeWidth="1.8"
          fill="none"
        />
        {bulbs.map((pct, idx) => {
          const x = (pct / 100) * 1200;
          const y =
            pct < 50
              ? 10 + Math.sin((pct / 50) * Math.PI) * 28
              : 14 + Math.sin(((pct - 50) / 50) * Math.PI) * 24;
          const colors = ['#ffe59e', '#ffc8e2', '#e7c6ff', '#fff0be'];
          const color = colors[idx % colors.length];
          return (
            <g key={pct}>
              <circle cx={x} cy={y + 8} r="13" fill={color} fillOpacity="0.28" />
              <circle
                cx={x}
                cy={y + 8}
                r="5.2"
                fill={color}
                className="animate-twinkle"
                style={{ '--dur': `${2.4 + (idx % 4) * 0.55}s`, '--delay': `-${idx * 0.3}s` } as CSSProperties}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
