'use client';

import { Check } from 'lucide-react';
import type { Variant } from '@/types/euro-car';
import { formatYears } from '@/types/euro-car';
import Step from '@/components/ui/Step';

interface Props {
  seriesList: string[];
  selectedSeries: string;
  onSelectSeries: (series: string) => void;
  variants: Variant[]; // variants of the selected brand + series, sorted by the API
  activeVariant: Variant;
  onSelectVariant: (variant: Variant) => void;
}

const FUEL_SHORT: Record<string, string> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  hybrid: 'Hybrid',
  phev: 'PHEV',
  electric: 'EV',
};

export default function CarSelector({
  seriesList,
  selectedSeries,
  onSelectSeries,
  variants,
  activeVariant,
  onSelectVariant,
}: Props) {
  // One group per chassis generation (in order of first appearance), so a
  // chassis never renders twice even if its variants arrive interleaved.
  const byChassis = new Map<number, { chassis: Variant['chassis']; items: Variant[] }>();
  for (const v of variants) {
    const group = byChassis.get(v.chassis.id);
    if (group) group.items.push(v);
    else byChassis.set(v.chassis.id, { chassis: v.chassis, items: [v] });
  }
  const generations = [...byChassis.values()];

  return (
    <Step id="model" index="01" title="เลือกรุ่นรถ" subtitle="ซีรีส์ เจเนอเรชัน และรุ่นย่อยเครื่องยนต์">
      {/* Series segmented control */}
      <div className="no-scrollbar -mx-1 mb-6 flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-black/25 p-1">
        {seriesList.map((series) => {
          const active = series === selectedSeries;
          return (
            <button
              key={series}
              type="button"
              onClick={() => onSelectSeries(series)}
              className={`flex-1 shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm transition-all duration-300 ${
                active
                  ? 'bg-white/90 text-black shadow-[0_4px_18px_rgba(0,0,0,.35)]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {series}
            </button>
          );
        })}
      </div>

      <div className="space-y-6">
        {generations.map(({ chassis, items }) => (
          <div key={chassis.id}>
            <div className="mb-2 flex items-baseline justify-between px-1">
              <span className="font-mono text-sm tracking-wider text-white">{chassis.chassis_code}</span>
              <span className="text-xs text-[var(--faint)]">
                {formatYears(chassis.year_start, chassis.year_end)}
              </span>
            </div>

            <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-black/20">
              {items.map((variant) => {
                const selected = variant.id === activeVariant.id;
                return (
                  <li key={variant.id} className="border-b border-white/[0.06] last:border-0">
                    <button
                      type="button"
                      onClick={() => onSelectVariant(variant)}
                      aria-pressed={selected}
                      className={`group flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors duration-300 ${
                        selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-all duration-300 ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-black'
                            : 'border-white/25 group-hover:border-white/50'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-base text-white">{variant.badge}</span>
                        <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">
                          {FUEL_SHORT[variant.engine.fuel] ?? variant.engine.fuel} ·{' '}
                          <span className="font-mono">{variant.engine.engine_code}</span> ·{' '}
                          {formatYears(variant.year_start, variant.year_end)}
                        </span>
                      </span>

                      {variant.factory_hp !== null && (
                        <span className="shrink-0 text-right">
                          <span className="block text-lg font-light text-white">{variant.factory_hp}</span>
                          <span className="block text-[10px] uppercase tracking-widest text-[var(--faint)]">
                            hp
                          </span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Step>
  );
}
