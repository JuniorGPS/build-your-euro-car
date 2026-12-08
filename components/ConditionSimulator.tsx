'use client';

import { RotateCcw } from 'lucide-react';
import type { Variant } from '@/types/euro-car';
import Step from '@/components/ui/Step';

interface Props {
  activeVariant: Variant;
  targetMileage: number;
  onMileageChange: (mileage: number) => void;
  targetYear: number;
  onYearChange: (year: number) => void;
  customCarPrice: number;
  onPriceChange: (price: number) => void;
  currentYear: number;
  defaultMileage: number;
}

const MIN_KM = 20000;
const MAX_KM = 200000;
const formatNum = (n: number) => new Intl.NumberFormat('th-TH').format(Math.round(n));

export default function ConditionSimulator({
  activeVariant,
  targetMileage,
  onMileageChange,
  targetYear,
  onYearChange,
  customCarPrice,
  onPriceChange,
  currentYear,
  defaultMileage,
}: Props) {
  const lastYear = Math.min(activeVariant.year_end ?? currentYear, currentYear);
  const referencePrice = activeVariant.used_car_price_thb;
  const yearOptions = Array.from(
    { length: Math.max(1, lastYear - activeVariant.year_start + 1) },
    (_, i) => activeVariant.year_start + i
  );

  const presets = [
    { label: 'ไมล์น้อย', value: 60000 },
    { label: 'ค่าเฉลี่ย', value: defaultMileage },
    { label: 'ไมล์เยอะ', value: 140000 },
  ];

  const fill = ((targetMileage - MIN_KM) / (MAX_KM - MIN_KM)) * 100;

  return (
    <Step id="condition" index="02" title="สภาพรถคันที่เล็งไว้" subtitle="เลขไมล์ ปีจดทะเบียน และราคาที่ต่อรองได้">
      {/* Mileage */}
      <div>
        <div className="flex items-end justify-between">
          <span className="eyebrow">เลขไมล์</span>
          <span className="text-3xl font-light tabular-nums text-white">
            {formatNum(targetMileage)}
            <span className="ml-1.5 text-sm text-[var(--muted)]">กม.</span>
          </span>
        </div>
        <input
          type="range"
          min={MIN_KM}
          max={MAX_KM}
          step={5000}
          value={targetMileage}
          onChange={(e) => onMileageChange(Number(e.target.value))}
          className="slider mt-3"
          style={{ '--fill': `${fill}%` } as React.CSSProperties}
          aria-label="เลขไมล์"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[var(--faint)]">
          <span>20,000</span>
          <span>200,000</span>
        </div>
        <div className="mt-3 flex gap-2">
          {presets.map((p) => {
            const active = targetMileage === p.value;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onMileageChange(p.value)}
                className={`flex-1 whitespace-nowrap rounded-full border px-2 py-1.5 text-[11px] transition-all sm:px-3 sm:text-xs duration-300 ${
                  active
                    ? 'border-white/60 bg-white/10 text-white'
                    : 'border-white/10 text-white/55 hover:border-white/25 hover:text-white'
                }`}
              >
                {p.label} · {formatNum(p.value / 1000)}k
              </button>
            );
          })}
        </div>
      </div>

      {/* Year */}
      <div className="mt-8">
        <div className="flex items-end justify-between">
          <span className="eyebrow">ปีจดทะเบียน</span>
          <span className="text-xs text-[var(--muted)]">
            อายุรถ {Math.max(1, currentYear - targetYear)} ปี
          </span>
        </div>
        <div className="no-scrollbar -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {yearOptions.map((yr) => {
            const active = yr === targetYear;
            return (
              <button
                key={yr}
                type="button"
                onClick={() => onYearChange(yr)}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-sm tabular-nums transition-all duration-300 ${
                  active
                    ? 'border-transparent bg-white text-black'
                    : 'border-white/10 text-white/60 hover:border-white/25 hover:text-white'
                }`}
              >
                {yr}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div className="mt-8">
        <label htmlFor="price" className="eyebrow">
          ราคาที่ตั้งขาย / ต่อรองได้
        </label>
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 transition-colors focus-within:border-[var(--accent)]">
          <span className="text-xl font-light text-[var(--muted)]">฿</span>
          <input
            id="price"
            type="number"
            inputMode="numeric"
            step={10000}
            min={0}
            value={customCarPrice || ''}
            placeholder="0"
            onChange={(e) => onPriceChange(Math.max(0, Number(e.target.value)))}
            className="min-w-0 flex-1 bg-transparent text-2xl font-light tabular-nums text-white outline-none placeholder:text-white/20 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          {referencePrice !== null && customCarPrice !== referencePrice && (
            <button
              type="button"
              onClick={() => onPriceChange(referencePrice)}
              title="รีเซ็ตเป็นราคากลางรถมือสอง"
              className="rounded-full p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-[var(--faint)]">
          {referencePrice !== null
            ? `ราคากลางรถมือสองในตลาด ฿${formatNum(referencePrice)}`
            : 'ยังไม่มีข้อมูลราคาตลาด กรอกราคาที่ผู้ขายตั้งไว้ได้เลย'}
        </p>
      </div>
    </Step>
  );
}
