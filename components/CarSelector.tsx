'use client';

import { Car } from 'lucide-react';
import type { Variant } from '@/types/euro-car';
import { formatYears, seriesOf } from '@/types/euro-car';

interface Props {
  brands: string[];
  selectedBrand: string;
  onSelectBrand: (brand: string) => void;
  seriesList: string[];
  selectedSeries: string;
  onSelectSeries: (series: string) => void;
  variants: Variant[]; // variants of the selected brand + series
  activeVariant: Variant;
  onSelectVariant: (variant: Variant) => void;
}

const fuelBadge = (fuel: string) => {
  switch (fuel) {
    case 'phev':
    case 'hybrid':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'diesel':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'electric':
      return 'bg-violet-500/15 text-violet-300 border-violet-500/30';
    default:
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  }
};

const pillClass = (active: boolean) =>
  `px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer ${
    active
      ? 'bg-sky-400 text-slate-950 font-semibold shadow-lg shadow-sky-400/20'
      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
  }`;

export default function CarSelector({
  brands,
  selectedBrand,
  onSelectBrand,
  seriesList,
  selectedSeries,
  onSelectSeries,
  variants,
  activeVariant,
  onSelectVariant,
}: Props) {
  // Group the series' variants by chassis generation (already sorted by the API)
  const byChassis = variants.reduce<{ chassis: Variant['chassis']; items: Variant[] }[]>(
    (groups, v) => {
      const last = groups[groups.length - 1];
      if (last && last.chassis.id === v.chassis.id) last.items.push(v);
      else groups.push({ chassis: v.chassis, items: [v] });
      return groups;
    },
    []
  );

  return (
    <section className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/15 text-sky-400 font-mono text-xs font-bold border border-sky-500/30">
          01
        </span>
        <div className="flex items-center gap-2">
          <Car className="w-5 h-5 text-sky-400" />
          <h2 className="text-lg font-semibold text-white">เลือกรุ่นและรหัสเครื่องยนต์</h2>
        </div>
      </div>

      {/* Brand pills */}
      <div className="flex flex-wrap gap-2 mb-3">
        {brands.map((brand) => (
          <button
            key={brand}
            type="button"
            onClick={() => onSelectBrand(brand)}
            className={pillClass(brand === selectedBrand)}
          >
            {brand}
          </button>
        ))}
      </div>

      {/* Series pills */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {seriesList.map((series) => {
          const active = series === selectedSeries;
          return (
            <button
              key={series}
              type="button"
              onClick={() => onSelectSeries(series)}
              className={`px-3 py-1 rounded-lg text-xs border transition cursor-pointer ${
                active
                  ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {series}
            </button>
          );
        })}
      </div>

      {/* Variants grouped by chassis */}
      <div className="space-y-5">
        {byChassis.map(({ chassis, items }) => (
          <div key={chassis.id}>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-sm font-bold text-white font-mono">{chassis.chassis_code}</span>
              <span className="text-xs text-slate-500">
                {seriesOf(items[0])} • {formatYears(chassis.year_start, chassis.year_end)}
                {chassis.body_type ? ` • ${chassis.body_type}` : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {items.map((variant) => {
                const isSelected = variant.id === activeVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => onSelectVariant(variant)}
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-sky-400 ring-1 ring-sky-400/40 shadow-md'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-slate-400">
                        ตัวถัง {chassis.chassis_code}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-md border font-medium uppercase ${fuelBadge(
                          variant.engine.fuel
                        )}`}
                      >
                        {variant.engine.fuel} ({variant.engine.engine_code})
                      </span>
                    </div>

                    <div className="text-lg font-bold text-white mt-1.5">{variant.badge}</div>

                    <div className="grid grid-cols-3 gap-2 text-xs text-slate-400 mt-3 pt-3 border-t border-slate-800/80">
                      <div>
                        <span className="block text-[11px] text-slate-500">แรงม้า</span>
                        <span className="text-slate-200 font-semibold">
                          {variant.factory_hp ? `${variant.factory_hp} hp` : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-500">สูบ</span>
                        <span className="text-slate-200 font-semibold">
                          {variant.engine.cylinders ?? '—'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] text-slate-500">ปีผลิต</span>
                        <span className="text-slate-200 font-semibold">
                          {formatYears(variant.year_start, variant.year_end)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
