import type { Variant } from '@/types/euro-car';

/**
 * Drawing specs for the 2D front / side / rear illustrations.
 * All values are millimetres, measured from the ground (y) and from the
 * front bumper (x, side view). Overall dimensions are the published figures
 * for each chassis; the silhouette points are derived from the body type
 * (or hand-traced for a few chassis) and the face/tail details come from the
 * brand's design language of that era.
 */

export type Body =
  | 'sedan' | 'fastback' | 'coupe' | 'cabrio' | 'roadster' | 'gt' | 'mid' | 'liftback'
  | 'hatch' | 'hatch3' | 'wagon' | 'mpv' | 'suv' | 'suvcoupe' | 'van' | 'minivan' | 'box';
export type TailShape = 'notch' | 'fastback' | 'hatch' | 'wagon' | 'box';
export type WheelStyle = 'multi' | 'twin5' | 'mesh' | 'aero';

export type HeadLamp =
  | 'bmw-classic' | 'bmw-90s' | 'bmw-e90' | 'bmw-f30' | 'bmw-g20' | 'bmw-slim' | 'narrow'
  | 'mb-rect' | 'mb-oval' | 'mb-angular' | 'mb-cls' | 'mb-slim' | 'mb-new' | 'mb-g' | 'mb-van'
  | 'audi-round' | 'audi-sf' | 'audi-wedge' | 'audi-slim' | 'plain';
export type Grille =
  | 'kidney-classic' | 'kidney-90s' | 'kidney-small' | 'kidney-f' | 'kidney-g' | 'kidney-vert' | 'kidney-xl'
  | 'mb-hood' | 'mb-hood3' | 'mb-star' | 'mb-diamond' | 'mb-pana' | 'mb-eq' | 'mb-van' | 'mb-g'
  | 'audi-two' | 'audi-sf' | 'audi-wide' | 'audi-oct' | 'audi-closed' | 'audi-r8' | 'plain';
export type FrontBumper = 'chrome' | 'fog' | 'f' | 'g' | 'mb' | 'suv' | 'audi' | 'flat' | 'sport';
export type TailLamp =
  | 'bmw-classic' | 'bmw-90s' | 'bmw-e90' | 'bmw-f30' | 'bmw-g20' | 'bmw-slim'
  | 'mb-ribbed' | 'mb-90s' | 'mb-00s' | 'mb-w218' | 'mb-split' | 'mb-new' | 'mb-bar'
  | 'audi-wedge' | 'audi-split' | 'audi-bar' | 'sport-slim' | 'van-vertical' | 'g-class' | 'plain';
export type Exhaust = 'twin-left' | 'dual-trapezoid' | 'dual' | 'quad' | 'hidden';

export interface CarSpec {
  body: Body;
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  frontOverhang: number;
  track: number;
  tyre: number; // tyre outer diameter
  rim: number; // rim diameter
  wheelStyle: WheelStyle;
  sill: number; // bottom edge of the bodywork
  roofW: number; // roof width as a share of body width (front/rear views)
  doors: 2 | 4;
  open: boolean; // roof down
  cladding: boolean; // black arch trims
  rails: boolean; // roof rails
  spare: boolean; // tailgate-mounted spare wheel
  noseTop: number; // top of the headlights / front face
  belt: [number, number]; // window sill height at the A-pillar and C-pillar
  hoodRear: [number, number]; // windshield base (x, y)
  roofFront: number; // x where the roof crown starts
  roofRear: number; // x where the roof starts falling
  bPillar: number; // x of the B-pillar (2-door: end of the door)
  doorEnd: number; // x of the rear door's trailing edge
  dloRear: number; // x where the side glass ends
  hofmeisterKink: boolean;
  tail: TailShape;
  deck: [number, number]; // boot-lid / tailgate start (x, y)
  tailTop: number; // height of the rear top edge / tail-lamp line
  lamp: HeadLamp;
  grille: Grille;
  grilleScale: number;
  bumper: FrontBumper;
  tailLamp: TailLamp;
  exhaust: Exhaust;
}

// ---------------------------------------------------------------------------
// Design languages (brand × era)
// ---------------------------------------------------------------------------

interface Look {
  lamp: HeadLamp;
  grille: Grille;
  bumper: FrontBumper;
  tailLamp: TailLamp;
  exhaust: Exhaust;
  wheelStyle: WheelStyle;
  hofmeisterKink: boolean;
}

const bmw = (lamp: HeadLamp, grille: Grille, bumper: FrontBumper, tailLamp: TailLamp, wheelStyle: WheelStyle = 'multi'): Look =>
  ({ lamp, grille, bumper, tailLamp, exhaust: 'twin-left', wheelStyle, hofmeisterKink: true });
const mb = (lamp: HeadLamp, grille: Grille, bumper: FrontBumper, tailLamp: TailLamp, exhaust: Exhaust, wheelStyle: WheelStyle = 'twin5'): Look =>
  ({ lamp, grille, bumper, tailLamp, exhaust, wheelStyle, hofmeisterKink: false });
const audi = (lamp: HeadLamp, grille: Grille, bumper: FrontBumper, tailLamp: TailLamp, exhaust: Exhaust, wheelStyle: WheelStyle = 'twin5'): Look =>
  ({ lamp, grille, bumper, tailLamp, exhaust, wheelStyle, hofmeisterKink: false });

