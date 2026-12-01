'use client';

import { Gauge, RotateCcw } from 'lucide-react';
import type { Variant } from '@/types/euro-car';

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
  const referencePrice = activeVariant.new_car_price_thb;
  const yearOptions = Array.from(
    { length: Math.max(1, lastYear - activeVariant.year_start + 1) },
    (_, i) => activeVariant.year_start + i
  );

  const presets = [
    { label: 'ไมล์น้อย (60k)', value: 60000 },
    { label: 'ค่าเฉลี่ยตลาด', value: defaultMileage },
    { label: 'ไมล์เยอะ (140k)', value: 140000 },
  ];

  return (
    <section className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/15 text-sky-400 font-mono text-xs font-bold border border-sky-500/30">
          02
        </span>
        <div className="flex items-center gap-2">
          <Gauge className="w-5 h-5 text-sky-400" />
          <h2 className="text-lg font-semibold text-white">จำลองสภาพรถคันที่เล็งไว้</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Mileage Control */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-medium text-slate-300">เลขไมล์บนหน้าปัด</label>
              <span className="text-base font-bold text-sky-400 font-mono">
                {formatNum(targetMileage)} กม.
              </span>
            </div>

            <input
              type="range"
              min={20000}
              max={200000}
              step={5000}
              value={targetMileage}
              onChange={(e) => onMileageChange(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />

            <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
              <span>20,000 กม.</span>
              <span>200,000 กม.</span>
            </div>
          </div>

          {/* Quick Scenario Presets */}
          <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-slate-800/80">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onMileageChange(preset.value)}
                className={`text-[11px] px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                  targetMileage === preset.value
                    ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Year & Negotiated Price */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label className="text-sm text-slate-300">ปีจดทะเบียน</label>
            <select
              value={targetYear}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-sky-400"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  ปี {yr} (อายุ {Math.max(1, currentYear - yr)} ปี)
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm text-slate-300">ราคาที่ตั้งขาย / ต่อรองได้</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step={10000}
                  value={customCarPrice}
                  onChange={(e) => onPriceChange(Math.max(0, Number(e.target.value)))}
                  className="w-32 text-right bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-semibold text-white font-mono focus:outline-none focus:border-sky-400"
                />
                {referencePrice !== null && customCarPrice !== referencePrice && (
                  <button
                    type="button"
                    onClick={() => onPriceChange(referencePrice)}
                    title="รีเซ็ตเป็นราคารถใหม่"
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-500 text-right mt-1.5">
              {referencePrice !== null
                ? `ราคารถใหม่ในไทย: ฿${formatNum(referencePrice)}`
                : 'ยังไม่มีข้อมูลราคาตลาด — กรอกราคาที่ตั้งขายเอง'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}