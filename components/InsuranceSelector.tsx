'use client';

import { ShieldCheck } from 'lucide-react';
import type { Variant, InsurancePlan } from '@/types/euro-car';
import Step from '@/components/ui/Step';
import { EmptyNote } from '@/components/OverhaulChecklist';

interface Props {
  plans: InsurancePlan[];
  selectedInsuranceId: number;
  onSelectInsurance: (id: number) => void;
  activeVariant: Variant;
  carAge: number;
  sumInsured: number;
  calculatePremium: (plan: InsurancePlan) => number;
}

const formatNum = (n: number) => new Intl.NumberFormat('th-TH').format(Math.round(n));

export default function InsuranceSelector({
  plans,
  selectedInsuranceId,
  onSelectInsurance,
  activeVariant,
  carAge,
  sumInsured,
  calculatePremium,
}: Props) {
  return (
    <Step
      id="insurance"
      index="04"
      title="ประกันภัยปีแรก"
      subtitle={sumInsured > 0 ? `ทุนประกันประมาณ ฿${formatNum(sumInsured)}` : 'ทุนประกันคำนวณจากราคารถ'}
    >
      {activeVariant.engine.fuel === 'phev' && (
        <p className="mb-4 text-xs text-amber-300/90">รถ PHEV มีเบี้ยเพิ่มตามความคุ้มครองระบบไฟฟ้า</p>
      )}

      {plans.length === 0 ? (
        <EmptyNote
          icon={<ShieldCheck className="h-4 w-4" />}
          title="ยังไม่มีข้อมูลแผนประกันภัย"
          body="เมื่อเพิ่มตารางแผนประกันในฐานข้อมูลแล้ว จะเลือกแผนและดูเบี้ยโดยประมาณได้ที่นี่"
        />
      ) : (
        <div className="grid gap-2">
          {plans.map((plan) => {
            const eligible = carAge <= plan.max_car_age;
            const selected = plan.id === selectedInsuranceId;
            return (
              <button
                key={plan.id}
                type="button"
                disabled={!eligible}
                onClick={() => onSelectInsurance(plan.id)}
                className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-300 ${
                  !eligible
                    ? 'cursor-not-allowed border-white/5 opacity-35'
                    : selected
                      ? 'border-emerald-300/40 bg-emerald-300/[0.07]'
                      : 'border-white/[0.07] bg-black/15 hover:border-white/20'
                }`}
              >
                <span>
                  <span className="block text-xs text-[var(--faint)]">{plan.provider_name}</span>
                  <span className="mt-0.5 block text-sm text-white">{plan.plan_name}</span>
                  <span className="mt-1.5 block text-[11px] text-[var(--muted)]">
                    {eligible
                      ? `รับอายุรถถึง ${plan.max_car_age} ปี · ${plan.repair_type === 'DEALER' ? 'ซ่อมศูนย์' : 'ซ่อมอู่'}`
                      : `ไม่รับรถอายุเกิน ${plan.max_car_age} ปี`}
                  </span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-emerald-300">
                  ฿{formatNum(calculatePremium(plan))}/ปี
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Step>
  );
}