const LOOKS = {
  // BMW
  'bmw-classic': bmw('bmw-classic', 'kidney-classic', 'chrome', 'bmw-classic', 'mesh'), // E21 E30 E32 E34
  'bmw-90s': bmw('bmw-90s', 'kidney-90s', 'fog', 'bmw-90s', 'twin5'), // E36 E38 E39 E46 E53 E83 Z3 Z4
  'bmw-00s': bmw('bmw-e90', 'kidney-small', 'fog', 'bmw-e90'), // E60 E63 E66 E70 E71 E84 E89 E9x
  'bmw-f': bmw('bmw-f30', 'kidney-f', 'f', 'bmw-f30'), // F-series
  'bmw-g': bmw('bmw-g20', 'kidney-g', 'g', 'bmw-g20'), // G-series 2017–2022
  'bmw-vert': bmw('bmw-g20', 'kidney-vert', 'g', 'bmw-slim'), // G22 G26 G8x
  'bmw-slim': bmw('bmw-slim', 'kidney-xl', 'g', 'bmw-slim'), // G60 G70 G09 iX U1x G45
  'bmw-i8': { ...bmw('narrow', 'kidney-small', 'sport', 'sport-slim', 'aero'), exhaust: 'hidden' as Exhaust },
  // Mercedes-Benz
  'mb-classic': mb('mb-rect', 'mb-hood', 'chrome', 'mb-ribbed', 'hidden', 'mesh'), // W1xx, W201, W124, W140
  'mb-90s': mb('mb-oval', 'mb-hood3', 'fog', 'mb-90s', 'hidden'), // W202–W211, W220, R170/R230
  'mb-00s': mb('mb-angular', 'mb-hood3', 'mb', 'mb-00s', 'dual'), // W204 W207 W212 W221 W166 W176
  'mb-cls': mb('mb-cls', 'mb-star', 'mb', 'mb-w218', 'dual-trapezoid'), // W218
  'mb-modern': mb('mb-slim', 'mb-star', 'mb', 'mb-split', 'dual-trapezoid'), // W205 W213 W222 W253 W167…
  'mb-new': mb('mb-new', 'mb-diamond', 'mb', 'mb-new', 'dual-trapezoid'), // W206 W214 W223 W236 W254
  'mb-eq': mb('mb-new', 'mb-eq', 'flat', 'mb-bar', 'hidden', 'aero'), // EQ family, CLA 2026
  'mb-gt': mb('narrow', 'mb-pana', 'sport', 'sport-slim', 'dual-trapezoid'), // AMG GT, SL R232
  'mb-g': mb('mb-g', 'mb-g', 'suv', 'g-class', 'hidden'), // G-Class
  'mb-van': mb('mb-van', 'mb-van', 'flat', 'van-vertical', 'hidden'), // Sprinter, Vito, V-Class
  // Audi
  'audi-90s': audi('audi-round', 'audi-two', 'fog', 'audi-wedge', 'dual'), // TT 8N
  'audi-sf': audi('audi-sf', 'audi-sf', 'audi', 'audi-wedge', 'dual'), // singleframe 2004–2015
  'audi-wide': audi('audi-wedge', 'audi-wide', 'audi', 'audi-split', 'dual-trapezoid'), // 2016+
  'audi-oct': audi('audi-slim', 'audi-oct', 'audi', 'audi-bar', 'dual-trapezoid'), // C8 D5 Q8
  'audi-etron': audi('audi-slim', 'audi-closed', 'flat', 'audi-bar', 'hidden', 'aero'),
  'audi-r8': audi('narrow', 'audi-r8', 'sport', 'sport-slim', 'dual'),
} satisfies Record<string, Look>;

type LookName = keyof typeof LOOKS;

// ---------------------------------------------------------------------------
// Body geometry: silhouette points as shares of the published dimensions
// ---------------------------------------------------------------------------

interface Geo {
  fo: number; // front overhang share of (length − wheelbase)
  nose: number; // noseTop / height
  hoodK: number; // windshield base x: front overhang + hoodK × wheelbase
  hoodY: number; // windshield base y / height
  belt: [number, number];
  rake: number; // windshield run per unit of rise
  roofRear: (L: number, fo: number, WB: number) => number;
  bp: number; // B-pillar: front overhang + bp × wheelbase
  dlo: (L: number, fo: number, WB: number) => number;
  tail: TailShape;
  deck: (L: number, fo: number, WB: number, H: number) => [number, number];
  tailTop: number;
  sill: number;
  roofW: number;
  doors: 2 | 4;
  open?: boolean;
  cladding?: boolean;
  rails?: boolean;
}

const SEDAN: Geo = {
  fo: 0.45, nose: 0.493, hoodK: 0.3, hoodY: 0.677, belt: [0.668, 0.714], rake: 1.28,
  roofRear: (L, fo, WB) => fo + 0.8 * WB, bp: 0.65, dlo: (L, fo, WB) => fo + 0.99 * WB,
  tail: 'notch', deck: (L, fo, WB, H) => [fo + WB + 220, 0.722 * H], tailTop: 0.717,
  sill: 270, roofW: 0.31, doors: 4,
};
const COUPE: Geo = {
  ...SEDAN, fo: 0.45, nose: 0.49, hoodK: 0.33, hoodY: 0.675, belt: [0.66, 0.7], rake: 1.45,
  roofRear: (L, fo, WB) => fo + 0.72 * WB, bp: 0.7, dlo: (L, fo, WB) => fo + 0.93 * WB,
  deck: (L, fo, WB, H) => [fo + WB + 180, 0.72 * H], tailTop: 0.715, sill: 260, roofW: 0.29, doors: 2,
};
const SUV: Geo = {
  fo: 0.45, nose: 0.57, hoodK: 0.3, hoodY: 0.69, belt: [0.64, 0.67], rake: 1.0,
  roofRear: (L) => L - 260, bp: 0.62, dlo: (L) => L - 320,
  tail: 'wagon', deck: (L, fo, WB, H) => [L - 35, 0.82 * H], tailTop: 0.66,
  sill: 400, roofW: 0.36, doors: 4, cladding: true, rails: true,
};
const HATCH: Geo = {
  ...SEDAN, fo: 0.44, nose: 0.5, hoodY: 0.68, belt: [0.67, 0.72], rake: 1.25,
  roofRear: (L) => L - 800, bp: 0.6, dlo: (L) => L - 690,
  tail: 'hatch', deck: (L, fo, WB, H) => [L - 120, 0.74 * H], tailTop: 0.72, roofW: 0.32,
};
const VAN: Geo = {
  fo: 0.45, nose: 0.45, hoodK: -0.03, hoodY: 0.47, belt: [0.45, 0.47], rake: 0.75,
  roofRear: (L) => L - 60, bp: 0.25, dlo: (L) => L - 220,
  tail: 'box', deck: (L, fo, WB, H) => [L - 15, 0.92 * H], tailTop: 0.55,
  sill: 420, roofW: 0.44, doors: 4,
};

