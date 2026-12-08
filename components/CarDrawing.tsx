'use client';

import { useId } from 'react';
import type { CarSpec, DrawingView, WheelStyle } from '@/lib/car-drawings';

interface Props {
  spec: CarSpec;
  view: DrawingView;
  paint: string; // body colour hex
  className?: string;
}

const GY = 1800; // ground line in SVG units (mm)
const f = (n: number) => Math.round(n);
/** Point helper: x in mm, y in mm above ground → SVG coords. */
const P = (x: number, y: number) => `${f(x)} ${f(GY - y)}`;
/** Closed polygon through points given as [x, height]. */
const poly = (...pts: [number, number][]) => `M ${pts.map(([x, y]) => P(x, y)).join(' L ')} Z`;

const GLASS_TOP = '#33404f';
const GLASS_BOTTOM = '#07090c';
const CHROME = '#dfe3e8';
const SATIN = '#8a9199';
const TRIM = '#0a0b0d';
const AMBER = '#e39a3b';
const CLEAR = '#e9edf1';

const lampStroke = { stroke: '#000', strokeOpacity: 0.55, strokeWidth: 6 } as const;

// ---------------------------------------------------------------------------
// Shared defs: paint shading, glass, lamps, shadow
// ---------------------------------------------------------------------------

function Defs({ id, paint }: { id: string; paint: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.30" />
        <stop offset="0.38" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="0.52" stopColor="#000" stopOpacity="0.04" />
        <stop offset="1" stopColor="#000" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.45" stopColor="#fff" stopOpacity="0.16" />
        <stop offset="0.6" stopColor="#fff" stopOpacity="0.02" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={GLASS_TOP} />
        <stop offset="1" stopColor={GLASS_BOTTOM} />
      </linearGradient>
      <linearGradient id={`${id}-glare`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0.25" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.42" stopColor="#fff" stopOpacity="0.13" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-head`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4f8fc" />
        <stop offset="1" stopColor="#9aa6b2" />
      </linearGradient>
      <linearGradient id={`${id}-tail`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff3b47" />
        <stop offset="1" stopColor="#7a0710" />
      </linearGradient>
      <linearGradient id={`${id}-smoke`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a1016" />
        <stop offset="1" stopColor="#1e0306" />
      </linearGradient>
      <radialGradient id={`${id}-rim`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#f2f4f6" />
        <stop offset="0.7" stopColor="#a9b0b8" />
        <stop offset="1" stopColor="#6d747c" />
      </radialGradient>
      <filter id={`${id}-blur`} x="-20%" y="-200%" width="140%" height="500%">
        <feGaussianBlur stdDeviation="28" />
      </filter>
      <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="10" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <style>{`.paint-${id}{fill:${paint};transition:fill .6s cubic-bezier(.22,1,.36,1)}`}</style>
    </defs>
  );
}

/** Body outline filled with paint, then shaded with gradient overlays. */
function PaintedBody({ id, d, bbox }: { id: string; d: string; bbox: [number, number, number, number] }) {
  const [x, y, w, h] = bbox;
  return (
    <g>
      <clipPath id={`${id}-clip`}>
        <path d={d} />
      </clipPath>
      <path d={d} className={`paint-${id}`} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-shade)`} />
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-sheen)`} />
      </g>
      <path d={d} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="6" />
    </g>
  );
}

/** A glowing LED line. */
function Led({ id, d, w = 10, color = '#fff' }: { id: string; d: string; w?: number; color?: string }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-glow)`} />;
}

// ---------------------------------------------------------------------------
// Side view
// ---------------------------------------------------------------------------

function Wheel({ cx, cy, tyre, rim, style, id }: {
  cx: number; cy: number; tyre: number; rim: number; style: WheelStyle; id: string;
}) {
  const tr = tyre / 2;
  const rr = rim / 2;
  const metal = `url(#${id}-rim)`;
  let face: React.ReactNode;
  if (style === 'aero') {
    face = (
      <g>
        <circle cx={cx} cy={cy} r={rr - 8} fill={metal} />
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          return (
            <line
              key={i}
              x1={cx + Math.cos(a) * rr * 0.42} y1={cy + Math.sin(a) * rr * 0.42}
              x2={cx + Math.cos(a + 0.25) * rr * 0.8} y2={cy + Math.sin(a + 0.25) * rr * 0.8}
              stroke="#2b2d31" strokeWidth={34} strokeLinecap="round"
            />
          );
        })}
      </g>
    );
  } else {
    const n = style === 'multi' ? 10 : style === 'mesh' ? 16 : 5;
    const pair = style === 'multi' ? [-0.07, 0.07] : style === 'mesh' ? [0] : [-0.11, 0.11];
    const w = style === 'multi' ? 20 : style === 'mesh' ? 12 : 30;
    face = (
      <g>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          return pair.map((o) => (
            <line
              key={`${i}${o}`}
              x1={cx + Math.cos(a + o * 2.2) * 58} y1={cy + Math.sin(a + o * 2.2) * 58}
              x2={cx + Math.cos(a + o) * (rr - 12)} y2={cy + Math.sin(a + o) * (rr - 12)}
              stroke={metal} strokeWidth={w} strokeLinecap="round"
            />
          ));
        })}
        {style === 'mesh' && <circle cx={cx} cy={cy} r={rr * 0.62} fill="none" stroke={metal} strokeWidth="10" />}
      </g>
    );
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={tr} fill="#0c0c0e" />
      <circle cx={cx} cy={cy} r={tr - 16} fill="none" stroke="#1d1e22" strokeWidth="18" />
      <circle cx={cx} cy={cy} r={rr + 6} fill="#16171a" />
      <circle cx={cx} cy={cy} r={rr * 0.8} fill="#5d6268" />
      <circle cx={cx} cy={cy} r={rr * 0.8} fill="none" stroke="#454a50" strokeWidth="10" strokeDasharray="6 14" />
      <path
        d={`M ${cx + rr * 0.42} ${cy - rr * 0.62} A ${rr * 0.75} ${rr * 0.75} 0 0 1 ${cx + rr * 0.72} ${cy - rr * 0.2}`}
        stroke="#2b2d31" strokeWidth="48" strokeLinecap="round" fill="none"
      />
      {face}
      <circle cx={cx} cy={cy} r={rr} fill="none" stroke={metal} strokeWidth="16" />
      <circle cx={cx} cy={cy} r={66} fill={metal} />
      <circle cx={cx} cy={cy} r={26} fill="#2a2c30" />
    </g>
  );
}

