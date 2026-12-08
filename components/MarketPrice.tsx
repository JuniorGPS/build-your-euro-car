'use client';

import type { Variant } from '@/types/euro-car';
import { brandOf } from '@/types/euro-car';
import Step from '@/components/ui/Step';

const formatNum = (n: number) => new Intl.NumberFormat('th-TH').format(Math.round(n));

/** Used market price for the selected variant, straight from variants.used_car_price_thb. */
export default function MarketPrice({ variant }: { variant: Variant }) {
  const price = variant.used_car_price_thb;

  return (
    <Step id="price" index="02" title="ราคามือสองในตลาด">
      <p className="text-xs text-[var(--muted)]">
        {brandOf(variant)} {variant.badge} · {variant.chassis.chassis_code}
      </p>
      {price !== null ? (
        <p className="mt-2 text-4xl font-light tabular-nums tracking-tight text-white">
          <span className="mr-1.5 text-2xl text-[var(--muted)]">฿</span>
          {formatNum(price)}
        </p>
      ) : (
        <p className="mt-2 text-sm text-[var(--muted)]">ยังไม่มีข้อมูลราคามือสองของรุ่นนี้</p>
      )}
    </Step>
  );
}