const GEO: Record<Body, Geo> = {
  sedan: SEDAN,
  fastback: {
    ...SEDAN, fo: 0.43, nose: 0.494, hoodK: 0.34, hoodY: 0.678, belt: [0.664, 0.7], rake: 1.23,
    roofRear: (L, fo, WB) => fo + 0.73 * WB, bp: 0.655, dlo: (L, fo, WB) => fo + 0.965 * WB,
    tail: 'fastback', deck: (L, fo, WB, H) => [L - 610, 0.71 * H], tailTop: 0.705, sill: 265, roofW: 0.3,
  },
  coupe: COUPE,
  cabrio: { ...COUPE, open: true },
  roadster: {
    ...COUPE, fo: 0.44, nose: 0.48, hoodK: 0.5, hoodY: 0.71, belt: [0.7, 0.72], rake: 1.3,
    roofRear: (L, fo, WB) => fo + 0.9 * WB, bp: 0.86, dlo: (L, fo, WB) => fo + 0.92 * WB,
    deck: (L, fo, WB, H) => [fo + WB + 120, 0.735 * H], tailTop: 0.73, sill: 250, roofW: 0.27, open: true,
  },
  gt: {
    ...COUPE, fo: 0.4, nose: 0.47, hoodK: 0.5, hoodY: 0.72, belt: [0.71, 0.75], rake: 1.6,
    roofRear: (L, fo, WB) => fo + 0.86 * WB, bp: 0.9, dlo: (L, fo, WB) => fo + 0.95 * WB,
    tail: 'fastback', deck: (L, fo, WB, H) => [L - 430, 0.76 * H], tailTop: 0.755, sill: 230, roofW: 0.27,
  },
  mid: {
    ...COUPE, fo: 0.55, nose: 0.44, hoodK: 0.12, hoodY: 0.66, belt: [0.66, 0.72], rake: 1.7,
    roofRear: (L, fo, WB) => fo + 0.55 * WB, bp: 0.55, dlo: (L, fo, WB) => fo + 0.62 * WB,
    tail: 'fastback', deck: (L, fo, WB, H) => [L - 480, 0.77 * H], tailTop: 0.75, sill: 230, roofW: 0.27,
  },
  liftback: {
    ...SEDAN, fo: 0.43, nose: 0.474, hoodY: 0.663, belt: [0.653, 0.703], rake: 1.29,
    roofRear: (L, fo, WB) => fo + 0.79 * WB, bp: 0.64, dlo: (L) => L - 664,
    tail: 'hatch', deck: (L, fo, WB, H) => [L - 224, 0.769 * H], tailTop: 0.746, sill: 280, roofW: 0.32,
  },
  hatch: HATCH,
  hatch3: { ...HATCH, bp: 0.74, doors: 2 },
  wagon: {
    ...SEDAN, roofRear: (L) => L - 330, bp: 0.64, dlo: (L) => L - 380,
    tail: 'wagon', deck: (L, fo, WB, H) => [L - 35, 0.8 * H], tailTop: 0.7, rails: true,
  },
  mpv: {
    ...SEDAN, nose: 0.52, hoodK: 0.14, hoodY: 0.62, belt: [0.6, 0.64], rake: 1.15,
    roofRear: (L) => L - 380, bp: 0.52, dlo: (L) => L - 360,
    tail: 'wagon', deck: (L, fo, WB, H) => [L - 40, 0.8 * H], tailTop: 0.66, sill: 300, roofW: 0.35,
  },
  suv: SUV,
  suvcoupe: {
    ...SUV, roofRear: (L, fo, WB) => fo + 0.66 * WB, dlo: (L, fo, WB) => fo + 0.96 * WB,
    tail: 'fastback', deck: (L, fo, WB, H) => [L - 290, 0.78 * H], tailTop: 0.735, rails: false,
  },
  van: VAN,
  minivan: {
    ...VAN, nose: 0.5, hoodK: 0.1, hoodY: 0.57, belt: [0.55, 0.56], rake: 0.95,
    roofRear: (L) => L - 110, bp: 0.3, dlo: (L) => L - 180,
    deck: (L, fo, WB, H) => [L - 20, 0.9 * H], tailTop: 0.58, sill: 380, roofW: 0.42,
  },
  box: {
    fo: 0.38, nose: 0.6, hoodK: 0.3, hoodY: 0.66, belt: [0.64, 0.64], rake: 0.32,
    roofRear: (L) => L - 230, bp: 0.55, dlo: (L) => L - 290,
    tail: 'box', deck: (L, fo, WB, H) => [L - 40, 0.95 * H], tailTop: 0.6,
    sill: 440, roofW: 0.45, doors: 4, rails: false,
  },
};

const TALL: Body[] = ['suv', 'suvcoupe', 'van', 'minivan', 'box'];

