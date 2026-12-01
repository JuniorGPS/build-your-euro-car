'use client';

import { Calculator } from 'lucide-react';
import type { Variant, InsurancePlan } from '@/types/euro-car';
import { brandOf } from '@/types/euro-car';

interface Props {
  activeVariant: Variant;
  targetYear: number;
  targetMileage: number;
  customCarPrice: number;
  maintenanceMin: number;
  maintenanceMax: number;
  maintenanceCount: number;
  activeInsurance?: InsurancePlan;
  insuranceCost: number;
}

const formatNum = (n: number) => new Intl.NumberFormat('th-TH').format(Math.round(n));

export default function BudgetSummary({
  activeVariant,
  targetYear,
  targetMileage,
  customCarPrice,
  maintenanceMin,
  maintenanceMax,
  maintenanceCount,
  activeInsurance,
  insuranceCost,
}: Props) {
  const maintenanceMid = Math.round((maintenanceMin + maintenanceMax) / 2);
  const totalMin = customCarPrice + maintenanceMin + insuranceCost;
  const totalMax = customCarPrice + maintenanceMax + insuranceCost;
  const totalMid = Math.max(1, customCarPrice + maintenanceMid + insuranceCost);

  const carPct = Math.round((customCarPrice / totalMid) * 100);
  const maintPct = Math.round((maintenanceMid / totalMid) * 100);
  const hasTotal = customCarPrice + maintenanceMid + insuranceCost > 0;
  const insPct = hasTotal ? Math.max(0, 100 - carPct - maintPct) : 0;

  return (
    <aside className="sticky top-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
      <div className="flex items-center gap-2.5 text-lg font-bold text-white pb-4 border-b border-slate-800">
        <Calculator className="w-5 h-5 text-sky-400" />
        <h2>สรุปงบออกรถสุทธิ (TCO)</h2>
      </div>

      {/* Selected Vehicle Summary */}
      <div className="mt-4 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
        <div className="text-[11px] uppercase tracking-wider text-slate-500">รุ่นรถที่เลือก</div>
        <div className="text-base font-bold text-white mt-0.5">
          {brandOf(activeVariant)} {activeVariant.badge} ({activeVariant.chassis.chassis_code})
        </div>
        <div className="text-xs text-slate-400 mt-1">
          ปี {targetYear} • ไมล์ {formatNum(targetMileage)} กม. • เครื่อง{' '}
          {activeVariant.engine.engine_code}
          {activeVariant.factory_hp ? ` • ${activeVariant.factory_hp} hp` : ''}
        </div>
      </div>

      {/* Itemized Breakdown */}
      <div className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-slate-400">1. ตัวรถมือสอง</span>
          <span className="font-semibold text-white font-mono">฿{formatNum(customCarPrice)}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-400">2. งบเก็บงาน ({maintenanceCount} รายการ)</span>
          <span className="font-semibold text-amber-300 font-mono">
            ฿{formatNum(maintenanceMin)} – {formatNum(maintenanceMax)}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-400">
            3. ประกันชั้น {activeInsurance?.tier || '-'}
          </span>
          <span className="font-semibold text-emerald-400 font-mono">
            ฿{formatNum(insuranceCost)}
          </span>
        </div>
      </div>

      {/* Cost Ratio Stacked Bar */}
      <div className="mt-5 pt-4 border-t border-slate-800">
        <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
          <div style={{ width: `${carPct}%` }} className="bg-sky-400 transition-all" />
          <div style={{ width: `${maintPct}%` }} className="bg-amber-400 transition-all" />
          <div style={{ width: `${insPct}%` }} className="bg-emerald-400 transition-all" />
        </div>

        <div className="flex justify-between text-[11px] text-slate-400 mt-2">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400" /> ตัวรถ {carPct}%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> เก็บงาน {maintPct}%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> ประกัน {insPct}%
          </span>
        </div>
      </div>

      {/* Total Out-of-Pocket Box */}
      <div className="mt-5 bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-700/80 rounded-xl p-4">
        <div className="text-xs text-slate-400">งบเตรียมพร้อมจบจริงโดยประมาณ</div>
        <div className="text-2xl font-bold text-white font-mono mt-1">
          ฿{formatNum(totalMin)} – {formatNum(totalMax)}
        </div>
        <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
          *คำนวณจากราคากลางตลาดและค่าอะไหล่อู่นอกในไทย เพื่อการวางแผนงบประมาณเบื้องต้น
        </p>
      </div>
    </aside>
  );
}