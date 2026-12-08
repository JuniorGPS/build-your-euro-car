'use client';

import { useId } from 'react';
import type { CarSpec, DrawingView, FrontStyle, RearStyle, WheelStyle } from '@/lib/car-drawings';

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

const GLASS_TOP = '#33404f';
const GLASS_BOTTOM = '#07090c';
const CHROME = '#dfe3e8';
const TRIM = '#0a0b0d';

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

// ---------------------------------------------------------------------------
// Side view
// ---------------------------------------------------------------------------

function Wheel({ cx, cy, tyre, rim, style, id }: {
  cx: number; cy: number; tyre: number; rim: number; style: WheelStyle; id: string;
}) {
  const tr = tyre / 2;
  const rr = rim / 2;
  const spokes = style === 'multi' ? 10 : 5;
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
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i / spokes) * Math.PI * 2 - Math.PI / 2;
        const pair = style === 'multi' ? [-0.07, 0.07] : [-0.11, 0.11];
        return pair.map((o) => (
          <line
            key={`${i}${o}`}
            x1={cx + Math.cos(a + o * 2.2) * 58}
            y1={cy + Math.sin(a + o * 2.2) * 58}
            x2={cx + Math.cos(a + o) * (rr - 12)}
            y2={cy + Math.sin(a + o) * (rr - 12)}
            stroke={`url(#${id}-rim)`}
            strokeWidth={style === 'multi' ? 20 : 30}
            strokeLinecap="round"
          />
        ));
      })}
      <circle cx={cx} cy={cy} r={rr} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="16" />
      <circle cx={cx} cy={cy} r={66} fill={`url(#${id}-rim)`} />
      <circle cx={cx} cy={cy} r={26} fill="#2a2c30" />
    </g>
  );
}