function car(
  body: Body,
  [L, W, H, WB]: [number, number, number, number],
  rimInch: number,
  look: LookName,
  over: Partial<CarSpec> = {},
): CarSpec {
  const g = GEO[body];
  const fo = Math.round((L - WB) * g.fo);
  const rim = Math.round(rimInch * 25.4);
  const tyre = rim + (TALL.includes(body) ? 270 : 195) + Math.max(0, 17 - rimInch) * 20;
  const hoodRear: [number, number] = [fo + g.hoodK * WB, g.hoodY * H];
  const dloRear = g.dlo(L, fo, WB);
  const bPillar = body === 'van' || body === 'minivan' ? hoodRear[0] + 0.3 * WB : fo + g.bp * WB;
  const ra = fo + WB;
  const doorEnd =
    g.doors === 2 ? bPillar : g.tail === 'notch' || g.tail === 'fastback' ? dloRear - 50 : Math.min(dloRear - 50, ra + 40);

  const base: CarSpec = {
    body,
    length: L, width: W, height: H, wheelbase: WB, frontOverhang: fo,
    track: Math.round(W * 0.85), tyre, rim,
    sill: g.sill, roofW: g.roofW, doors: g.doors,
    open: !!g.open, cladding: !!g.cladding, rails: !!g.rails, spare: look === 'mb-g',
    noseTop: g.nose * H,
    belt: [g.belt[0] * H, g.belt[1] * H],
    hoodRear,
    roofFront: hoodRear[0] + g.rake * (H - hoodRear[1]),
    roofRear: g.roofRear(L, fo, WB),
    bPillar, doorEnd, dloRear,
    tail: g.tail,
    deck: g.deck(L, fo, WB, H),
    tailTop: g.tailTop * H,
    grilleScale: 1,
    ...LOOKS[look],
  };
  return { ...base, ...over };
}

// ---------------------------------------------------------------------------
// Catalogue: every chassis in the one2car scrape / variants table.
// Keys are tried as `${series}|${code}`, `${code}:${body_type}`, `${code}`,
// then `${series}@${year_start}` (for rows whose code is a year range).
// ---------------------------------------------------------------------------

const F30_POINTS = {
  frontOverhang: 808, track: 1520, tyre: 650, rim: 457,
  noseTop: 705, belt: [955, 1020] as [number, number], hoodRear: [1660, 968] as [number, number],
  roofFront: 2250, roofRear: 3050, bPillar: 2630, doorEnd: 3550, dloRear: 3600,
  deck: [3830, 1032] as [number, number], tailTop: 1025,
};