function SideView({ s, id }: { s: CarSpec; id: string }) {
  const L = s.length;
  const H = s.height;
  const lo = s.sill;
  const fa = s.frontOverhang;
  const ra = fa + s.wheelbase;
  const tr = s.tyre / 2;
  const archR = tr + 40;
  const yA = Math.max(tr, lo + 18); // where the arch meets the sill
  const dx = Math.sqrt(Math.max(0, archR * archR - (yA - tr) ** 2));
  const [bf, br] = s.belt;
  const [hx, hy] = s.hoodRear;
  const aX = hx + 70;
  const cEnd = s.dloRear;
  const beltAt = (x: number) => bf + ((br - bf) * (x - aX)) / (cEnd - aX);
  const n = s.noseTop;
  const t = s.tailTop;
  const rf = s.roofFront;
  const rr = s.roofRear;
  const upright = s.tail === 'wagon' || s.tail === 'box';

  // ---- body silhouette ----
  let d = `M ${P(70, lo)} C ${P(15, lo + 30)} ${P(0, lo + 160)} ${P(8, n - 90)} `;
  d += `Q ${P(14, n)} ${P(150, n + 38)} `;
  d += `Q ${P(hx * 0.55, hy - 12)} ${P(hx, hy)} `;
  if (s.open) {
    // Roof down: the body top runs along the cockpit rim
    d += `L ${P(aX + 40, bf + 10)} L ${P(cEnd, br + 10)} `;
    d += `Q ${P(s.deck[0] - 150, br + 15)} ${P(s.deck[0], s.deck[1])} `;
    d += `Q ${P(L - 250, t + 14)} ${P(L - 70, t)} `;
  } else {
    d += `Q ${P(rf - Math.min(270, (rf - hx) * 0.45), H - 22)} ${P(rf, H)} `;
    d += `Q ${P((rf + rr) / 2, H + 10)} ${P(rr, H - 12)} `;
    if (s.tail === 'notch') {
      d += `C ${P(rr + 320, H - 40)} ${P(s.deck[0] - 270, s.deck[1] + 120)} ${P(s.deck[0], s.deck[1])} `;
      d += `Q ${P(L - 250, t + 14)} ${P(L - 70, t)} `;
    } else if (s.tail === 'fastback') {
      d += `C ${P(rr + 560, H - 70)} ${P(s.deck[0] - 380, s.deck[1] + 95)} ${P(s.deck[0], s.deck[1])} `;
      d += `Q ${P(L - 220, t + 10)} ${P(L - 60, t)} `;
    } else if (s.tail === 'hatch') {
      d += `C ${P(Math.min(rr + 520, L - 220), H - 30)} ${P(Math.max(rr + 200, L - 520), s.deck[1] + 110)} ${P(L - 120, s.deck[1])} `;
      d += `L ${P(L - 55, t)} `;
    } else if (s.tail === 'wagon') {
      d += `C ${P(rr + (L - rr) * 0.55, H - 6)} ${P(L - 40, H - 50)} ${P(s.deck[0], s.deck[1])} `;
      d += `L ${P(L - 45, t)} `;
    } else {
      d += `L ${P(L - 60, H - 12)} Q ${P(L - 5, H - 10)} ${P(L - 12, H - 80)} L ${P(L - 15, t)} `;
    }
  }
  d += `Q ${P(L + 6, t - 30)} ${P(L - 4, t - 250)} L ${P(L - 16, lo + 160)} Q ${P(L - 10, lo + 30)} ${P(L - 90, lo + 2)} `;
  d += `L ${P(ra + dx + 25, lo + 18)} L ${P(ra + dx, yA)} `;
  d += `A ${archR} ${archR} 0 0 0 ${P(ra - dx, yA)} L ${P(ra - dx - 18, lo + 30)} `;
  d += `L ${P(fa + dx + 18, lo + 30)} L ${P(fa + dx, yA)} `;
  d += `A ${archR} ${archR} 0 0 0 ${P(fa - dx, yA)} L ${P(fa - dx - 22, lo + 18)} Z`;

  // ---- side glass (DLO) ----
  let dlo = `M ${P(aX, bf + 18)} Q ${P(Math.max(aX + 20, rf - 190), H - 92)} ${P(rf + 40, H - 72)} `;
  if (upright) {
    dlo += `Q ${P((rf + cEnd) / 2, H - 60)} ${P(cEnd - 60, H - 84)} `;
    dlo += `Q ${P(cEnd + 10, H - 90)} ${P(cEnd, H - 180)} L ${P(cEnd - 20, br + 18)} `;
  } else {
    dlo += `Q ${P((rf + rr) / 2, H - 60)} ${P(rr - 30, H - 84)} `;
    if (s.hofmeisterKink) {
      dlo += `C ${P(rr + (cEnd - rr) * 0.45, H - 110)} ${P(cEnd + 50, br + 230)} ${P(cEnd, br + 150)} `;
      dlo += `Q ${P(cEnd - 12, br + 22)} ${P(cEnd - 170, br + 18)} `;
    } else {
      dlo += `C ${P(rr + (cEnd - rr) * 0.5, H - 120)} ${P(cEnd - 60, br + 120)} ${P(cEnd, br + 18)} `;
    }
  }
  dlo += `L ${P(aX, bf + 18)} Z`;

  const bp = s.bPillar;
  const by = beltAt(bp);
  const de = s.doorEnd;
  const frontEdge = aX - 25 < fa + dx + 60 ? null : aX - 25;
  const frontLine = frontEdge === null
    ? `M ${P(fa + dx + 60, bf - 10)} L ${P(fa + dx + 60, lo + 60)}`
    : `M ${P(frontEdge, bf - 10)} Q ${P(frontEdge - 15, lo + 330)} ${P(fa + dx + 70, lo + 60)}`;
  const handles = s.doors === 2 ? [bp - 300] : [bp - 300, de - 340].filter((x, i) => i === 0 || x > bp + 120);

  // Windshield of a car with the roof down
  const wsRun = (rf - hx) * 0.8;
  const windshield = poly([hx + 20, hy + 6], [hx + wsRun, H - 40], [hx + wsRun + 70, H - 40], [hx + 110, hy + 6]);

  const R2 = archR + 24;
  const arch = (cx: number) => {
    const d2 = Math.sqrt(Math.max(0, R2 * R2 - (yA - tr) ** 2));
    return `M ${P(cx + d2, yA)} A ${R2} ${R2} 0 0 0 ${P(cx - d2, yA)}`;
  };

  return (
    <svg viewBox={`-260 ${GY - H - 140} ${L + 520} ${H + 260}`} className="h-full w-full overflow-visible">
      {/* Ground shadow */}
      <ellipse cx={L / 2} cy={GY + 4} rx={L * 0.5} ry={48} fill="#000" opacity="0.7" filter={`url(#${id}-blur)`} />
      <ellipse cx={fa} cy={GY} rx={tr * 0.9} ry={14} fill="#000" opacity="0.8" />
      <ellipse cx={ra} cy={GY} rx={tr * 0.9} ry={14} fill="#000" opacity="0.8" />

      {/* Wheel wells */}
      <circle cx={fa} cy={GY - tr} r={archR - 6} fill="#050506" />
      <circle cx={ra} cy={GY - tr} r={archR - 6} fill="#050506" />

      {/* Open-top: seats and windshield sit behind the body */}
      {s.open && (
        <g>
          {[bp - 330, bp - 330 + Math.min(700, (cEnd - bp) * 0.9 + 250)].slice(0, s.body === 'roadster' || s.body === 'mid' ? 1 : 2).map((x) => (
            <rect key={x} x={x} y={GY - (bf + 260)} width={150} height={300} rx={60} fill="#15161a" />
          ))}
          <path d={windshield} fill={`url(#${id}-glass)`} stroke={TRIM} strokeWidth="14" strokeLinejoin="round" />
        </g>
      )}

      <PaintedBody id={id} d={d} bbox={[-50, GY - H - 40, L + 100, H + 80]} />

      {/* Shoulder line + lower crease */}
      <path d={`M ${P(260, n + 40)} Q ${P(L * 0.5, bf - 55)} ${P(L - 170, t - 95)}`} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="7" />
      <path d={`M ${P(260, n + 34)} Q ${P(L * 0.5, bf - 62)} ${P(L - 170, t - 102)}`} fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="5" />
      <path d={`M ${P(fa + dx + 60, lo + 200)} Q ${P((fa + ra) / 2, lo + 230)} ${P(ra - dx - 40, lo + 250)}`} fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="6" />

      {/* Side skirt / SUV cladding */}
      {s.cladding ? (
        <g fill="none" stroke="#141518" strokeWidth="46">
          <path d={arch(fa)} />
          <path d={arch(ra)} />
          <path d={`M ${P(fa + dx + 20, lo + 35)} L ${P(ra - dx - 20, lo + 35)}`} strokeWidth="70" />
        </g>
      ) : (
        <path d={`M ${P(fa + dx + 20, lo + 30)} L ${P(ra - dx - 20, lo + 30)} L ${P(ra - dx - 30, lo + 100)} L ${P(fa + dx + 30, lo + 100)} Z`} fill="#000" opacity="0.4" />
      )}

      {/* Glass */}
      {s.open ? (
        <path d={`M ${P(aX + 40, bf + 10)} L ${P(cEnd, br + 10)}`} stroke={TRIM} strokeWidth="18" strokeLinecap="round" />
      ) : (
        <g>
          <clipPath id={`${id}-dlo`}>
            <path d={dlo} />
          </clipPath>
          <path d={dlo} fill={`url(#${id}-glass)`} />
          <g clipPath={`url(#${id}-dlo)`}>
            <rect x={aX} y={GY - H} width={cEnd - aX} height={H - bf} fill={`url(#${id}-glare)`} />
            {s.doors === 4 ? (
              <path d={poly([bp - 42, by], [bp + 42, by], [bp + 6, H], [bp - 70, H])} fill={TRIM} />
            ) : (
              <path d={poly([bp - 12, by], [bp + 12, by], [bp - 30, H], [bp - 54, H])} fill={TRIM} opacity="0.9" />
            )}
            {s.doors === 4 && de < cEnd - 90 && (
              <path d={poly([de - 40, beltAt(de)], [de + 30, beltAt(de)], [de + 10, H], [de - 60, H])} fill={TRIM} />
            )}
          </g>
          <path d={dlo} fill="none" stroke={CHROME} strokeOpacity="0.55" strokeWidth="9" />
        </g>
      )}

      {/* Roof rails */}
      {s.rails && !s.open && (
        <g>
          <path d={`M ${P(rf + 140, H + 22)} L ${P(Math.min(rr, cEnd) - 40, H + 22)}`} stroke={SATIN} strokeWidth="22" strokeLinecap="round" />
          {[rf + 160, Math.min(rr, cEnd) - 60].map((x) => (
            <rect key={x} x={x - 30} y={GY - H - 30} width={60} height={34} rx={8} fill={TRIM} />
          ))}
        </g>
      )}

      {/* Door shut lines + handles */}
      <g fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="5">
        <path d={frontLine} />
        <path d={`M ${P(bp - 45, by - 5)} L ${P(bp - 45, lo + 50)}`} />
        {s.doors === 4 && (
          <path d={`M ${P(de, beltAt(de) - 5)} Q ${P(ra - dx + 70, lo + 330)} ${P(ra - dx - 30, lo + 70)}`} />
        )}
      </g>
      {handles.map((x) => (
        <rect key={x} x={x} y={GY - beltAt(x) + 95} width={160} height={26} rx={13} fill="#000" opacity="0.35" />
      ))}

      {/* Mirror */}
      <path
        d={`M ${P(aX + 10, bf + 24)} Q ${P(aX + 30, bf + 150)} ${P(aX + 160, bf + 150)} Q ${P(aX + 250, bf + 140)} ${P(aX + 240, bf + 70)} Q ${P(aX + 200, bf + 20)} ${P(aX + 60, bf + 20)} Z`}
        className={`paint-${id}`} stroke="#000" strokeOpacity="0.35" strokeWidth="5"
      />

      {/* Head- and tail-light slivers */}
      <path d={`M ${P(28, n - 30)} Q ${P(160, n - 5)} ${P(360, n + 18)} L ${P(330, n - 55)} Q ${P(150, n - 90)} ${P(22, n - 125)} Z`} fill={`url(#${id}-head)`} stroke="#000" strokeOpacity="0.4" strokeWidth="5" />
      <path d={`M ${P(L - 330, t - 40)} L ${P(L - 45, t - 38)} Q ${P(L - 8, t - 90)} ${P(L - 16, t - 165)} L ${P(L - 300, t - 135)} Z`} fill={`url(#${id}-tail)`} stroke="#000" strokeOpacity="0.4" strokeWidth="5" />

      {/* Bumper vents */}
      <path d={poly([40, lo + 60], [260, lo + 60], [250, lo + 140], [55, lo + 150])} fill="#000" opacity="0.45" />

      <Wheel cx={fa} cy={GY - tr} tyre={s.tyre} rim={s.rim} style={s.wheelStyle} id={id} />
      <Wheel cx={ra} cy={GY - tr} tyre={s.tyre} rim={s.rim} style={s.wheelStyle} id={id} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Front / rear shared silhouette
// ---------------------------------------------------------------------------

const roofHalf = (s: CarSpec) => Math.min(s.width * s.roofW, s.width / 2 - 175);

function endOutline(s: CarSpec, belt: number) {
  const h = s.width / 2;
  const H = s.height;
  const lo = s.sill;
  const bot = lo - 40;
  const roof = roofHalf(s);
  const top = s.open
    ? [`Q ${P(0, belt + 40)} ${P(h - 160, belt + 14)}`]
    : [`L ${P(-roof, H - 45)}`, `Q ${P(0, H + 10)} ${P(roof, H - 45)}`, `L ${P(h - 160, belt + 14)}`];
  return [
    `M ${P(-h + 80, bot)}`,
    `Q ${P(-h - 6, bot + 30)} ${P(-h, lo + 250)}`,
    `Q ${P(-h + 6, belt - 90)} ${P(-h + 70, belt)}`,
    `L ${P(-h + 160, belt + 14)}`,
    ...top,
    `L ${P(h - 70, belt)}`,
    `Q ${P(h - 6, belt - 90)} ${P(h, lo + 250)}`,
    `Q ${P(h + 6, bot + 30)} ${P(h - 80, bot)}`,
    'Z',
  ].join(' ');
}

function EndFrame({ s, id, belt, rear, children }: { s: CarSpec; id: string; belt: number; rear?: boolean; children: React.ReactNode }) {
  const h = s.width / 2;
  const H = s.height;
  const tr = s.tyre / 2;
  const lo = s.sill;
  const roof = roofHalf(s);
  const gTop = s.body === 'van' || s.body === 'minivan' ? H - 220 : s.body === 'box' ? H - 120 : H - 75;
  const glass = s.open
    ? `M ${P(-h + 230, belt + 30)} L ${P(-roof + 10, H - 60)} Q ${P(0, H - 45)} ${P(roof - 10, H - 60)} L ${P(h - 230, belt + 30)} Z`
    : `M ${P(-h + 210, belt + 40)} L ${P(-roof + 30, gTop)} Q ${P(0, gTop + 33)} ${P(roof - 30, gTop)} L ${P(h - 210, belt + 40)} Q ${P(0, belt + 62)} ${P(-h + 210, belt + 40)} Z`;
  const mirror = `M ${P(h - 50, belt + 22)} Q ${P(h + 60, belt + 10)} ${P(h + 125, belt + 60)} Q ${P(h + 140, belt + 155)} ${P(h + 65, belt + 155)} Q ${P(h - 10, belt + 145)} ${P(h - 45, belt + 90)} Z`;

  return (
    <svg viewBox={`${-h - 300} ${GY - H - 120} ${s.width + 600} ${H + 230}`} className="h-full w-full overflow-visible">
      <ellipse cx={0} cy={GY + 4} rx={h * 1.05} ry={46} fill="#000" opacity="0.75" filter={`url(#${id}-blur)`} />
      {/* Tyres */}
      {[-1, 1].map((k) => (
        <rect key={k} x={(k * s.track) / 2 - 118} y={GY - tr * 1.05} width={236} height={tr * 1.05} rx={42} fill="#0c0c0e" />
      ))}
      {/* Open-top: windshield first, the body hides its base */}
      {s.open && (
        <g>
          <path d={glass} fill={`url(#${id}-glass)`} stroke={TRIM} strokeWidth="16" strokeLinejoin="round" opacity={rear ? 0.75 : 1} />
          {rear && (
            <Pair>
              <rect x={h * 0.22} y={GY - belt - 300} width={h * 0.4} height={330} rx={90} fill="#15161a" />
            </Pair>
          )}
        </g>
      )}
      <PaintedBody id={id} d={endOutline(s, belt)} bbox={[-h - 20, GY - H - 30, s.width + 40, H + 60]} />
      {s.cladding && <path d={poly([-h + 40, lo + 30], [h - 40, lo + 30], [h - 80, lo - 40], [-h + 80, lo - 40])} fill="#141518" />}
      {!s.open && (
        <g>
          <clipPath id={`${id}-glassclip`}>
            <path d={glass} />
          </clipPath>
          <path d={glass} fill={`url(#${id}-glass)`} />
          <rect clipPath={`url(#${id}-glassclip)`} x={-h} y={GY - H} width={s.width} height={H - belt} fill={`url(#${id}-glare)`} />
          <path d={glass} fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="8" />
        </g>
      )}
      {[1, -1].map((k) => (
        <path key={k} d={mirror} transform={`scale(${k} 1)`} className={`paint-${id}`} stroke="#000" strokeOpacity="0.4" strokeWidth="5" />
      ))}
      {children}
    </svg>
  );
}

/** Draw children on the right half and mirror them to the left. */
function Pair({ children }: { children: React.ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform="scale(-1 1)">{children}</g>
    </>
  );
}

function Plate({ y }: { y: number }) {
  return <rect x={-260} y={GY - y - 110} width={520} height={110} rx={14} fill="#e7eaee" stroke="#000" strokeOpacity="0.4" strokeWidth="6" />;
}

/** Plain ring badge (no maker logo). */
function Ring({ y, r }: { y: number; r: number }) {
  return <circle cx={0} cy={GY - y} r={r} fill={TRIM} stroke={CHROME} strokeWidth={Math.max(8, r * 0.16)} />;
}

// ---------------------------------------------------------------------------
// Front view: grille + headlamps + bumper
// ---------------------------------------------------------------------------

function Kidney({ x, w, top, bottom, rx, bars = 'v', glow, id }: {
  x: number; w: number; top: number; bottom: number; rx: number; bars?: 'v' | 'h'; glow?: boolean; id: string;
}) {
  const hgt = top - bottom;
  return (
    <g>
      <rect x={x} y={GY - top} width={w} height={hgt} rx={Math.min(rx, w / 2)} fill={TRIM} stroke={CHROME} strokeWidth="16" />
      {bars === 'v'
        ? Array.from({ length: Math.max(1, Math.floor((w - 20) / 34)) }, (_, i) => (
            <line key={i} x1={x + 24 + i * 34} x2={x + 24 + i * 34} y1={GY - top + 18} y2={GY - bottom - 18} stroke="#2a2d31" strokeWidth="8" />
          ))
        : Array.from({ length: Math.max(1, Math.floor((hgt - 20) / 40)) }, (_, i) => (
            <line key={i} x1={x + 18} x2={x + w - 18} y1={GY - top + 30 + i * 40} y2={GY - top + 30 + i * 40} stroke="#2a2d31" strokeWidth="10" />
          ))}
      {glow && (
        <rect x={x} y={GY - top} width={w} height={hgt} rx={Math.min(rx, w / 2)} fill="none" stroke="#f3f7fb" strokeWidth="6" filter={`url(#${id}-glow)`} />
      )}
    </g>
  );
}

function FrontGrille({ s, id }: { s: CarSpec; id: string }) {
  const n = s.noseTop;
  const lo = s.sill;
  const g = s.grilleScale;
  const k = (x: number, w: number, top: number, height: number, rx: number, bars: 'v' | 'h' = 'v', glow = false) => (
    <Pair>
      <Kidney x={x * g} w={w * g} top={top} bottom={top - height * g} rx={rx} bars={bars} glow={glow} id={id} />
    </Pair>
  );
  // Mercedes / Audi grilles are drawn at a reference width and stretched to the car
  const sx = s.width / 1880;
  const wide = (node: React.ReactNode) => <g transform={`scale(${sx.toFixed(3)} 1)`}>{node}</g>;
  const mbShape = `M ${P(-360, n - 8)} L ${P(360, n - 8)} Q ${P(405, n - 20)} ${P(385, n - 80)} L ${P(335, n - 230)} Q ${P(322, n - 252)} ${P(290, n - 252)} L ${P(-290, n - 252)} Q ${P(-322, n - 252)} ${P(-335, n - 230)} L ${P(-385, n - 80)} Q ${P(-405, n - 20)} ${P(-360, n - 8)} Z`;
  const clipped = (shape: string, node: React.ReactNode) => (
    <g>
      <clipPath id={`${id}-grille`}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill={TRIM} />
      <g clipPath={`url(#${id}-grille)`}>{node}</g>
    </g>
  );
  const dots = (x0: number, x1: number, y0: number, y1: number, step: number, r: number, fill: string) => {
    const out: React.ReactNode[] = [];
    for (let y = y0, row = 0; y > y1; y -= step, row++) {
      for (let x = x0 + (row % 2 ? step / 2 : 0); x < x1; x += step) {
        out.push(<circle key={`${x}-${y}`} cx={x} cy={GY - y} r={r} fill={fill} />);
      }
    }
    return out;
  };
  const vbars = (x0: number, x1: number, y0: number, y1: number, step: number, w: number, color: string) =>
    Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => (
      <line key={i} x1={x0 + i * step} x2={x0 + i * step} y1={GY - y0} y2={GY - y1} stroke={color} strokeWidth={w} />
    ));
  const hbars = (x0: number, x1: number, ys: number[], w: number, color: string) =>
    ys.map((y) => <line key={y} x1={x0} x2={x1} y1={GY - y} y2={GY - y} stroke={color} strokeWidth={w} />);

  switch (s.grille) {
    case 'kidney-classic':
      return k(22, 118, n + 10, 215, 42);
    case 'kidney-90s':
      return k(24, 150, n + 5, 155, 62);
    case 'kidney-small':
      return k(28, 150, n - 2, 173, 55);
    case 'kidney-f':
      return k(18, 186, n - 8, 152, 48);
    case 'kidney-g':
      return k(10, 236, n + 10, 210, 62);
    case 'kidney-vert':
      return k(14, 196, n + 20, Math.min(480, (n + 20 - lo - 70) / g), 70, 'h');
    case 'kidney-xl':
      return k(8, 270, n + 20, 280, 70, 'v', true);
    case 'mb-hood':
      return (
        <g>
          <rect x={-185} y={GY - (n + 50)} width={370} height={230} rx={14} fill={TRIM} stroke={CHROME} strokeWidth="26" />
          {vbars(-150, 150, n + 30, n - 165, 30, 10, '#3a3d42')}
          <rect x={-185} y={GY - (n + 62)} width={370} height={36} rx={10} fill={CHROME} />
          <circle cx={0} cy={GY - (n + 110)} r={30} fill="none" stroke={CHROME} strokeWidth="9" />
        </g>
      );
    case 'mb-hood3':
      return wide(
        <g>
          <path d={poly([-250, n + 25], [250, n + 25], [225, n - 215], [-225, n - 215])} fill={TRIM} stroke={CHROME} strokeWidth="18" strokeLinejoin="round" />
          {hbars(-232, 232, [n - 35, n - 95, n - 155], 14, CHROME)}
          <circle cx={0} cy={GY - (n + 85)} r={28} fill="none" stroke={CHROME} strokeWidth="8" />
        </g>,
      );
    case 'mb-star':
      return wide(
        <g>
          <path d={mbShape} fill={TRIM} stroke={CHROME} strokeWidth="16" />
          {hbars(-345, 345, [n - 95, n - 165], 16, CHROME)}
          <Ring y={n - 125} r={84} />
        </g>,
      );
    case 'mb-diamond':
      return wide(
        <g>
          {clipped(mbShape, dots(-380, 380, n - 25, n - 252, 38, 7, CHROME))}
          <path d={mbShape} fill="none" stroke={SATIN} strokeWidth="14" />
          <line x1={-345} x2={345} y1={GY - (n - 125)} y2={GY - (n - 125)} stroke={CHROME} strokeWidth="14" />
          <Ring y={n - 125} r={80} />
        </g>,
      );
    case 'mb-pana':
      return wide(
        <g>
          {clipped(mbShape, vbars(-380, 380, n, n - 252, 34, 10, CHROME))}
          <path d={mbShape} fill="none" stroke={CHROME} strokeWidth="14" />
          <Ring y={n - 125} r={72} />
        </g>,
      );
    case 'mb-eq': {
      const w = s.width / 2 - 360;
      const panel = `M ${P(-w, n - 10)} L ${P(w, n - 10)} Q ${P(w + 60, n - 100)} ${P(w, n - 200)} L ${P(-w, n - 200)} Q ${P(-w - 60, n - 100)} ${P(-w, n - 10)} Z`;
      return (
        <g>
          {clipped(panel, dots(-w - 60, w + 60, n - 30, n - 200, 46, 6, '#2c3038'))}
          <path d={panel} fill="none" stroke="#2a2d33" strokeWidth="10" />
          <Ring y={n - 105} r={70} />
        </g>
      );
    }
    case 'mb-van':
      return wide(
        <g>
          <rect x={-340} y={GY - (n + 10)} width={680} height={240} rx={30} fill={TRIM} stroke={CHROME} strokeWidth="18" />
          {hbars(-330, 330, [n - 50, n - 110, n - 170], 14, CHROME)}
          <Ring y={n - 110} r={80} />
        </g>,
      );
    case 'mb-g':
      return (
        <g>
          <rect x={-250} y={GY - n} width={500} height={230} rx={10} fill={TRIM} stroke={CHROME} strokeWidth="14" />
          {hbars(-240, 240, [n - 55, n - 115, n - 175], 14, CHROME)}
          <Ring y={n - 115} r={70} />
        </g>
      );
    case 'audi-two':
      return wide(
        <g>
          <rect x={-200} y={GY - (n - 25)} width={400} height={90} rx={45} fill={TRIM} stroke={CHROME} strokeWidth="12" />
          {clipped(poly([-330, n - 160], [330, n - 160], [300, lo + 60], [-300, lo + 60]), hbars(-330, 330, [n - 200, n - 250, n - 300, n - 350], 10, '#2a2d31'))}
        </g>,
      );
    case 'audi-sf': {
      const sf = poly([-290, n + 5], [290, n + 5], [330, n - 130], [290, lo + 110], [-290, lo + 110], [-330, n - 130]);
      const ys = Array.from({ length: Math.max(0, Math.floor((n - lo - 130) / 45)) }, (_, i) => n - 30 - i * 45);
      return wide(
        <g>
          {clipped(sf, hbars(-340, 340, ys, 10, '#3a3d42'))}
          <path d={sf} fill="none" stroke={CHROME} strokeWidth="18" strokeLinejoin="round" />
        </g>,
      );
    }
    case 'audi-wide': {
      const sf = poly([-320, n - 5], [320, n - 5], [395, n - 110], [345, lo + 130], [-345, lo + 130], [-395, n - 110]);
      return wide(
        <g>
          {clipped(sf, dots(-400, 400, n - 25, lo + 120, 34, 9, '#2c2f34'))}
          <path d={sf} fill="none" stroke={SATIN} strokeWidth="14" strokeLinejoin="round" />
        </g>,
      );
    }
    case 'audi-oct':
    case 'audi-closed': {
      const oc = poly([-370, n], [370, n], [450, n - 90], [400, lo + 140], [-400, lo + 140], [-450, n - 90]);
      const closed = s.grille === 'audi-closed';
      return wide(
        <g>
          <path d={oc} fill={closed ? '#2a2e34' : TRIM} />
          <clipPath id={`${id}-grille`}>
            <path d={oc} />
          </clipPath>
          <g clipPath={`url(#${id}-grille)`}>{vbars(-440, 440, n, lo + 140, 40, closed ? 10 : 8, closed ? '#3b4048' : '#5b6168')}</g>
          <path d={oc} fill="none" stroke={SATIN} strokeWidth="14" strokeLinejoin="round" />
        </g>,
      );
    }
    case 'audi-r8': {
      const r8 = poly([-380, n - 40], [380, n - 40], [430, n - 130], [360, lo + 100], [-360, lo + 100], [-430, n - 130]);
      return wide(
        <g>
          {clipped(r8, dots(-440, 440, n - 55, lo + 90, 30, 8, '#2c2f34'))}
          <path d={r8} fill="none" stroke="#555a60" strokeWidth="14" strokeLinejoin="round" />
        </g>,
      );
    }
    default:
      return <rect x={-330} y={GY - n + 10} width={660} height={200} rx={50} fill={TRIM} stroke={CHROME} strokeWidth="14" />;
  }
}

function FrontLamp({ s, id }: { s: CarSpec; id: string }) {
  const h = s.width / 2;
  const n = s.noseTop;
  const head = `url(#${id}-head)`;
  const ring = (cx: number, cy: number, r: number, opacity = 1) => (
    <circle cx={cx} cy={GY - cy} r={r} fill="none" stroke="#f3fbff" strokeWidth="11" opacity={opacity} filter={`url(#${id}-glow)`} />
  );
  const lens = (cx: number, cy: number, r: number) => <circle cx={cx} cy={GY - cy} r={r} fill={head} {...lampStroke} />;

  switch (s.lamp) {
    case 'bmw-classic':
      return (
        <g>
          <rect x={250} y={GY - (n - 15)} width={h - 300} height={180} rx={24} fill={TRIM} stroke={CHROME} strokeWidth="10" />
          {lens(h - 150, n - 105, 70)}
          {lens(h - 322, n - 105, 60)}
        </g>
      );
    case 'bmw-90s':
      return (
        <g>
          <path d={`M ${P(250, n - 25)} L ${P(h - 80, n - 10)} Q ${P(h - 40, n - 30)} ${P(h - 50, n - 90)} L ${P(h - 90, n - 165)} L ${P(270, n - 160)} Q ${P(238, n - 100)} ${P(250, n - 25)} Z`} fill="#20252b" {...lampStroke} />
          {lens(h - 200, n - 90, 58)}
          {lens(h - 350, n - 92, 52)}
          {ring(h - 200, n - 90, 50, 0.55)}
          {ring(h - 350, n - 92, 44, 0.55)}
        </g>
      );
    case 'bmw-e90':
      return (
        <g>
          <path d={`M ${P(280, n - 40)} L ${P(h - 90, n - 8)} Q ${P(h - 38, n - 20)} ${P(h - 52, n - 85)} L ${P(h - 95, n - 155)} L ${P(305, n - 152)} Q ${P(255, n - 120)} ${P(280, n - 40)} Z`} fill={head} {...lampStroke} />
          {ring(h - 205, n - 85, 56)}
          {ring(h - 345, n - 88, 50)}
        </g>
      );
    case 'bmw-f30':
      return (
        <g>
          <path d={`M ${P(220, n - 55)} L ${P(h - 110, n - 2)} Q ${P(h - 42, n - 10)} ${P(h - 60, n - 92)} Q ${P(h - 120, n - 152)} ${P(h - 270, n - 158)} L ${P(240, n - 140)} Q ${P(205, n - 108)} ${P(220, n - 55)} Z`} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(250, n - 52)} L ${P(h - 120, n - 18)}`} w={9} />
          {ring(h - 235, n - 92, 52)}
          {ring(h - 365, n - 96, 46)}
        </g>
      );
    case 'bmw-g20':
      return (
        <g>
          <path d={`M ${P(262, n - 38)} L ${P(h - 120, n + 4)} Q ${P(h - 48, n - 4)} ${P(h - 60, n - 82)} L ${P(h - 165, n - 152)} L ${P(430, n - 150)} L ${P(385, n - 112)} L ${P(275, n - 112)} Q ${P(248, n - 80)} ${P(262, n - 38)} Z`} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(300, n - 50)} L ${P(h - 140, n - 15)} M ${P(h - 200, n - 135)} L ${P(h - 90, n - 70)}`} w={9} />
        </g>
      );
    case 'bmw-slim':
      return (
        <g>
          <path d={poly([300, n - 20], [h - 70, n + 10], [h - 85, n - 45], [310, n - 65])} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(330, n - 35)} L ${P(h - 100, n - 8)}`} w={10} />
          <rect x={h - 330} y={GY - (n - 150)} width={230} height={90} rx={20} fill="#111418" {...lampStroke} />
          {lens(h - 270, n - 195, 26)}
          {lens(h - 170, n - 195, 26)}
        </g>
      );
    case 'narrow':
      return (
        <g>
          <path d={`M ${P(330, n - 60)} Q ${P(h - 200, n - 10)} ${P(h - 50, n + 5)} Q ${P(h - 30, n - 30)} ${P(h - 60, n - 80)} Q ${P(h - 250, n - 120)} ${P(340, n - 110)} Z`} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(360, n - 70)} Q ${P(h - 220, n - 30)} ${P(h - 70, n - 15)}`} w={9} />
        </g>
      );
    case 'mb-rect':
      return (
        <g>
          <rect x={300} y={GY - (n - 30)} width={h - 360} height={170} rx={12} fill={head} {...lampStroke} />
          <rect x={h - 170} y={GY - (n - 30)} width={110} height={170} rx={12} fill={AMBER} opacity="0.85" />
          {[n - 75, n - 115, n - 155].map((y) => (
            <line key={y} x1={310} x2={h - 180} y1={GY - y} y2={GY - y} stroke="#000" strokeOpacity="0.2" strokeWidth="6" />
          ))}
        </g>
      );
    case 'mb-oval':
      return (
        <g>
          <path d={`M ${P(280, n - 30)} Q ${P(h - 200, n + 10)} ${P(h - 60, n - 20)} Q ${P(h - 20, n - 90)} ${P(h - 80, n - 160)} Q ${P(h - 250, n - 190)} ${P(300, n - 150)} Q ${P(250, n - 90)} ${P(280, n - 30)} Z`} fill="#1a1e24" {...lampStroke} />
          <ellipse cx={h - 185} cy={GY - (n - 92)} rx={100} ry={72} fill={head} {...lampStroke} />
          <ellipse cx={Math.max(390, h - 390)} cy={GY - (n - 88)} rx={84} ry={64} fill={head} {...lampStroke} />
        </g>
      );
    case 'mb-angular':
      return (
        <g>
          <path d={`M ${P(330, n - 40)} L ${P(h - 90, n - 5)} Q ${P(h - 40, n - 15)} ${P(h - 50, n - 70)} L ${P(h - 140, n - 170)} L ${P(360, n - 150)} Q ${P(310, n - 100)} ${P(330, n - 40)} Z`} fill={head} {...lampStroke} />
          {lens(h - 210, n - 82, 42)}
          {lens(Math.max(420, h - 370), n - 78, 38)}
          <Led id={id} d={`M ${P(390, n - 135)} L ${P(h - 160, n - 152)}`} w={8} />
        </g>
      );
    case 'mb-cls':
      return (
        <g>
          <path d={`M ${P(430, n - 70)} Q ${P(620, n - 8)} ${P(h - 70, n + 12)} Q ${P(h - 28, n)} ${P(h - 48, n - 62)} Q ${P(h - 160, n - 138)} ${P(445, n - 132)} Q ${P(405, n - 112)} ${P(430, n - 70)} Z`} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(470, n - 82)} Q ${P(640, n - 40)} ${P(h - 70, n - 20)}`} w={10} />
        </g>
      );
    case 'mb-slim':
      return (
        <g>
          <path d={`M ${P(380, n - 55)} Q ${P(600, n - 5)} ${P(h - 70, n + 10)} Q ${P(h - 25, n - 5)} ${P(h - 45, n - 60)} Q ${P(h - 180, n - 130)} ${P(420, n - 120)} Q ${P(360, n - 95)} ${P(380, n - 55)} Z`} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(420, n - 60)} Q ${P(620, n - 22)} ${P(h - 80, n - 8)}`} w={10} />
          {[h - 170, h - 260, h - 350].map((x) => (
            <circle key={x} cx={x} cy={GY - (n - 80)} r={22} fill="#7d8894" />
          ))}
        </g>
      );
    case 'mb-new':
      return (
        <g>
          <path d={poly([390, n - 45], [h - 80, n + 5], [h - 40, n - 25], [h - 55, n - 60], [h - 170, n - 105], [430, n - 98])} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(430, n - 55)} L ${P(h - 95, n - 12)} M ${P(h - 150, n - 18)} L ${P(h - 190, n - 85)}`} w={9} />
        </g>
      );
    case 'mb-g':
      return (
        <g>
          {lens(h - 215, n - 110, 115)}
          {ring(h - 215, n - 110, 92)}
          <rect x={h - 220} y={GY - (n + 95)} width={130} height={50} rx={12} fill={AMBER} {...lampStroke} />
        </g>
      );
    case 'mb-van':
      return (
        <g>
          <path d={`M ${P(400, n - 20)} L ${P(h - 60, n + 10)} Q ${P(h - 15, n - 20)} ${P(h - 30, n - 120)} L ${P(h - 80, n - 260)} L ${P(440, n - 200)} Q ${P(380, n - 120)} ${P(400, n - 20)} Z`} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(440, n - 45)} L ${P(h - 75, n - 15)}`} w={9} />
          {lens(h - 200, n - 130, 50)}
        </g>
      );
    case 'audi-round':
      return (
        <g>
          <ellipse cx={h - 250} cy={GY - (n - 85)} rx={200} ry={82} fill="#1a1e24" {...lampStroke} />
          {lens(h - 165, n - 85, 52)}
          {lens(h - 320, n - 85, 48)}
        </g>
      );
    case 'audi-sf':
      return (
        <g>
          <path d={`M ${P(400, n - 50)} L ${P(h - 80, n - 5)} Q ${P(h - 35, n - 20)} ${P(h - 55, n - 90)} L ${P(h - 110, n - 150)} Q ${P(h - 300, n - 160)} ${P(430, n - 130)} Q ${P(385, n - 95)} ${P(400, n - 50)} Z`} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(440, n - 118)} Q ${P(h - 380, n - 150)} ${P(h - 250, n - 112)} Q ${P(h - 160, n - 90)} ${P(h - 90, n - 110)}`} w={8} />
          {lens(h - 220, n - 65, 34)}
        </g>
      );
    case 'audi-wedge':
      return (
        <g>
          <path d={poly([420, n - 40], [h - 80, n + 5], [h - 35, n - 15], [h - 50, n - 75], [h - 200, n - 140], [500, n - 122], [440, n - 100])} fill={head} {...lampStroke} />
          <Led id={id} d={`M ${P(470, n - 55)} L ${P(h - 120, n - 15)} L ${P(h - 90, n - 62)}`} w={9} />
        </g>
      );
    case 'audi-slim': {
      const xs = Array.from({ length: 7 }, (_, i) => 500 + (i * (h - 620)) / 6);
      return (
        <g>
          <path d={poly([440, n - 30], [h - 70, n], [h - 60, n - 90], [470, n - 105])} fill="#1a1e24" {...lampStroke} />
          {xs.map((x) => (
            <Led key={x} id={id} d={`M ${P(x, n - 40)} L ${P(x, n - 75)}`} w={9} />
          ))}
        </g>
      );
    }
    default:
      return <path d={poly([380, n - 40], [h - 80, n - 20], [h - 80, n - 130], [390, n - 140])} fill={head} {...lampStroke} />;
  }
}

function FrontBumperDetails({ s, id }: { s: CarSpec; id: string }) {
  const h = s.width / 2;
  const lo = s.sill;
  const fog = (cx: number, cy: number, r: number) => (
    <circle cx={cx} cy={GY - cy} r={r} fill="#cfd8e0" stroke="#000" strokeOpacity="0.5" strokeWidth="6" />
  );
  switch (s.bumper) {
    case 'chrome':
      return (
        <g>
          <Pair>{fog(h - 260, lo + 70, 42)}</Pair>
          <path d={poly([-300, lo + 110], [300, lo + 110], [280, lo + 20], [-280, lo + 20])} fill={TRIM} />
          <rect x={-h + 20} y={GY - (lo + 200)} width={s.width - 40} height={75} rx={34} fill={CHROME} stroke="#000" strokeOpacity="0.4" strokeWidth="6" />
          <rect x={-h + 40} y={GY - (lo + 170)} width={s.width - 80} height={18} rx={9} fill={TRIM} />
        </g>
      );
    case 'fog':
      return (
        <g>
          <Pair>
            <path d={poly([560, lo + 140], [h - 120, lo + 160], [h - 150, lo + 50], [580, lo + 40])} fill={TRIM} />
            {fog(h - 200, lo + 100, 42)}
          </Pair>
          <path d={poly([-500, lo + 150], [500, lo + 150], [470, lo + 40], [-470, lo + 40])} fill={TRIM} />
        </g>
      );
    case 'f':
      return (
        <g>
          <Pair>
            <path d={poly([h - 330, lo + 200], [h - 110, lo + 220], [h - 120, lo + 60], [h - 340, lo + 50])} fill={TRIM} />
          </Pair>
          <path d={poly([-520, lo + 170], [520, lo + 170], [480, lo + 30], [-480, lo + 30])} fill={TRIM} />
        </g>
      );
    case 'g':
      return (
        <g>
          <Pair>
            <path d={poly([h - 300, lo + 250], [h - 90, lo + 275], [h - 100, lo + 30], [h - 290, lo + 20])} fill={TRIM} />
          </Pair>
          <path d={poly([-430, lo + 150], [430, lo + 150], [400, lo + 30], [-400, lo + 30])} fill={TRIM} />
        </g>
      );
    case 'mb':
      return (
        <g>
          <Pair>
            <path d={poly([h - 330, lo + 200], [h - 80, lo + 230], [h - 110, lo + 30], [h - 340, lo + 30])} fill={TRIM} />
          </Pair>
          <path d={poly([-560, lo + 130], [560, lo + 130], [520, lo + 20], [-520, lo + 20])} fill={TRIM} />
        </g>
      );
    case 'suv':
      return (
        <g>
          <Pair>
            <path d={poly([h - 300, lo + 260], [h - 90, lo + 280], [h - 100, lo + 60], [h - 290, lo + 50])} fill={TRIM} />
            {fog(h - 195, lo + 160, 36)}
          </Pair>
          <path d={poly([-450, lo + 190], [450, lo + 190], [420, lo + 60], [-420, lo + 60])} fill={TRIM} />
          <path d={poly([-420, lo + 40], [420, lo + 40], [380, lo - 30], [-380, lo - 30])} fill="#9aa3ad" stroke="#000" strokeOpacity="0.4" strokeWidth="6" />
        </g>
      );
    case 'audi':
      return (
        <g>
          <Pair>
            <path d={poly([h - 360, lo + 230], [h - 80, lo + 260], [h - 100, lo + 40], [h - 340, lo + 40])} fill={TRIM} stroke={SATIN} strokeWidth="8" />
          </Pair>
          <path d={poly([-360, lo + 60], [360, lo + 60], [330, lo + 10], [-330, lo + 10])} fill={TRIM} />
        </g>
      );
    case 'sport':
      return (
        <g>
          <Pair>
            <path d={poly([h - 420, lo + 250], [h - 60, lo + 290], [h - 80, lo + 20], [h - 400, lo + 20])} fill={TRIM} stroke="#2a2d31" strokeWidth="8" />
          </Pair>
          <path d={poly([-520, lo + 60], [520, lo + 60], [500, lo + 10], [-500, lo + 10])} fill={TRIM} />
        </g>
      );
    default:
      return (
        <g>
          <path d={poly([-450, lo + 100], [450, lo + 100], [430, lo + 40], [-430, lo + 40])} fill={TRIM} />
          <Pair>{s.bumper === 'flat' && <Led id={id} d={`M ${P(h - 330, lo + 130)} L ${P(h - 120, lo + 140)}`} w={6} color="#dfe7ef" />}</Pair>
        </g>
      );
  }
}

const FRONT_PLATE: Record<CarSpec['bumper'], number> = {
  chrome: 120, fog: 170, f: 185, g: 170, mb: 150, suv: 205, audi: 170, sport: 150, flat: 170,
};

function FrontDetails({ s, id }: { s: CarSpec; id: string }) {
  const h = s.width / 2;
  const n = s.noseTop;
  return (
    <g>
      {/* Hood leading edge */}
      <path d={`M ${P(-h + 110, n + 20)} Q ${P(0, n + 80)} ${P(h - 110, n + 20)}`} fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="6" />
      <FrontBumperDetails s={s} id={id} />
      <FrontGrille s={s} id={id} />
      <Pair>
        <FrontLamp s={s} id={id} />
      </Pair>
      <Plate y={s.sill + FRONT_PLATE[s.bumper]} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Rear view
// ---------------------------------------------------------------------------

function TailLamps({ s, id }: { s: CarSpec; id: string }) {
  const h = s.width / 2;
  const t = s.tailTop;
  const tail = `url(#${id}-tail)`;
  const smoke = `url(#${id}-smoke)`;
  const red = (d: string, w = 10) => <Led id={id} d={d} w={w} color="#ff6b73" />;
  const ribs = (x0: number, x1: number, y0: number, y1: number, step = 26) =>
    Array.from({ length: Math.floor((y0 - y1) / step) }, (_, i) => (
      <line key={i} x1={x0} x2={x1} y1={GY - (y0 - (i + 0.5) * step)} y2={GY - (y0 - (i + 0.5) * step)} stroke="#000" strokeOpacity="0.28" strokeWidth="6" />
    ));

  switch (s.tailLamp) {
    case 'bmw-classic':
      return (
        <Pair>
          <rect x={130} y={GY - (t - 60)} width={h - 155} height={170} rx={14} fill={tail} {...lampStroke} />
          {ribs(140, h - 35, t - 60, t - 150)}
          <rect x={130} y={GY - (t - 160)} width={h - 155} height={40} fill={AMBER} />
          <rect x={h - 230} y={GY - (t - 200)} width={180} height={30} fill={CLEAR} />
        </Pair>
      );
    case 'bmw-90s':
      return (
        <Pair>
          <path d={`M ${P(h - 20, t - 50)} Q ${P(h - 5, t - 150)} ${P(h - 40, t - 230)} L ${P(h - 380, t - 230)} L ${P(h - 430, t - 160)} L ${P(260, t - 150)} L ${P(250, t - 75)} L ${P(h - 300, t - 55)} Z`} fill={tail} {...lampStroke} />
          <line x1={h - 300} x2={h - 300} y1={GY - t + 60} y2={GY - t + 225} stroke="#000" strokeOpacity="0.5" strokeWidth="6" />
          <rect x={h - 260} y={GY - (t - 160)} width={170} height={45} rx={8} fill={CLEAR} opacity="0.85" />
        </Pair>
      );
    case 'bmw-e90':
      return (
        <Pair>
          <path d={`M ${P(h - 20, t - 40)} Q ${P(h - 8, t - 150)} ${P(h - 40, t - 250)} L ${P(h - 330, t - 252)} L ${P(h - 470, t - 200)} L ${P(h - 470, t - 95)} L ${P(h - 255, t - 55)} Z`} fill={tail} {...lampStroke} />
          {red(`M ${P(h - 70, t - 80)} L ${P(h - 70, t - 210)} L ${P(h - 300, t - 212)}`)}
          <line x1={h - 270} x2={h - 270} y1={GY - t + 60} y2={GY - t + 240} stroke="#000" strokeOpacity="0.5" strokeWidth="6" />
        </Pair>
      );
    case 'bmw-f30':
      return (
        <Pair>
          <path d={`M ${P(h - 20, t - 55)} Q ${P(h - 6, t - 140)} ${P(h - 45, t - 215)} L ${P(h - 540, t - 190)} Q ${P(h - 560, t - 150)} ${P(h - 535, t - 115)} L ${P(h - 300, t - 70)} Z`} fill={tail} {...lampStroke} />
          {red(`M ${P(h - 80, t - 85)} L ${P(h - 95, t - 180)} L ${P(h - 500, t - 165)}`)}
        </Pair>
      );
    case 'bmw-g20':
      return (
        <Pair>
          <path d={`M ${P(h - 20, t - 65)} Q ${P(h - 8, t - 130)} ${P(h - 40, t - 185)} L ${P(h - 570, t - 170)} Q ${P(h - 585, t - 130)} ${P(h - 560, t - 100)} L ${P(h - 320, t - 80)} Z`} fill={smoke} {...lampStroke} />
          {red(`M ${P(h - 70, t - 95)} L ${P(h - 85, t - 160)} L ${P(h - 540, t - 148)}`, 12)}
        </Pair>
      );
    case 'bmw-slim':
      return (
        <Pair>
          <path d={`M ${P(h - 20, t - 60)} Q ${P(h - 5, t - 110)} ${P(h - 35, t - 150)} L ${P(260, t - 140)} Q ${P(240, t - 115)} ${P(260, t - 95)} L ${P(h - 300, t - 75)} Z`} fill={smoke} {...lampStroke} />
          {red(`M ${P(h - 70, t - 80)} L ${P(h - 80, t - 128)} L ${P(300, t - 118)}`, 11)}
        </Pair>
      );
    case 'mb-ribbed':
      return (
        <Pair>
          <rect x={300} y={GY - (t - 50)} width={h - 325} height={280} rx={16} fill={tail} {...lampStroke} />
          <rect x={300} y={GY - (t - 150)} width={h - 325} height={60} fill={AMBER} />
          <rect x={300} y={GY - (t - 270)} width={h - 325} height={60} rx={10} fill={CLEAR} />
          {ribs(310, h - 35, t - 50, t - 330, 28)}
        </Pair>
      );
    case 'mb-90s':
      return (
        <Pair>
          <path d={poly([h - 20, t - 50], [h - 30, t - 230], [330, t - 200], [320, t - 90])} fill={tail} {...lampStroke} />
          <path d={poly([h - 160, t - 140], [h - 28, t - 145], [h - 30, t - 230], [h - 160, t - 222])} fill={CLEAR} opacity="0.85" />
          <line x1={h - 300} x2={h - 300} y1={GY - t + 55} y2={GY - t + 215} stroke="#000" strokeOpacity="0.5" strokeWidth="6" />
        </Pair>
      );
    case 'mb-00s':
      return (
        <Pair>
          <path d={`M ${P(h - 15, t - 55)} Q ${P(h - 5, t - 170)} ${P(h - 50, t - 240)} L ${P(330, t - 150)} Q ${P(300, t - 110)} ${P(340, t - 85)} Z`} fill={tail} {...lampStroke} />
          {red(`M ${P(h - 60, t - 90)} L ${P(380, t - 112)}`, 8)}
          {red(`M ${P(h - 60, t - 150)} L ${P(h - 300, t - 160)}`, 8)}
        </Pair>
      );
    case 'mb-w218':
      return (
        <Pair>
          <path d={`M ${P(h - 15, t - 70)} Q ${P(h - 5, t - 150)} ${P(h - 60, t - 185)} L ${P(270, t - 150)} Q ${P(245, t - 128)} ${P(270, t - 110)} L ${P(h - 260, t - 72)} Z`} fill={tail} {...lampStroke} />
          {[t - 100, t - 128, t - 156].map((y, i) => (
            <g key={y}>{red(`M ${P(h - 70 - i * 10, y)} L ${P(300 + i * 40, y + 12 + i * 6)}`, 7)}</g>
          ))}
        </Pair>
      );
    case 'mb-split':
      return (
        <Pair>
          <path d={`M ${P(h - 15, t - 70)} Q ${P(h - 5, t - 140)} ${P(h - 50, t - 175)} L ${P(200, t - 150)} Q ${P(175, t - 120)} ${P(205, t - 100)} L ${P(h - 280, t - 75)} Z`} fill={smoke} {...lampStroke} />
          {red(`M ${P(h - 60, t - 95)} L ${P(240, t - 118)}`, 9)}
          {red(`M ${P(h - 70, t - 145)} L ${P(h - 330, t - 140)}`, 9)}
          <line x1={h - 300} x2={h - 300} y1={GY - t + 70} y2={GY - t + 160} stroke="#000" strokeOpacity="0.6" strokeWidth="6" />
        </Pair>
      );
    case 'mb-new':
      return (
        <Pair>
          <path d={poly([h - 15, t - 65], [h - 30, t - 150], [240, t - 130], [230, t - 95])} fill={smoke} {...lampStroke} />
          {red(`M ${P(h - 60, t - 85)} L ${P(h - 150, t - 135)} L ${P(h - 240, t - 85)} L ${P(h - 330, t - 128)}`, 8)}
          {red(`M ${P(h - 330, t - 100)} L ${P(260, t - 112)}`, 8)}
        </Pair>
      );
    case 'mb-bar':
      return (
        <g>
          <Pair>
            <path d={poly([h - 15, t - 60], [h - 25, t - 160], [h - 290, t - 140], [h - 280, t - 70])} fill={smoke} {...lampStroke} />
          </Pair>
          {red(`M ${P(-h + 40, t - 95)} L ${P(h - 40, t - 95)}`, 12)}
        </g>
      );
    case 'audi-wedge':
      return (
        <Pair>
          <path d={`M ${P(h - 20, t - 55)} Q ${P(h - 8, t - 150)} ${P(h - 50, t - 210)} L ${P(320, t - 170)} L ${P(300, t - 110)} L ${P(h - 330, t - 70)} Z`} fill={tail} {...lampStroke} />
          {red(`M ${P(h - 70, t - 90)} Q ${P(h - 110, t - 185)} ${P(360, t - 150)}`, 9)}
        </Pair>
      );
    case 'audi-split':
      return (
        <Pair>
          <path d={poly([h - 20, t - 60], [h - 30, t - 190], [380, t - 160], [360, t - 110])} fill={tail} {...lampStroke} />
          {red(`M ${P(h - 70, t - 90)} L ${P(h - 85, t - 160)} L ${P(500, t - 140)} L ${P(500, t - 118)}`, 9)}
          <line x1={h - 300} x2={h - 300} y1={GY - t + 70} y2={GY - t + 185} stroke="#000" strokeOpacity="0.6" strokeWidth="6" />
        </Pair>
      );
    case 'audi-bar': {
      const xs = Array.from({ length: 6 }, (_, i) => h - 80 - i * 45);
      return (
        <g>
          <Pair>
            <path d={poly([h - 20, t - 60], [h - 25, t - 150], [h - 330, t - 140], [h - 320, t - 70])} fill={smoke} {...lampStroke} />
            {xs.map((x) => (
              <g key={x}>{red(`M ${P(x, t - 85)} L ${P(x, t - 125)}`, 8)}</g>
            ))}
          </Pair>
          {red(`M ${P(-h + 330, t - 100)} L ${P(h - 330, t - 100)}`, 9)}
        </g>
      );
    }
    case 'sport-slim':
      return (
        <Pair>
          <path d={`M ${P(h - 30, t - 60)} Q ${P(h - 60, t - 125)} ${P(h - 260, t - 112)} L ${P(250, t - 95)} L ${P(260, t - 68)} Z`} fill={smoke} {...lampStroke} />
          {red(`M ${P(h - 50, t - 75)} Q ${P(h - 90, t - 110)} ${P(h - 260, t - 100)} L ${P(280, t - 85)}`, 9)}
        </Pair>
      );
    case 'van-vertical':
      return (
        <Pair>
          <rect x={h - 160} y={GY - (t + 280)} width={130} height={560} rx={18} fill={tail} {...lampStroke} />
          <rect x={h - 160} y={GY - (t - 60)} width={130} height={110} fill={AMBER} />
          <rect x={h - 160} y={GY - (t - 170)} width={130} height={90} fill={CLEAR} />
        </Pair>
      );
    case 'g-class':
      return (
        <Pair>
          <rect x={h - 210} y={GY - (t - 20)} width={170} height={180} rx={14} fill={tail} {...lampStroke} />
          <rect x={h - 210} y={GY - (t - 110)} width={170} height={40} fill={AMBER} />
          {ribs(h - 200, h - 50, t - 20, t - 200, 30)}
        </Pair>
      );
    default:
      return (
        <Pair>
          <path d={poly([h - 20, t - 60], [h - 20, t - 190], [h - 420, t - 180], [h - 420, t - 80])} fill={tail} {...lampStroke} />
        </Pair>
      );
  }
}

