'use client';

import { useState } from 'react';
import { ChevronUp } from 'lucide-react';
import type { Variant, InsurancePlan } from '@/types/euro-car';
import { brandOf } from '@/types/euro-car';
import Glass from '@/components/ui/Glass';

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
  const [open, setOpen] = useState(false);

  const maintenanceMid = Math.round((maintenanceMin + maintenanceMax) / 2);
  const totalMin = customCarPrice + maintenanceMin + insuranceCost;
  const totalMax = customCarPrice + maintenanceMax + insuranceCost;
  const rawMid = customCarPrice + maintenanceMid + insuranceCost;
  const totalMid = Math.max(1, rawMid);
  const hasTotal = rawMid > 0;

  const carPct = hasTotal ? Math.round((customCarPrice / totalMid) * 100) : 0;
  const maintPct = hasTotal ? Math.round((maintenanceMid / totalMid) * 100) : 0;
  const insPct = hasTotal ? Math.max(0, 100 - carPct - maintPct) : 0;

  const rows = [
    { label: 'ตัวรถมือสอง', value: `฿${formatNum(customCarPrice)}`, dot: 'bg-white' },
    {
      label: `งบเก็บงาน · ${maintenanceCount} รายการ`,
      value: `฿${formatNum(maintenanceMin)}–${formatNum(maintenanceMax)}`,
      dot: 'bg-amber-300',
    },
    {
      label: `ประกันภัย${activeInsurance ? ` · ชั้น ${activeInsurance.tier}` : ''}`,
      value: `฿${formatNum(insuranceCost)}`,
      dot: 'bg-emerald-300',
    },
  ];

  return (
    <Glass variant="strong" className="overflow-hidden rounded-[28px]">
      {/* Expandable breakdown */}
      <div
        className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-3 border-b border-white/[0.08] px-6 pb-5 pt-6">
            <div className="eyebrow">รายละเอียดงบประมาณ</div>
            {rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2.5 text-[var(--muted)]">
                  <span className={`h-1.5 w-1.5 rounded-full ${r.dot}`} />
                  {r.label}
                </span>
                <span className="tabular-nums text-white">{r.value}</span>
              </div>
            ))}
            <div className="flex h-1 overflow-hidden rounded-full bg-white/10">
              <div style={{ width: `${carPct}%` }} className="bg-white transition-all duration-700" />
              <div style={{ width: `${maintPct}%` }} className="bg-amber-300 transition-all duration-700" />
              <div style={{ width: `${insPct}%` }} className="bg-emerald-300 transition-all duration-700" />
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--faint)]">
              ประมาณการจากราคาที่กรอก ค่าอะไหล่อู่นอก และเบี้ยประกันปีแรก เพื่อวางแผนงบเบื้องต้นเท่านั้น
            </p>
          </div>
        </div>
      </div>

      {/* Always-visible total */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 px-6 py-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs text-[var(--muted)]">
            {brandOf(activeVariant)} {activeVariant.badge} · {targetYear} ·{' '}
            {formatNum(targetMileage / 1000)}k กม.
          </span>
          <span className="mt-0.5 block text-2xl font-light tabular-nums text-white">
            {hasTotal ? (
              totalMin === totalMax ? (
                `฿${formatNum(totalMin)}`
              ) : (
                `฿${formatNum(totalMin)} – ${formatNum(totalMax)}`
              )
            ) : (
              <span className="text-base text-[var(--muted)]">ยังไม่มีข้อมูลราคามือสองของรุ่นนี้</span>
            )}
          </span>
        </span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/5 text-white/80">
          <ChevronUp
            className={`h-4 w-4 transition-transform duration-500 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>
    </Glass>
  );
}