function SideView({ s, id }: { s: CarSpec; id: string }) {
  const L = s.length;
  const H = s.height;
  const fa = s.frontOverhang;
  const ra = fa + s.wheelbase;
  const tr = s.tyre / 2;
  const archR = tr + 40;
  const [bf, br] = s.belt;
  const aX = s.hoodRear[0] + 70;
  const cEnd = s.dloRear;
  const beltAt = (x: number) => bf + ((br - bf) * (x - aX)) / (cEnd - aX);
  const n = s.noseTop;
  const t = s.tailTop;

  // ---- body silhouette ----
  let d = `M ${P(70, 270)} C ${P(15, 300)} ${P(0, 430)} ${P(8, n - 90)} `;
  d += `Q ${P(14, n)} ${P(150, n + 38)} `;
  d += `Q ${P(s.hoodRear[0] * 0.55, s.hoodRear[1] - 12)} ${P(s.hoodRear[0], s.hoodRear[1])} `;
  d += `Q ${P(s.roofFront - 270, H - 22)} ${P(s.roofFront, H)} `;
  d += `Q ${P((s.roofFront + s.roofRear) / 2, H + 10)} ${P(s.roofRear, H - 12)} `;
  if (s.tail === 'notch') {
    d += `C ${P(s.roofRear + 320, H - 40)} ${P(s.deck[0] - 270, s.deck[1] + 120)} ${P(s.deck[0], s.deck[1])} `;
    d += `Q ${P(L - 250, t + 14)} ${P(L - 70, t)} `;
  } else if (s.tail === 'fastback') {
    d += `C ${P(s.roofRear + 560, H - 70)} ${P(s.deck[0] - 380, s.deck[1] + 95)} ${P(s.deck[0], s.deck[1])} `;
    d += `Q ${P(L - 220, t + 10)} ${P(L - 60, t)} `;
  } else {
    d += `C ${P(s.roofRear + 520, H - 30)} ${P(L - 520, s.deck[1] + 110)} ${P(L - 120, s.deck[1])} `;
    d += `L ${P(L - 55, t)} `;
  }
  d += `Q ${P(L + 6, t - 30)} ${P(L - 4, t - 250)} L ${P(L - 16, 430)} Q ${P(L - 10, 300)} ${P(L - 90, 272)} `;
  d += `L ${P(ra + archR + 25, 288)} L ${P(ra + archR, tr)} `;
  d += `A ${archR} ${archR} 0 0 0 ${P(ra - archR, tr)} L ${P(ra - archR - 18, 300)} `;
  d += `L ${P(fa + archR + 18, 300)} L ${P(fa + archR, tr)} `;
  d += `A ${archR} ${archR} 0 0 0 ${P(fa - archR, tr)} L ${P(fa - archR - 22, 288)} Z`;

  // ---- side glass (DLO) ----
  let dlo = `M ${P(aX, bf + 18)} Q ${P(s.roofFront - 190, H - 92)} ${P(s.roofFront + 40, H - 72)} `;
  dlo += `Q ${P((s.roofFront + s.roofRear) / 2, H - 60)} ${P(s.roofRear - 30, H - 84)} `;
  if (s.hofmeisterKink) {
    dlo += `C ${P(s.roofRear + (cEnd - s.roofRear) * 0.45, H - 110)} ${P(cEnd + 50, br + 230)} ${P(cEnd, br + 150)} `;
    dlo += `Q ${P(cEnd - 12, br + 22)} ${P(cEnd - 170, br + 18)} `;
  } else {
    dlo += `C ${P(s.roofRear + (cEnd - s.roofRear) * 0.5, H - 120)} ${P(cEnd - 60, br + 120)} ${P(cEnd, br + 18)} `;
  }
  dlo += `L ${P(aX, bf + 18)} Z`;

  const bp = s.bPillar;
  const by = beltAt(bp);

  return (
    <svg viewBox={`-260 ${GY - H - 140} ${L + 520} ${H + 260}`} className="h-full w-full overflow-visible">
      {/* Ground shadow */}
      <ellipse cx={L / 2} cy={GY + 4} rx={L * 0.5} ry={48} fill="#000" opacity="0.7" filter={`url(#${id}-blur)`} />
      <ellipse cx={fa} cy={GY} rx={tr * 0.9} ry={14} fill="#000" opacity="0.8" />
      <ellipse cx={ra} cy={GY} rx={tr * 0.9} ry={14} fill="#000" opacity="0.8" />

      {/* Wheel wells */}
      <circle cx={fa} cy={GY - tr} r={archR - 6} fill="#050506" />
      <circle cx={ra} cy={GY - tr} r={archR - 6} fill="#050506" />

      <PaintedBody id={id} d={d} bbox={[-50, GY - H - 40, L + 100, H + 80]} />

      {/* Shoulder line + lower crease */}
      <path d={`M ${P(260, n + 40)} Q ${P(L * 0.5, bf - 55)} ${P(L - 170, t - 95)}`} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="7" />
      <path d={`M ${P(260, n + 34)} Q ${P(L * 0.5, bf - 62)} ${P(L - 170, t - 102)}`} fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="5" />
      <path d={`M ${P(fa + archR + 60, 470)} Q ${P((fa + ra) / 2, 500)} ${P(ra - archR - 40, 520)}`} fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="6" />

      {/* Side skirt */}
      <path d={`M ${P(fa + archR + 20, 300)} L ${P(ra - archR - 20, 300)} L ${P(ra - archR - 30, 370)} L ${P(fa + archR + 30, 370)} Z`} fill="#000" opacity="0.4" />

      {/* Glass */}
      <clipPath id={`${id}-dlo`}>
        <path d={dlo} />
      </clipPath>
      <path d={dlo} fill={`url(#${id}-glass)`} />
      <g clipPath={`url(#${id}-dlo)`}>
        <rect x={aX} y={GY - H} width={cEnd - aX} height={H - bf} fill={`url(#${id}-glare)`} />
        <path d={`M ${P(bp - 42, by)} L ${P(bp + 42, by)} L ${P(bp + 6, H)} L ${P(bp - 70, H)} Z`} fill={TRIM} />
      </g>
      <path d={dlo} fill="none" stroke={CHROME} strokeOpacity="0.55" strokeWidth="9" />

      {/* Door shut lines + handles */}
      <g fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="5">
        <path d={`M ${P(aX - 25, bf - 10)} Q ${P(aX - 40, 600)} ${P(fa + archR + 70, 330)}`} />
        <path d={`M ${P(bp - 45, by - 5)} L ${P(bp - 45, 320)}`} />
        <path d={`M ${P(cEnd - 50, beltAt(cEnd) - 5)} Q ${P(ra - archR + 70, 600)} ${P(ra - archR - 30, 340)}`} />
      </g>
      {[bp - 300, cEnd - 340].map((x) => (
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
      <path d={`M ${P(40, 330)} L ${P(260, 330)} L ${P(250, 410)} L ${P(55, 420)} Z`} fill="#000" opacity="0.45" />

      <Wheel cx={fa} cy={GY - tr} tyre={s.tyre} rim={s.rim} style={s.wheelStyle} id={id} />
      <Wheel cx={ra} cy={GY - tr} tyre={s.tyre} rim={s.rim} style={s.wheelStyle} id={id} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Front / rear shared silhouette
// ---------------------------------------------------------------------------

function endOutline(s: CarSpec, belt: number) {
  const h = s.width / 2;
  const H = s.height;
  const roof = s.width * 0.32;
  return [
    `M ${P(-h + 80, 230)}`,
    `Q ${P(-h - 6, 260)} ${P(-h, 520)}`,
    `Q ${P(-h + 6, belt - 90)} ${P(-h + 70, belt)}`,
    `L ${P(-h + 160, belt + 14)}`,
    `L ${P(-roof, H - 45)}`,
    `Q ${P(0, H + 10)} ${P(roof, H - 45)}`,
    `L ${P(h - 160, belt + 14)}`,
    `L ${P(h - 70, belt)}`,
    `Q ${P(h - 6, belt - 90)} ${P(h, 520)}`,
    `Q ${P(h + 6, 260)} ${P(h - 80, 230)}`,
    'Z',
  ].join(' ');
}

function EndFrame({ s, id, belt, children }: { s: CarSpec; id: string; belt: number; children: React.ReactNode }) {
  const h = s.width / 2;
  const H = s.height;
  const tr = s.tyre / 2;
  const roof = s.width * 0.32;
  const glass = `M ${P(-h + 210, belt + 40)} L ${P(-roof + 30, H - 75)} Q ${P(0, H - 42)} ${P(roof - 30, H - 75)} L ${P(h - 210, belt + 40)} Q ${P(0, belt + 62)} ${P(-h + 210, belt + 40)} Z`;
  const mirror = `M ${P(h - 50, belt + 22)} Q ${P(h + 60, belt + 10)} ${P(h + 125, belt + 60)} Q ${P(h + 140, belt + 155)} ${P(h + 65, belt + 155)} Q ${P(h - 10, belt + 145)} ${P(h - 45, belt + 90)} Z`;

  return (
    <svg viewBox={`${-h - 300} ${GY - H - 120} ${s.width + 600} ${H + 230}`} className="h-full w-full overflow-visible">
      <ellipse cx={0} cy={GY + 4} rx={h * 1.05} ry={46} fill="#000" opacity="0.75" filter={`url(#${id}-blur)`} />
      {/* Tyres */}
      {[-1, 1].map((k) => (
        <rect key={k} x={k * s.track / 2 - 118} y={GY - tr * 1.05} width={236} height={tr * 1.05} rx={42} fill="#0c0c0e" />
      ))}
      <PaintedBody id={id} d={endOutline(s, belt)} bbox={[-h - 20, GY - H - 30, s.width + 40, H + 60]} />
      <clipPath id={`${id}-glassclip`}>
        <path d={glass} />
      </clipPath>
      <path d={glass} fill={`url(#${id}-glass)`} />
      <rect clipPath={`url(#${id}-glassclip)`} x={-h} y={GY - H} width={s.width} height={H - belt} fill={`url(#${id}-glare)`} />
      <path d={glass} fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="8" />
      {[1, -1].map((k) => (
        <path key={k} d={mirror} transform={`scale(${k} 1)`} className={`paint-${id}`} stroke="#000" strokeOpacity="0.4" strokeWidth="5" />
      ))}
      {children}
    </svg>
  );
}

/** Draw `d` on the right half and mirror it to the left. */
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

// ---------------------------------------------------------------------------
// Front view
// ---------------------------------------------------------------------------

function FrontDetails({ s, id, style }: { s: CarSpec; id: string; style: FrontStyle }) {
  const h = s.width / 2;
  const n = s.noseTop;
  const head = `url(#${id}-head)`;
  const lampStroke = { stroke: '#000', strokeOpacity: 0.55, strokeWidth: 6 } as const;
  const ring = (cx: number, cy: number, r: number) => (
    <circle cx={cx} cy={GY - cy} r={r} fill="none" stroke="#f3fbff" strokeWidth="11" filter={`url(#${id}-glow)`} />
  );
  const kidney = (x: number, w: number, top: number, bottom: number, rx: number) => (
    <g>
      <rect x={x} y={GY - top} width={w} height={top - bottom} rx={rx} fill={TRIM} stroke={CHROME} strokeWidth="16" />
      {Array.from({ length: Math.floor(w / 34) }, (_, i) => (
        <line key={i} x1={x + 24 + i * 34} x2={x + 24 + i * 34} y1={GY - top + 18} y2={GY - bottom - 18} stroke="#2a2d31" strokeWidth="8" />
      ))}
    </g>
  );

  // Hood leading edge, shared by all
  const hood = <path d={`M ${P(-h + 110, n + 20)} Q ${P(0, n + 80)} ${P(h - 110, n + 20)}`} fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="6" />;

  switch (style) {
    case 'bmw-e90':
      return (
        <g>
          {hood}
          <Pair>
            <path d={`M ${P(280, n - 40)} L ${P(h - 90, n - 8)} Q ${P(h - 38, n - 20)} ${P(h - 52, n - 85)} L ${P(h - 95, n - 155)} L ${P(305, n - 152)} Q ${P(255, n - 120)} ${P(280, n - 40)} Z`} fill={head} {...lampStroke} />
            {ring(h - 205, n - 85, 56)}
            {ring(h - 345, n - 88, 50)}
            {kidney(28, 150, n - 2, n - 175, 55)}
            <path d={`M ${P(560, 410)} L ${P(h - 120, 430)} L ${P(h - 150, 320)} L ${P(580, 310)} Z`} fill={TRIM} />
            <circle cx={h - 200} cy={GY - 370} r={42} fill="#cfd8e0" stroke="#000" strokeOpacity="0.5" strokeWidth="6" />
          </Pair>
          <path d={`M ${P(-500, 420)} L ${P(500, 420)} L ${P(470, 310)} L ${P(-470, 310)} Z`} fill={TRIM} />
          <Plate y={440} />
        </g>
      );
    case 'bmw-f30':
      return (
        <g>
          {hood}
          <Pair>
            <path d={`M ${P(220, n - 55)} L ${P(h - 110, n - 2)} Q ${P(h - 42, n - 10)} ${P(h - 60, n - 92)} Q ${P(h - 120, n - 152)} ${P(h - 270, n - 158)} L ${P(240, n - 140)} Q ${P(205, n - 108)} ${P(220, n - 55)} Z`} fill={head} {...lampStroke} />
            <path d={`M ${P(250, n - 52)} L ${P(h - 120, n - 18)}`} stroke="#fff" strokeWidth="9" filter={`url(#${id}-glow)`} />
            {ring(h - 235, n - 92, 52)}
            {ring(h - 365, n - 96, 46)}
            {kidney(18, 186, n - 8, n - 160, 48)}
            <path d={`M ${P(h - 330, 470)} L ${P(h - 110, 490)} L ${P(h - 120, 330)} L ${P(h - 340, 320)} Z`} fill={TRIM} />
          </Pair>
          <path d={`M ${P(-520, 440)} L ${P(520, 440)} L ${P(480, 300)} L ${P(-480, 300)} Z`} fill={TRIM} />
          <Plate y={455} />
        </g>
      );
    case 'bmw-g20':
      return (
        <g>
          {hood}
          <Pair>
            <path d={`M ${P(262, n - 38)} L ${P(h - 120, n + 4)} Q ${P(h - 48, n - 4)} ${P(h - 60, n - 82)} L ${P(h - 165, n - 152)} L ${P(430, n - 150)} L ${P(385, n - 112)} L ${P(275, n - 112)} Q ${P(248, n - 80)} ${P(262, n - 38)} Z`} fill={head} {...lampStroke} />
            <path d={`M ${P(300, n - 50)} L ${P(h - 140, n - 15)} M ${P(h - 200, n - 135)} L ${P(h - 90, n - 70)}`} stroke="#fff" strokeWidth="9" filter={`url(#${id}-glow)`} />
            {kidney(10, 236, n + 10, n - 200, 62)}
            <path d={`M ${P(h - 300, 520)} L ${P(h - 90, 545)} L ${P(h - 100, 300)} L ${P(h - 290, 290)} Z`} fill={TRIM} />
          </Pair>
          <path d={`M ${P(-430, 420)} L ${P(430, 420)} L ${P(400, 300)} L ${P(-400, 300)} Z`} fill={TRIM} />
          <Plate y={440} />
        </g>
      );
    case 'mb-w218':
      return (
        <g>
          {hood}
          <path
            d={`M ${P(-360, n - 8)} L ${P(360, n - 8)} Q ${P(405, n - 20)} ${P(385, n - 80)} L ${P(335, n - 230)} Q ${P(322, n - 252)} ${P(290, n - 252)} L ${P(-290, n - 252)} Q ${P(-322, n - 252)} ${P(-335, n - 230)} L ${P(-385, n - 80)} Q ${P(-405, n - 20)} ${P(-360, n - 8)} Z`}
            fill={TRIM} stroke={CHROME} strokeWidth="16"
          />
          {[n - 95, n - 165].map((y) => (
            <line key={y} x1={-345} x2={345} y1={GY - y} y2={GY - y} stroke={CHROME} strokeWidth="16" />
          ))}
          <circle cx={0} cy={GY - (n - 125)} r={84} fill={TRIM} stroke={CHROME} strokeWidth="14" />
          <Pair>
            <path d={`M ${P(430, n - 70)} Q ${P(620, n - 8)} ${P(h - 70, n + 12)} Q ${P(h - 28, n)} ${P(h - 48, n - 62)} Q ${P(h - 160, n - 138)} ${P(445, n - 132)} Q ${P(405, n - 112)} ${P(430, n - 70)} Z`} fill={head} {...lampStroke} />
            <path d={`M ${P(470, n - 82)} Q ${P(640, n - 40)} ${P(h - 70, n - 20)}`} stroke="#fff" strokeWidth="10" fill="none" filter={`url(#${id}-glow)`} />
            <path d={`M ${P(h - 330, 470)} L ${P(h - 80, 500)} L ${P(h - 110, 300)} L ${P(h - 340, 300)} Z`} fill={TRIM} />
          </Pair>
          <path d={`M ${P(-560, 400)} L ${P(560, 400)} L ${P(520, 290)} L ${P(-520, 290)} Z`} fill={TRIM} />
          <Plate y={420} />
        </g>
      );
    default:
      return (
        <g>
          {hood}
          <rect x={-330} y={GY - n + 10} width={660} height={200} rx={50} fill={TRIM} stroke={CHROME} strokeWidth="14" />
          <Pair>
            <path d={`M ${P(380, n - 40)} L ${P(h - 80, n - 20)} L ${P(h - 80, n - 130)} L ${P(390, n - 140)} Z`} fill={head} {...lampStroke} />
          </Pair>
          <path d={`M ${P(-500, 410)} L ${P(500, 410)} L ${P(470, 300)} L ${P(-470, 300)} Z`} fill={TRIM} />
          <Plate y={430} />
        </g>
      );
  }
}

// ---------------------------------------------------------------------------
// Rear view
// ---------------------------------------------------------------------------

function RearDetails({ s, id, style }: { s: CarSpec; id: string; style: RearStyle }) {
  const h = s.width / 2;
  const t = s.tailTop;
  const tail = `url(#${id}-tail)`;
  const lamp = { stroke: '#000', strokeOpacity: 0.55, strokeWidth: 6 } as const;
  const led = (d: string, w = 10) => (
    <path d={d} fill="none" stroke="#ff6b73" strokeWidth={w} strokeLinejoin="round" filter={`url(#${id}-glow)`} />
  );

  const shut = (
    <path
      d={`M ${P(-h + 270, t - 20)} L ${P(-h + 310, 600)} Q ${P(0, 575)} ${P(h - 310, 600)} L ${P(h - 270, t - 20)}`}
      fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="6"
    />
  );
  const diffuser = <path d={`M ${P(-h + 180, 330)} L ${P(h - 180, 330)} L ${P(h - 230, 240)} L ${P(-h + 230, 240)} Z`} fill={TRIM} />;
  const exhaust =
    s.exhaust === 'twin-left' ? (
      <g>
        {[-h + 330, -h + 440].map((x) => (
          <circle key={x} cx={x} cy={GY - 265} r={40} fill="#111" stroke={CHROME} strokeWidth="12" />
        ))}
      </g>
    ) : s.exhaust === 'dual-trapezoid' ? (
      <Pair>
        <path d={`M ${P(h - 470, 330)} L ${P(h - 250, 330)} L ${P(h - 270, 255)} L ${P(h - 450, 255)} Z`} fill="#111" stroke={CHROME} strokeWidth="14" />
      </Pair>
    ) : null;

  let lamps: React.ReactNode;
  switch (style) {
    case 'bmw-e90':
      lamps = (
        <Pair>
          <path d={`M ${P(h - 20, t - 40)} Q ${P(h - 8, t - 150)} ${P(h - 40, t - 250)} L ${P(h - 330, t - 252)} L ${P(h - 470, t - 200)} L ${P(h - 470, t - 95)} L ${P(h - 255, t - 55)} Z`} fill={tail} {...lamp} />
          {led(`M ${P(h - 70, t - 80)} L ${P(h - 70, t - 210)} L ${P(h - 300, t - 212)}`)}
          <line x1={h - 270} x2={h - 270} y1={GY - t + 60} y2={GY - t + 240} stroke="#000" strokeOpacity="0.5" strokeWidth="6" />
        </Pair>
      );
      break;
    case 'bmw-f30':
    case 'bmw-f34':
      lamps = (
        <Pair>
          <path d={`M ${P(h - 20, t - 55)} Q ${P(h - 6, t - 140)} ${P(h - 45, t - 215)} L ${P(h - 540, t - 190)} Q ${P(h - 560, t - 150)} ${P(h - 535, t - 115)} L ${P(h - 300, t - 70)} Z`} fill={tail} {...lamp} />
          {led(`M ${P(h - 80, t - 85)} L ${P(h - 95, t - 180)} L ${P(h - 500, t - 165)}`)}
        </Pair>
      );
      break;
    case 'bmw-g20':
      lamps = (
        <Pair>
          <path d={`M ${P(h - 20, t - 65)} Q ${P(h - 8, t - 130)} ${P(h - 40, t - 185)} L ${P(h - 570, t - 170)} Q ${P(h - 585, t - 130)} ${P(h - 560, t - 100)} L ${P(h - 320, t - 80)} Z`} fill={`url(#${id}-smoke)`} {...lamp} />
          {led(`M ${P(h - 70, t - 95)} L ${P(h - 85, t - 160)} L ${P(h - 540, t - 148)}`, 12)}
        </Pair>
      );
      break;
    case 'mb-w218':
      lamps = (
        <Pair>
          <path d={`M ${P(h - 15, t - 70)} Q ${P(h - 5, t - 150)} ${P(h - 60, t - 185)} L ${P(270, t - 150)} Q ${P(245, t - 128)} ${P(270, t - 110)} L ${P(h - 260, t - 72)} Z`} fill={tail} {...lamp} />
          {[t - 100, t - 128, t - 156].map((y, i) => (
            <g key={y}>{led(`M ${P(h - 70 - i * 10, y)} L ${P(300 + i * 40, y + 12 + i * 6)}`, 7)}</g>
          ))}
        </Pair>
      );
      break;
    default:
      lamps = (
        <Pair>
          <path d={`M ${P(h - 20, t - 60)} L ${P(h - 20, t - 190)} L ${P(h - 420, t - 180)} L ${P(h - 420, t - 80)} Z`} fill={tail} {...lamp} />
        </Pair>
      );
  }

  return (
    <g>
      {shut}
      {style === 'bmw-f34' && (
        <path d={`M ${P(-s.width * 0.3, s.height - 50)} Q ${P(0, s.height - 30)} ${P(s.width * 0.3, s.height - 50)}`} fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth="14" />
      )}
      {lamps}
      <Plate y={600} />
      {diffuser}
      {exhaust}
      {/* Reflectors */}
      <Pair>
        <rect x={h - 260} y={GY - 410} width={150} height={26} rx={10} fill="#7a0710" />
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
          <FrontDetails s={spec} id={id} style={spec.front} />
        </EndFrame>
      )}
      {view === 'rear' && (
        <EndFrame s={spec} id={id} belt={spec.tail === 'notch' ? spec.tailTop + 20 : belt}>
          <RearDetails s={spec} id={id} style={spec.rear} />
        </EndFrame>
      )}
    </div>
  );
}
