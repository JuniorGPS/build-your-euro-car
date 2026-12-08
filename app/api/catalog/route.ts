import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { Variant } from '@/types/euro-car';

// variants → chassis → series → brands, plus the engine, in one request.
const VARIANT_SELECT = `
  id, badge, factory_hp, year_start, year_end, used_car_price_thb,
  chassis:chassis!inner (
    id, chassis_code, body_type, year_start, year_end,
    series:series!inner ( id, name, brand:brands!inner ( id, name, country ) )
  ),
  engine:engines!inner ( id, engine_code, fuel, cylinders )
`;

export async function GET() {
  try {
    const { data, error } = await supabase.from('variants').select(VARIANT_SELECT);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const variants = (data ?? []) as unknown as Variant[];

    // Brand → series → chassis generation → variant year → badge.
    // Chassis that share a start year (E92/E93, F10/F11…) are kept together by
    // code + id, so each generation's variants stay contiguous.
    variants.sort(
      (a, b) =>
        a.chassis.series.brand.name.localeCompare(b.chassis.series.brand.name) ||
        a.chassis.series.name.localeCompare(b.chassis.series.name, undefined, { numeric: true }) ||
        a.chassis.year_start - b.chassis.year_start ||
        a.chassis.chassis_code.localeCompare(b.chassis.chassis_code, undefined, { numeric: true }) ||
        a.chassis.id - b.chassis.id ||
        a.year_start - b.year_start ||
        a.badge.localeCompare(b.badge, undefined, { numeric: true })
    );

    return NextResponse.json({ variants });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error' },
      { status: 500 }
    );
  }
}
