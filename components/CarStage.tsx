'use client';

import { useState } from 'react';
import type { Variant } from '@/types/euro-car';
import { brandOf, formatYears, seriesOf } from '@/types/euro-car';
import { PAINTS, type Paint } from '@/lib/car-theme';
import { specFor, type DrawingView } from '@/lib/car-drawings';
import Glass from '@/components/ui/Glass';
import CarDrawing from '@/components/CarDrawing';

const VIEWS: { id: DrawingView; label: string }[] = [
  { id: 'front', label: 'ด้านหน้า' },
  { id: 'side', label: 'ด้านข้าง' },
  { id: 'rear', label: 'ด้านหลัง' },
];

interface Props {
  variant: Variant;
  paint: Paint;
  onPaintChange: (p: Paint) => void;
}

const FUEL_TH: Record<string, string> = {
  petrol: 'เบนซิน',
  diesel: 'ดีเซล',
  hybrid: 'ไฮบริด',
  phev: 'ปลั๊กอินไฮบริด',
  electric: 'ไฟฟ้า',
};

export default function CarStage({ variant, paint, onPaintChange }: Props) {
  const [view, setView] = useState<DrawingView>('side');
  const spec = specFor(variant);
  const chassis = variant.chassis;

  // Only columns that have a value for this row
  const specs = [
    { label: 'กำลังสูงสุด', value: variant.factory_hp, unit: 'hp' },
    { label: 'เครื่องยนต์', value: variant.engine.engine_code, unit: '' },
    { label: 'จำนวนสูบ', value: variant.engine.cylinders, unit: 'สูบ' },
    { label: 'เชื้อเพลิง', value: variant.engine.fuel ? (FUEL_TH[variant.engine.fuel] ?? variant.engine.fuel) : null, unit: '' },
  ].filter((s) => s.value !== null && s.value !== undefined && s.value !== '');

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Floor glow */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[16%] mx-auto h-[38%] w-[80%] rounded-[100%] bg-[radial-gradient(closest-side,rgba(255,255,255,0.10),transparent)] blur-2xl" />

      {/* Drawing */}
      <div className="absolute inset-x-0 bottom-[34%] top-[37%] flex items-center justify-center px-6 sm:bottom-[22%] sm:top-[26%] sm:px-12">
        <CarDrawing
          key={`${chassis.chassis_code}-${view}`}
          spec={spec}
          view={view}
          paint={paint.hex}
          className={`rise h-full ${view === 'side' ? 'w-full max-w-[1000px]' : 'aspect-[1.3] max-w-full'}`}
        />
      </div>

      {/* Title */}
      <div key={variant.id} className="pointer-events-none relative z-10 px-6 pt-24 sm:px-10 lg:pt-28">
        <p className="eyebrow rise">
          {brandOf(variant)} · {seriesOf(variant)}
        </p>
        <h1
          className="rise mt-3 text-5xl font-light tracking-[-0.03em] text-white sm:text-7xl xl:text-8xl"
          style={{ animationDelay: '60ms' }}
        >
          {variant.badge}
        </h1>
        <p className="rise mt-3 text-sm text-[var(--muted)]" style={{ animationDelay: '120ms' }}>
          ตัวถัง <span className="font-mono text-white/80">{chassis.chassis_code}</span>
          <span className="mx-2 text-white/20">|</span>
          ปีผลิต {formatYears(variant.year_start, variant.year_end)}
          {chassis.body_type && (
            <>
              <span className="mx-2 text-white/20">|</span>
              <span className="capitalize">{chassis.body_type}</span>
            </>
          )}
        </p>
      </div>

      {/* Paint + rotation controls */}
      <div className="absolute left-6 top-[13.75rem] z-10 flex items-center gap-3 sm:left-auto sm:right-8 sm:top-24 sm:flex-col sm:items-end lg:top-28">
        <Glass className="flex items-center gap-1.5 rounded-full p-1.5 sm:gap-2">
          {PAINTS.map((p) => {
            const active = p.hex === paint.hex;
            return (
              <button
                key={p.hex}
                type="button"
                title={p.name}
                aria-label={p.name}
                aria-pressed={active}
                onClick={() => onPaintChange(p)}
                className={`relative h-6 w-6 rounded-full sm:h-7 sm:w-7 transition-transform duration-300 hover:scale-110 ${
                  active ? 'ring-2 ring-white/90 ring-offset-2 ring-offset-black/40' : ''
                }`}
                style={{
                  background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,${
                    0.25 + p.metalness * 0.35
                  }), transparent 46%), ${p.hex}`,
                  boxShadow: 'inset 0 -3px 6px rgba(0,0,0,.45), 0 2px 6px rgba(0,0,0,.4)',
                }}
              />
            );
          })}
        </Glass>
        <span className="text-[11px] tracking-wide text-[var(--muted)]">{paint.name}</span>
      </div>

      {/* Spec strip */}
      <div className="absolute inset-x-4 bottom-4 z-10 sm:inset-x-8 sm:bottom-8">
        {/* View switcher */}
        <div className="mb-3 flex justify-center">
          <Glass className="flex gap-1 rounded-full p-1">
            {VIEWS.map((v) => {
              const active = v.id === view;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setView(v.id)}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-1.5 text-xs transition-all duration-300 sm:px-5 sm:text-sm ${
                    active ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </Glass>
        </div>

        <div className="flex items-end justify-between gap-4">
          <Glass className="grid flex-1 grid-cols-2 divide-white/10 rounded-3xl sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none sm:divide-x">
            {specs.map((s) => (
              <div key={s.label} className="px-5 py-4">
                <div className="eyebrow">{s.label}</div>
                <div className="mt-1.5 truncate text-xl font-light text-white sm:text-2xl">
                  {s.value}
                  {s.unit && <span className="ml-1 text-sm text-[var(--muted)]">{s.unit}</span>}
                </div>
              </div>
            ))}
          </Glass>

        </div>
        <p className="mt-3 hidden text-center text-[11px] text-[var(--faint)] sm:block">
          ภาพวาดประกอบจากสัดส่วนจริงของตัวถัง {chassis.chassis_code} ไม่ใช่ภาพถ่ายรถจริง
        </p>
      </div>
    </div>
  );
}
