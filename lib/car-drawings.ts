import type { Variant } from '@/types/euro-car';

/**
 * Drawing specs for the 2D front / side / rear illustrations.
 * All values are millimetres, measured from the ground (y) and from the
 * front bumper (x, side view). Overall dimensions are the published figures
 * for each chassis; the silhouette points are traced to match its profile.
 */

export type FrontStyle = 'bmw-e90' | 'bmw-f30' | 'bmw-g20' | 'mb-w218' | 'generic';
export type RearStyle = 'bmw-e90' | 'bmw-f30' | 'bmw-f34' | 'bmw-g20' | 'mb-w218' | 'generic';
export type TailShape = 'notch' | 'fastback' | 'hatch';
export type WheelStyle = 'multi' | 'twin5';

export interface CarSpec {
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  frontOverhang: number;
  track: number;
  tyre: number; // tyre outer diameter
  rim: number; // rim diameter
  wheelStyle: WheelStyle;
  noseTop: number; // top of the headlights / front face
  belt: [number, number]; // window sill height at the A-pillar and C-pillar
  hoodRear: [number, number]; // windshield base (x, y)
  roofFront: number; // x where the roof crown starts
  roofRear: number; // x where the roof starts falling
  bPillar: number; // x of the B-pillar
  dloRear: number; // x where the side glass ends
  hofmeisterKink: boolean;
  tail: TailShape;
  deck: [number, number]; // boot-lid start (x, y)
  tailTop: number; // height of the rear top edge
  front: FrontStyle;
  rear: RearStyle;
  exhaust: 'twin-left' | 'dual-trapezoid' | 'hidden';
}

export const CAR_SPECS: Record<string, CarSpec> = {
  // BMW 3 Series sedan, 2005–2012
  E90: {
    length: 4520, width: 1817, height: 1421, wheelbase: 2760, frontOverhang: 790,
    track: 1500, tyre: 640, rim: 432, wheelStyle: 'multi',
    noseTop: 690, belt: [965, 1010], hoodRear: [1600, 975],
    roofFront: 2180, roofRear: 2960, bPillar: 2560, dloRear: 3470, hofmeisterKink: true,
    tail: 'notch', deck: [3720, 1020], tailTop: 1012,
    front: 'bmw-e90', rear: 'bmw-e90', exhaust: 'twin-left',
  },
  // BMW 3 Series sedan, 2012–2019
  F30: {
    length: 4624, width: 1811, height: 1429, wheelbase: 2810, frontOverhang: 808,
    track: 1520, tyre: 650, rim: 457, wheelStyle: 'multi',
    noseTop: 705, belt: [955, 1020], hoodRear: [1660, 968],
    roofFront: 2250, roofRear: 3050, bPillar: 2630, dloRear: 3600, hofmeisterKink: true,
    tail: 'notch', deck: [3830, 1032], tailTop: 1025,
    front: 'bmw-f30', rear: 'bmw-f30', exhaust: 'twin-left',
  },
  // BMW 3 Series Gran Turismo, 2013–2020
  F34: {
    length: 4824, width: 1828, height: 1508, wheelbase: 2920, frontOverhang: 808,
    track: 1540, tyre: 660, rim: 457, wheelStyle: 'multi',
    noseTop: 715, belt: [985, 1060], hoodRear: [1690, 1000],
    roofFront: 2320, roofRear: 3120, bPillar: 2720, dloRear: 4160, hofmeisterKink: true,
    tail: 'hatch', deck: [4600, 1160], tailTop: 1125,
    front: 'bmw-f30', rear: 'bmw-f34', exhaust: 'twin-left',
  },
  // BMW 3 Series sedan, 2019–
  G20: {
    length: 4709, width: 1827, height: 1435, wheelbase: 2851, frontOverhang: 830,
    track: 1580, tyre: 670, rim: 457, wheelStyle: 'multi',
    noseTop: 720, belt: [960, 1030], hoodRear: [1710, 975],
    roofFront: 2310, roofRear: 3110, bPillar: 2700, dloRear: 3700, hofmeisterKink: true,
    tail: 'notch', deck: [3920, 1042], tailTop: 1036,
    front: 'bmw-g20', rear: 'bmw-g20', exhaust: 'twin-left',
  },
  // Mercedes-Benz CLS, 2011–2018
  W218: {
    length: 4940, width: 1881, height: 1416, wheelbase: 2874, frontOverhang: 880,
    track: 1600, tyre: 670, rim: 457, wheelStyle: 'twin5',
    noseTop: 700, belt: [940, 990], hoodRear: [1860, 960],
    roofFront: 2420, roofRear: 2980, bPillar: 2760, dloRear: 3980, hofmeisterKink: false,
    tail: 'fastback', deck: [4330, 1005], tailTop: 998,
    front: 'mb-w218', rear: 'mb-w218', exhaust: 'dual-trapezoid',
  },
};

/** A neutral mid-size sedan for chassis without a hand-tuned spec. */
const GENERIC: CarSpec = {
  length: 4700, width: 1830, height: 1440, wheelbase: 2840, frontOverhang: 830,
  track: 1560, tyre: 660, rim: 457, wheelStyle: 'twin5',
  noseTop: 710, belt: [960, 1025], hoodRear: [1700, 975],
  roofFront: 2300, roofRear: 3100, bPillar: 2690, dloRear: 3690, hofmeisterKink: false,
  tail: 'notch', deck: [3900, 1040], tailTop: 1032,
  front: 'generic', rear: 'generic', exhaust: 'hidden',
};

export function specFor(variant: Variant): CarSpec {
  const known = CAR_SPECS[variant.chassis.chassis_code];
  if (known) return known;
  const brand = variant.chassis.series.brand.name;
  if (brand === 'BMW') return { ...CAR_SPECS.G20 };
  return GENERIC;
}

export type DrawingView = 'front' | 'side' | 'rear';
