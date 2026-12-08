// ---- Reference tables (brands → series → chassis, engines) ----

export interface Brand {
  id: number;
  name: string;
  country: string | null;
}

export interface Series {
  id: number;
  name: string;
  brand: Brand;
}

export interface Chassis {
  id: number;
  chassis_code: string;
  body_type: string | null;
  year_start: number;
  year_end: number | null;
  series: Series;
}

export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'phev' | 'electric';

export interface Engine {
  id: number;
  engine_code: string;
  fuel: FuelType | string;
  cylinders: number | null;
}

// ---- public.variants row, with its chassis and engine embedded ----

export interface Variant {
  id: number;
  badge: string;
  factory_hp: number | null;
  year_start: number;
  year_end: number | null; // null = still in production
  used_car_price_thb: number | null; // median asking price of used listings (set by etl/data/load.py)
  chassis: Chassis;
  engine: Engine;
}

// ---- Not backed by a table in the new schema yet ----

export interface CommonIssue {
  id: number;
  variant_id: number;
  issue_title: string;
  system_category: string;
  trigger_mileage: number;
  est_cost_min: number;
  est_cost_max: number;
  is_critical: boolean;
}

export interface InsurancePlan {
  id: number;
  provider_name: string;
  plan_name: string;
  tier: string;
  repair_type: 'DEALER' | 'GARAGE';
  base_rate: number | null;
  fixed_price: number | null;
  phev_surcharge_rate: number;
  max_car_age: number;
}

export interface CatalogResponse {
  variants: Variant[];
}

// ---- Display helpers ----

export const brandOf = (v: Variant) => v.chassis.series.brand.name;
export const seriesOf = (v: Variant) => v.chassis.series.name;

export const formatYears = (start: number, end: number | null) =>
  end === null ? `${start}–ปัจจุบัน` : start === end ? `${start}` : `${start}–${end}`;