function RearDetails({ s, id }: { s: CarSpec; id: string }) {
  const h = s.width / 2;
  const t = s.tailTop;
  const lo = s.sill;
  const plateY = s.spare ? lo + 140 : lo + 330;

  const shut = (
    <path
      d={`M ${P(-h + 270, t - 20)} L ${P(-h + 310, plateY)} Q ${P(0, plateY - 25)} ${P(h - 310, plateY)} L ${P(h - 270, t - 20)}`}
      fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="6"
    />
  );
  const diffuser = <path d={poly([-h + 180, lo + 60], [h - 180, lo + 60], [h - 230, lo - 30], [-h + 230, lo - 30])} fill={TRIM} />;
  const pipe = (cx: number, r = 40) => <circle key={cx} cx={cx} cy={GY - lo + 5} r={r} fill="#111" stroke={CHROME} strokeWidth="12" />;
  let exhaust: React.ReactNode = null;
  switch (s.exhaust) {
    case 'twin-left':
      exhaust = <g>{[-h + 330, -h + 440].map((x) => pipe(x))}</g>;
      break;
    case 'dual':
      exhaust = <Pair>{pipe(h - 340, 46)}</Pair>;
      break;
    case 'quad':
      exhaust = <Pair>{[h - 330, h - 440].map((x) => pipe(x))}</Pair>;
      break;
    case 'dual-trapezoid':
      exhaust = (
        <Pair>
          <path d={poly([h - 470, lo + 60], [h - 250, lo + 60], [h - 270, lo - 15], [h - 450, lo - 15])} fill="#111" stroke={CHROME} strokeWidth="14" />
        </Pair>
      );
      break;
  }
  const roof = roofHalf(s);

  return (
    <g>
      {shut}
      {!s.open && s.tail !== 'notch' && (
        <path d={`M ${P(-roof + 40, s.height - 50)} Q ${P(0, s.height - 30)} ${P(roof - 40, s.height - 50)}`} fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="14" />
      )}
      <TailLamps s={s} id={id} />
      {s.body === 'van' && (
        <line x1={0} x2={0} y1={GY - s.height + 200} y2={GY - plateY - 120} stroke="#000" strokeOpacity="0.55" strokeWidth="14" />
      )}
      {s.spare && (
        <g>
          <circle cx={-h * 0.08} cy={GY - (t - 60)} r={330} className={`paint-${id}`} stroke={TRIM} strokeWidth="40" />
          <circle cx={-h * 0.08} cy={GY - (t - 60)} r={250} fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="8" />
          <Ring y={t - 60} r={60} />
        </g>
      )}
      <Plate y={plateY} />
      {diffuser}
      {exhaust}
      {/* Reflectors */}
      <Pair>
        <rect x={h - 260} y={GY - (lo + 140)} width={150} height={26} rx={10} fill="#7a0710" />
      </Pair>
    </g>
  );
}

// ---------------------------------------------------------------------------

export default function CarDrawing({ spec, view, paint, className = '' }: Props) {
  const id = `car${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const belt = (spec.belt[0] + spec.belt[1]) / 2;

  return (
    <div className={className}>
      <svg width="0" height="0" className="absolute">
        <Defs id={id} paint={paint} />
      </svg>
      {view === 'side' && <SideView s={spec} id={id} />}
      {view === 'front' && (
        <EndFrame s={spec} id={id} belt={belt}>
          <FrontDetails s={spec} id={id} />
        </EndFrame>
      )}
      {view === 'rear' && (
        <EndFrame s={spec} id={id} belt={spec.tail === 'notch' && !spec.open ? spec.tailTop + 20 : belt} rear>
          <RearDetails s={spec} id={id} />
        </EndFrame>
      )}
    </div>
  );
}