export const CAR_SPECS: Record<string, CarSpec> = {
  // ── BMW ────────────────────────────────────────────────────────────────
  // 1 / 2 Series
  F20: car('hatch', [4324, 1765, 1421, 2690], 17, 'bmw-f'),
  F22: car('coupe', [4432, 1774, 1418, 2690], 18, 'bmw-f'),
  F44: car('fastback', [4526, 1800, 1420, 2670], 18, 'bmw-g'),
  F74: car('fastback', [4546, 1800, 1445, 2670], 18, 'bmw-slim', { grilleScale: 0.85 }),
  F45: car('mpv', [4342, 1800, 1555, 2670], 17, 'bmw-f'),
  F46: car('mpv', [4556, 1800, 1608, 2780], 17, 'bmw-f'),
  G42: car('coupe', [4537, 1838, 1390, 2741], 19, 'bmw-g'),
  G87: car('coupe', [4580, 1887, 1403, 2747], 19, 'bmw-g', { exhaust: 'quad', grilleScale: 1.1 }),
  // 3 Series
  E21: car('coupe', [4355, 1610, 1380, 2563], 13, 'bmw-classic'),
  E30: car('coupe', [4325, 1645, 1380, 2570], 14, 'bmw-classic'),
  E36: car('hatch3', [4210, 1698, 1393, 2700], 15, 'bmw-90s'),
  'E36:sedan': car('sedan', [4433, 1698, 1393, 2700], 15, 'bmw-90s'),
  E46: car('coupe', [4488, 1757, 1369, 2725], 17, 'bmw-90s'),
  'E46:sedan': car('sedan', [4471, 1739, 1415, 2725], 16, 'bmw-90s'),
  'E46:wagon': car('wagon', [4478, 1739, 1452, 2725], 16, 'bmw-90s'),
  E90: car('sedan', [4520, 1817, 1421, 2760], 17, 'bmw-00s', {
    frontOverhang: 790, track: 1500, tyre: 640, rim: 432,
    noseTop: 690, belt: [965, 1010], hoodRear: [1600, 975],
    roofFront: 2180, roofRear: 2960, bPillar: 2560, doorEnd: 3420, dloRear: 3470,
    deck: [3720, 1020], tailTop: 1012,
  }),
  E92: car('coupe', [4580, 1782, 1395, 2760], 18, 'bmw-00s'),
  E93: car('cabrio', [4580, 1782, 1384, 2760], 18, 'bmw-00s'),
  F30: car('sedan', [4624, 1811, 1429, 2810], 18, 'bmw-f', F30_POINTS),
  F31: car('wagon', [4624, 1811, 1429, 2810], 18, 'bmw-f'),
  F34: car('liftback', [4824, 1828, 1508, 2920], 18, 'bmw-f', {
    frontOverhang: 808, track: 1540, tyre: 660, rim: 457,
    noseTop: 715, belt: [985, 1060], hoodRear: [1690, 1000],
    roofFront: 2320, roofRear: 3120, bPillar: 2720, dloRear: 4160,
    deck: [4600, 1160], tailTop: 1125,
  }),
  F80: car('sedan', [4671, 1877, 1424, 2812], 19, 'bmw-f', { exhaust: 'quad' }),
  G20: car('sedan', [4709, 1827, 1435, 2851], 18, 'bmw-g', {
    frontOverhang: 830, track: 1580, tyre: 670, rim: 457,
    noseTop: 720, belt: [960, 1030], hoodRear: [1710, 975],
    roofFront: 2310, roofRear: 3110, bPillar: 2700, doorEnd: 3650, dloRear: 3700,
    deck: [3920, 1042], tailTop: 1036,
  }),
  G28: car('sedan', [4829, 1827, 1463, 2961], 18, 'bmw-g'),
  G80: car('sedan', [4794, 1903, 1433, 2857], 19, 'bmw-vert', { exhaust: 'quad' }),
  G81: car('wagon', [4801, 1903, 1446, 2857], 19, 'bmw-vert', { exhaust: 'quad' }),
  // 4 Series
  F32: car('coupe', [4638, 1825, 1362, 2810], 18, 'bmw-f'),
  F33: car('cabrio', [4638, 1825, 1384, 2810], 18, 'bmw-f'),
  F36: car('fastback', [4638, 1825, 1389, 2810], 18, 'bmw-f'),
  F82: car('coupe', [4671, 1870, 1383, 2812], 19, 'bmw-f', { exhaust: 'quad' }),
  G22: car('coupe', [4768, 1852, 1383, 2851], 19, 'bmw-vert'),
  G26: car('fastback', [4783, 1852, 1448, 2856], 19, 'bmw-vert', { exhaust: 'hidden', wheelStyle: 'aero' }),
  G82: car('coupe', [4794, 1887, 1393, 2857], 19, 'bmw-vert', { exhaust: 'quad' }),
  // 5 Series
  E34: car('sedan', [4720, 1751, 1412, 2761], 15, 'bmw-classic'),
  E39: car('sedan', [4775, 1800, 1435, 2830], 17, 'bmw-90s'),
  E60: car('sedan', [4841, 1846, 1468, 2888], 17, 'bmw-00s'),
  F07: car('liftback', [4998, 1901, 1559, 3070], 19, 'bmw-f'),
  F10: car('sedan', [4899, 1860, 1464, 2968], 18, 'bmw-f'),
  F11: car('wagon', [4907, 1862, 1462, 2968], 18, 'bmw-f'),
  G30: car('sedan', [4936, 1868, 1479, 2975], 18, 'bmw-g'),
  G60: car('sedan', [5060, 1900, 1515, 2995], 19, 'bmw-slim'),
  'i5|G60': car('sedan', [5060, 1900, 1505, 2995], 20, 'bmw-slim', { exhaust: 'hidden', wheelStyle: 'aero' }),
  G90: car('sedan', [5096, 1970, 1510, 3006], 20, 'bmw-slim', { exhaust: 'quad' }),
  G99: car('wagon', [5096, 1970, 1516, 3006], 20, 'bmw-slim', { exhaust: 'quad' }),
  // 6 / 8 Series
  E63: car('coupe', [4820, 1855, 1374, 2780], 18, 'bmw-00s'),
  F13: car('coupe', [4894, 1894, 1369, 2855], 19, 'bmw-f'),
  G32: car('liftback', [5091, 1902, 1538, 3070], 19, 'bmw-g'),
  F92: car('coupe', [4867, 1907, 1362, 2827], 20, 'bmw-g', { exhaust: 'quad' }),
  // 7 Series
  E32: car('sedan', [4910, 1845, 1400, 2832], 15, 'bmw-classic'),
  E38: car('sedan', [5124, 1862, 1435, 3070], 16, 'bmw-90s'),
  E66: car('sedan', [5179, 1902, 1492, 3130], 18, 'bmw-00s', { grilleScale: 1.2 }),
  F02: car('sedan', [5212, 1902, 1479, 3210], 19, 'bmw-f', { grilleScale: 1.2 }),
  G12: car('sedan', [5238, 1902, 1479, 3210], 19, 'bmw-g', { grilleScale: 1.25 }),
  G13: car('sedan', [5238, 1902, 1479, 3210], 19, 'bmw-g', { grilleScale: 1.25 }),
  G70: car('sedan', [5391, 1950, 1544, 3215], 21, 'bmw-slim', { grilleScale: 1.3 }),
  'i7|G70': car('sedan', [5391, 1950, 1544, 3215], 21, 'bmw-slim', { grilleScale: 1.3, exhaust: 'hidden', wheelStyle: 'aero' }),
  // i
  I12: car('mid', [4689, 1942, 1291, 2800], 20, 'bmw-i8'),
  I15: car('mid', [4689, 1942, 1291, 2800], 20, 'bmw-i8', { open: true }),
  I20: car('suv', [4953, 1967, 1695, 3000], 21, 'bmw-slim', { grilleScale: 1.3, exhaust: 'hidden', wheelStyle: 'aero' }),
  G08: car('suv', [4734, 1891, 1668, 2864], 20, 'bmw-g', { grilleScale: 1.1, exhaust: 'hidden', wheelStyle: 'aero' }),
  // X
  E84: car('suv', [4454, 1798, 1545, 2760], 17, 'bmw-00s'),
  F48: car('suv', [4439, 1821, 1598, 2670], 18, 'bmw-f'),
  U11: car('suv', [4500, 1845, 1642, 2692], 18, 'bmw-slim', { grilleScale: 0.95 }),
  'iX1|U11': car('suv', [4500, 1845, 1642, 2692], 19, 'bmw-slim', { grilleScale: 0.95, exhaust: 'hidden', wheelStyle: 'aero' }),
  F39: car('suv', [4360, 1824, 1526, 2670], 19, 'bmw-g', { grilleScale: 0.95 }),
  U10: car('suvcoupe', [4554, 1845, 1560, 2692], 19, 'bmw-slim', { grilleScale: 0.95 }),
  'iX2|U10': car('suvcoupe', [4554, 1845, 1560, 2692], 20, 'bmw-slim', { grilleScale: 0.95, exhaust: 'hidden', wheelStyle: 'aero' }),
  E83: car('suv', [4565, 1853, 1674, 2795], 17, 'bmw-90s'),
  F25: car('suv', [4648, 1881, 1661, 2810], 18, 'bmw-f', { grilleScale: 1.1 }),
  G01: car('suv', [4708, 1891, 1676, 2864], 19, 'bmw-g', { grilleScale: 1.1 }),
  G45: car('suv', [4755, 1920, 1660, 2865], 20, 'bmw-slim', { grilleScale: 1.1 }),
  F26: car('suvcoupe', [4671, 1881, 1624, 2810], 19, 'bmw-f', { grilleScale: 1.1 }),
  G02: car('suvcoupe', [4752, 1918, 1621, 2864], 19, 'bmw-g', { grilleScale: 1.1 }),
  F98: car('suvcoupe', [4758, 1927, 1622, 2864], 21, 'bmw-g', { grilleScale: 1.1, exhaust: 'quad' }),
  E53: car('suv', [4667, 1872, 1707, 2820], 18, 'bmw-90s', { grilleScale: 1.1 }),
  E70: car('suv', [4854, 1933, 1766, 2933], 19, 'bmw-00s', { grilleScale: 1.15 }),
  F15: car('suv', [4886, 1938, 1762, 2933], 19, 'bmw-f', { grilleScale: 1.15 }),
  G05: car('suv', [4922, 2004, 1745, 2975], 20, 'bmw-g', { grilleScale: 1.2 }),
  E71: car('suvcoupe', [4877, 1983, 1690, 2933], 19, 'bmw-00s', { grilleScale: 1.15 }),
  F16: car('suvcoupe', [4909, 1989, 1702, 2933], 19, 'bmw-f', { grilleScale: 1.15 }),
  G06: car('suvcoupe', [4935, 2004, 1696, 2975], 21, 'bmw-g', { grilleScale: 1.2 }),
  G07: car('suv', [5151, 2000, 1805, 3105], 21, 'bmw-g', { grilleScale: 1.35 }),
  G09: car('suv', [5110, 2005, 1755, 3105], 22, 'bmw-slim', { grilleScale: 1.3, exhaust: 'quad' }),
  // Z
  'Z3|E36': car('roadster', [4025, 1692, 1288, 2459], 16, 'bmw-90s'),
  E85: car('roadster', [4091, 1781, 1299, 2495], 17, 'bmw-90s'),
  E89: car('roadster', [4239, 1790, 1291, 2496], 18, 'bmw-00s'),
  G29: car('roadster', [4324, 1864, 1304, 2470], 18, 'bmw-g'),

  // ── Mercedes-Benz ──────────────────────────────────────────────────────
  // Classics
  W111: car('sedan', [4875, 1795, 1495, 2750], 14, 'mb-classic'),
  W115: car('sedan', [4680, 1770, 1440, 2750], 14, 'mb-classic'),
  W116: car('sedan', [4960, 1870, 1430, 2865], 14, 'mb-classic'),
  W107: car('roadster', [4390, 1790, 1305, 2460], 14, 'mb-classic', { grille: 'mb-star' }),
  W123: car('sedan', [4725, 1786, 1438, 2795], 14, 'mb-classic'),
  'W123:coupe': car('coupe', [4640, 1786, 1395, 2710], 14, 'mb-classic'),
  'W123:wagon': car('wagon', [4725, 1786, 1475, 2795], 14, 'mb-classic'),
  W124: car('sedan', [4740, 1740, 1446, 2800], 15, 'mb-classic'),
  'W124:coupe': car('coupe', [4655, 1740, 1405, 2715], 15, 'mb-classic'),
  'W124:wagon': car('wagon', [4765, 1740, 1490, 2800], 15, 'mb-classic'),
  W126: car('sedan', [5160, 1820, 1440, 3075], 15, 'mb-classic'),
  'W126:coupe': car('coupe', [4935, 1828, 1407, 2850], 15, 'mb-classic'),
  W201: car('sedan', [4420, 1678, 1390, 2665], 15, 'mb-classic'),
  W140: car('sedan', [5113, 1886, 1486, 3040], 16, 'mb-classic'),
  R129: car('roadster', [4470, 1812, 1303, 2515], 16, 'mb-classic', { grille: 'mb-star' }),
  // A / B / CLA
  W169: car('mpv', [3838, 1764, 1593, 2568], 15, 'mb-90s', { grille: 'mb-star' }),
  W176: car('hatch', [4292, 1780, 1433, 2699], 18, 'mb-00s', { grille: 'mb-diamond' }),
  W177: car('sedan', [4549, 1796, 1446, 2729], 17, 'mb-modern', { grille: 'mb-diamond' }),
  W245: car('mpv', [4270, 1777, 1604, 2778], 16, 'mb-90s', { grille: 'mb-star' }),
  W246: car('mpv', [4359, 1786, 1557, 2699], 17, 'mb-00s', { grille: 'mb-star' }),
  W117: car('fastback', [4630, 1777, 1432, 2699], 18, 'mb-00s', { grille: 'mb-diamond' }),
  W118: car('fastback', [4688, 1830, 1439, 2729], 19, 'mb-modern', { grille: 'mb-pana' }),
  W174: car('fastback', [4723, 1855, 1468, 2790], 19, 'mb-eq'),
  // C / CLC / CLK / CLE
  W202: car('sedan', [4487, 1720, 1420, 2690], 15, 'mb-90s', { lamp: 'mb-rect' }),
  W203: car('sedan', [4526, 1728, 1427, 2715], 16, 'mb-90s'),
  'CLC-Class|W203': car('hatch3', [4446, 1728, 1406, 2715], 17, 'mb-90s', { grille: 'mb-star' }),
  W204: car('sedan', [4581, 1770, 1447, 2760], 17, 'mb-00s'),
  'W204:coupe': car('coupe', [4590, 1770, 1406, 2760], 18, 'mb-00s', { grille: 'mb-star' }),
  W205: car('sedan', [4686, 1810, 1442, 2840], 18, 'mb-modern'),
  W206: car('sedan', [4751, 1820, 1438, 2865], 18, 'mb-new'),
  W208: car('coupe', [4567, 1722, 1371, 2690], 16, 'mb-90s'),
  W209: car('coupe', [4638, 1740, 1413, 2715], 17, 'mb-90s', { grille: 'mb-star' }),
  W236: car('coupe', [4850, 1860, 1428, 2865], 19, 'mb-new'),
  // E / CLS / CL
  W210: car('sedan', [4795, 1799, 1433, 2833], 16, 'mb-90s'),
  W211: car('sedan', [4818, 1822, 1452, 2854], 17, 'mb-90s'),
  W212: car('sedan', [4868, 1854, 1474, 2874], 17, 'mb-00s'),
  W213: car('sedan', [4923, 1852, 1468, 2939], 18, 'mb-modern'),
  W214: car('sedan', [4949, 1880, 1468, 2961], 19, 'mb-new'),
  W207: car('coupe', [4698, 1786, 1398, 2760], 18, 'mb-00s', { grille: 'mb-star' }),
  W238: car('coupe', [4826, 1860, 1430, 2873], 19, 'mb-modern'),
  W219: car('fastback', [4910, 1873, 1390, 2854], 18, 'mb-90s', { grille: 'mb-star', tailLamp: 'mb-00s' }),
  W218: car('fastback', [4940, 1881, 1416, 2874], 18, 'mb-cls', {
    frontOverhang: 880, track: 1600, tyre: 670, rim: 457,
    noseTop: 700, belt: [940, 990], hoodRear: [1860, 960],
    roofFront: 2420, roofRear: 2980, bPillar: 2760, doorEnd: 3930, dloRear: 3980,
    deck: [4330, 1005], tailTop: 998,
  }),
  W257: car('fastback', [4988, 1890, 1435, 2939], 19, 'mb-modern', { grille: 'mb-diamond' }),
  W216: car('coupe', [5065, 1871, 1418, 2955], 19, 'mb-00s', { grille: 'mb-star' }),
  // S
  W220: car('sedan', [5158, 1855, 1444, 3085], 17, 'mb-90s'),
  W221: car('sedan', [5206, 1871, 1485, 3165], 18, 'mb-00s'),
  W222: car('sedan', [5246, 1899, 1496, 3165], 19, 'mb-modern', { grille: 'mb-hood3' }),
  W223: car('sedan', [5289, 1921, 1503, 3216], 20, 'mb-new', { grille: 'mb-hood3' }),
  // SL / SLK / SLC / AMG GT
  R170: car('roadster', [3995, 1715, 1265, 2400], 16, 'mb-90s', { grille: 'mb-star' }),
  R171: car('roadster', [4089, 1777, 1296, 2430], 17, 'mb-90s', { grille: 'mb-star' }),
  R172: car('roadster', [4134, 1810, 1301, 2430], 18, 'mb-00s', { grille: 'mb-diamond' }),
  R230: car('roadster', [4535, 1827, 1298, 2560], 18, 'mb-90s', { grille: 'mb-star' }),
  R231: car('roadster', [4612, 1877, 1314, 2585], 19, 'mb-00s', { grille: 'mb-diamond', lamp: 'mb-slim' }),
  R232: car('roadster', [4705, 1915, 1359, 2700], 21, 'mb-gt', { lamp: 'mb-new' }),
  'AMG GT@2015': car('gt', [4546, 1939, 1288, 2630], 19, 'mb-gt'),
  'AMG GT@2017': car('gt', [4551, 2007, 1284, 2630], 20, 'mb-gt'),
  // SUVs
  W156: car('suv', [4417, 1804, 1494, 2699], 18, 'mb-00s', { grille: 'mb-star' }),
  W247: car('suv', [4410, 1834, 1611, 2729], 18, 'mb-modern'),
  'GLB-Class|W247': car('suv', [4634, 1834, 1658, 2829], 18, 'mb-modern'),
  W253: car('suv', [4656, 1890, 1639, 2873], 19, 'mb-modern'),
  W254: car('suvcoupe', [4763, 1890, 1602, 2888], 20, 'mb-new'),
  W164: car('suv', [4780, 1911, 1815, 2915], 18, 'mb-90s', { grille: 'mb-star' }),
  W166: car('suv', [4804, 1926, 1796, 2915], 19, 'mb-00s', { grille: 'mb-star' }),
  'GLE-Class|W166': car('suv', [4819, 1935, 1796, 2915], 19, 'mb-modern'),
  'GL-Class|W166': car('suv', [5120, 1934, 1850, 3075], 19, 'mb-00s', { grille: 'mb-star' }),
  'GLS-Class|W166': car('suv', [5130, 1934, 1850, 3075], 20, 'mb-modern'),
  W167: car('suv', [4924, 2018, 1772, 2995], 20, 'mb-modern'),
  'GLS-Class|W167': car('suv', [5207, 2030, 1823, 3135], 21, 'mb-modern'),
  W292: car('suvcoupe', [4900, 2003, 1731, 2915], 21, 'mb-modern'),
  W463: car('box', [4817, 1931, 1969, 2890], 20, 'mb-g'),
  W251: car('mpv', [5157, 1922, 1661, 3215], 18, 'mb-90s', { grille: 'mb-star' }),
  // EQ
  W243: car('suv', [4684, 1834, 1667, 2829], 18, 'mb-eq'),
  W294: car('suv', [4863, 1940, 1686, 3030], 20, 'mb-eq'),
  W295: car('fastback', [4946, 1961, 1512, 3120], 20, 'mb-eq', { hoodRear: [1500, 1000] }),
  W296: car('suv', [5125, 1959, 1718, 3210], 21, 'mb-eq'),
  W297: car('fastback', [5216, 1926, 1512, 3210], 21, 'mb-eq', { hoodRear: [1560, 1000] }),
  // Vans
  'Sprinter@2007': car('van', [5910, 1993, 2435, 3665], 16, 'mb-van'),
  'Sprinter@2019': car('van', [5932, 2020, 2356, 3665], 16, 'mb-van', { lamp: 'mb-slim' }),
  W638: car('minivan', [4660, 1880, 1844, 3000], 15, 'mb-van'),
  W639: car('minivan', [4748, 1901, 1875, 3200], 16, 'mb-van'),
  W447: car('minivan', [5140, 1928, 1880, 3200], 18, 'mb-van', { lamp: 'mb-slim' }),

  // ── Audi (rows keyed by series + first model year) ─────────────────────
  'A1@2010': car('hatch3', [3954, 1740, 1416, 2469], 17, 'audi-sf'),
  'A1@2019': car('hatch', [4029, 1740, 1409, 2563], 17, 'audi-wide'),
  'A3@2012': car('hatch', [4335, 1800, 1411, 2631], 19, 'audi-sf'),
  'A4@2016': car('sedan', [4726, 1842, 1427, 2820], 18, 'audi-wide'),
  'A5@2016': car('coupe', [4673, 1846, 1371, 2764], 19, 'audi-wide'),
  'A6@2018': car('wagon', [4995, 1951, 1460, 2928], 22, 'audi-oct', { exhaust: 'dual' }),
  'A7@2010': car('fastback', [4969, 1911, 1420, 2914], 19, 'audi-sf'),
  'A7@2018': car('fastback', [4969, 1908, 1422, 2926], 20, 'audi-oct'),
  'A8@2010': car('sedan', [5137, 1949, 1460, 2992], 19, 'audi-sf'),
  'A8@2018': car('sedan', [5172, 1945, 1473, 2998], 20, 'audi-oct'),
  'e-tron@2020': car('suv', [4901, 1935, 1629, 2928], 20, 'audi-etron'),
  'Q2@2017': car('suv', [4191, 1794, 1508, 2601], 17, 'audi-wide'),
  'Q3@2012': car('suv', [4385, 1831, 1608, 2603], 18, 'audi-sf'),
  'Q3@2019': car('suv', [4484, 1849, 1585, 2680], 19, 'audi-wide'),
  'Q5@2008': car('suv', [4629, 1880, 1653, 2807], 19, 'audi-sf'),
  'Q5@2017': car('suv', [4663, 1893, 1659, 2819], 19, 'audi-wide'),
  'Q7@2016': car('suv', [5052, 1968, 1741, 2994], 20, 'audi-wide'),
  'Q8@2018': car('suvcoupe', [4986, 1995, 1705, 2995], 21, 'audi-oct'),
  'R8@2006': car('mid', [4431, 1904, 1252, 2650], 19, 'audi-r8'),
  'R8@2016': car('mid', [4426, 1940, 1244, 2650], 20, 'audi-r8', { open: true }),
  'TT@1998': car('coupe', [4041, 1764, 1345, 2422], 17, 'audi-90s', { tail: 'fastback', deck: [3600, 990] }),
  'TT@2006': car('coupe', [4178, 1842, 1352, 2468], 18, 'audi-sf', { tail: 'fastback', deck: [3720, 1000] }),
  'TT@2014': car('coupe', [4177, 1832, 1353, 2505], 19, 'audi-wide', { tail: 'fastback', deck: [3720, 1000] }),
};

