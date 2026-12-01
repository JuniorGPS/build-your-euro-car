'use client';

import { ShieldCheck } from 'lucide-react';
import type { Variant, InsurancePlan } from '@/types/euro-car';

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
    <section className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/30">
            04
          </span>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-semibold text-white">
              เลือกแผนประกันภัยปีแรก (ทุนประกัน ~฿{formatNum(sumInsured)})
            </h2>
          </div>
        </div>
        {activeVariant.engine.fuel === 'phev' && (
          <span className="text-xs text-amber-400">
            *รถ PHEV มีเรตเบี้ยเพิ่มตามความคุ้มครองระบบไฟ
          </span>
        )}
      </div>

      {plans.length === 0 && (
        <p className="text-sm text-slate-400 bg-slate-950/50 border border-slate-800 rounded-xl p-4">
          ยังไม่มีข้อมูลแผนประกันภัย
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {plans.map((plan) => {
          const isEligible = carAge <= plan.max_car_age;
          const isSelected = plan.id === selectedInsuranceId;
          const premium = calculatePremium(plan);

          return (
            <button
              key={plan.id}
              type="button"
              disabled={!isEligible}
              onClick={() => onSelectInsurance(plan.id)}
              className={`text-left p-4 rounded-xl border transition-all ${
                !isEligible
                  ? 'bg-slate-950/30 border-slate-800/50 opacity-40 cursor-not-allowed'
                  : isSelected
                  ? 'bg-emerald-500/10 border-emerald-400 ring-1 ring-emerald-400/30 cursor-pointer'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 cursor-pointer'
              }`}
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-xs text-slate-400">{plan.provider_name}</span>
                  <div className="font-semibold text-white mt-0.5">{plan.plan_name}</div>
                </div>
                <span className="text-sm font-bold text-emerald-400 font-mono shrink-0">
                  ฿{formatNum(premium)}/ปี
                </span>
              </div>

              <div className="text-[11px] text-slate-400 mt-2.5 pt-2 border-t border-slate-800/70">
                {isEligible
                  ? `รับอายุรถสูงสุด ${plan.max_car_age} ปี • ${
                      plan.repair_type === 'DEALER' ? 'ซ่อมศูนย์บริการ' : 'ซ่อมอู่เฉพาะทาง'
                    }`
                  : `ไม่รับรถอายุเกิน ${plan.max_car_age} ปี (รถคันนี้อายุ ${carAge} ปี)`}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}