// Real chassis codes, should the variants table switch to them later.
const ALIASES: Record<string, string> = {
  B9: 'A4@2016', F5: 'A5@2016', C8: 'A6@2018', '4G8': 'A7@2010', '4K8': 'A7@2018',
  D4: 'A8@2010', D5: 'A8@2018', GE: 'e-tron@2020', GA: 'Q2@2017', '8U': 'Q3@2012',
  F3: 'Q3@2019', '8R': 'Q5@2008', FY: 'Q5@2017', '4M': 'Q7@2016', '4MN': 'Q8@2018',
  '42': 'R8@2006', '4S': 'R8@2016', '8N': 'TT@1998', '8J': 'TT@2006', '8S': 'TT@2014',
  '8X': 'A1@2010', GB: 'A1@2019', '8V': 'A3@2012', 'TT@2008': 'TT@2006',
  C190: 'AMG GT@2015', X166: 'GL-Class|W166', X167: 'GLS-Class|W167', H247: 'W247', X247: 'GLB-Class|W247',
  C292: 'W292', C238: 'W238', C207: 'W207', V177: 'W177', X156: 'W156', X253: 'W253', C254: 'W254',
};

const BODY_FROM_TYPE: Record<string, Body> = {
  sedan: 'sedan', coupe: 'coupe', convertible: 'cabrio', hatchback: 'hatch', wagon: 'wagon', suv: 'suv', van: 'van',
};
const FALLBACK_DIMS: Record<Body, [number, number, number, number]> = {
  sedan: [4750, 1840, 1450, 2860], fastback: [4900, 1880, 1420, 2900], coupe: [4650, 1830, 1390, 2800],
  cabrio: [4650, 1830, 1390, 2800], roadster: [4300, 1820, 1300, 2500], gt: [4550, 1940, 1290, 2630],
  mid: [4450, 1920, 1260, 2650], liftback: [4950, 1880, 1530, 3000], hatch: [4300, 1790, 1430, 2680],
  hatch3: [4100, 1760, 1420, 2550], wagon: [4800, 1850, 1470, 2860], mpv: [4400, 1800, 1580, 2700],
  suv: [4750, 1900, 1680, 2870], suvcoupe: [4800, 1920, 1620, 2880], van: [5900, 2000, 2400, 3665],
  minivan: [5100, 1920, 1880, 3200], box: [4800, 1930, 1970, 2890],
};
const BRAND_LOOK: Record<string, LookName> = { BMW: 'bmw-g', 'Mercedes-Benz': 'mb-modern', Audi: 'audi-wide' };

export function specFor(variant: Variant): CarSpec {
  const c = variant.chassis;
  const keys = [
    `${c.series.name}|${c.chassis_code}`,
    `${c.chassis_code}:${c.body_type ?? ''}`,
    c.chassis_code,
    `${c.series.name}@${c.year_start}`,
  ];
  for (const k of keys) {
    const spec = CAR_SPECS[k] ?? CAR_SPECS[ALIASES[k]];
    if (spec) return spec;
  }
  // Unknown chassis: a proportionate stand-in in the brand's current look.
  const body = BODY_FROM_TYPE[c.body_type ?? ''] ?? 'sedan';
  const look = BRAND_LOOK[c.series.brand.name];
  return look
    ? car(body, FALLBACK_DIMS[body], 18, look)
    : car(body, FALLBACK_DIMS[body], 18, 'bmw-g', { lamp: 'plain', grille: 'plain', tailLamp: 'plain', hofmeisterKink: false });
}

export type DrawingView = 'front' | 'side' | 'rear';
