'use client';

import { Wrench, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { CommonIssue } from '@/types/euro-car';

interface Props {
  issues: CommonIssue[];
  checkedIssueIds: number[];
  onToggleIssue: (id: number) => void;
  targetMileage: number;
}

const formatNum = (n: number) => new Intl.NumberFormat('th-TH').format(Math.round(n));

export default function OverhaulChecklist({
  issues,
  checkedIssueIds,
  onToggleIssue,
  targetMileage,
}: Props) {
  return (
    <section className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 font-mono text-xs font-bold border border-amber-500/30">
            03
          </span>
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-semibold text-white">
              ประเมินงบเก็บงานตามอาการยอดฮิต (อู่นอกเฉพาะทาง)
            </h2>
          </div>
        </div>
        <span className="text-xs text-slate-400">
          ติ๊กออกได้หากเจ้าของเดิมมีบิลเซอร์วิสแล้ว
        </span>
      </div>

      {issues.length === 0 ? (
        <p className="text-sm text-slate-400 bg-slate-950/50 border border-slate-800 rounded-xl p-4">
          ยังไม่มีข้อมูลรายการซ่อมบำรุงสำหรับรุ่นย่อยนี้
        </p>
      ) : (
        <div className="space-y-3">
          {issues.map((issue) => {
            const isChecked = checkedIssueIds.includes(issue.id);
            const isDue = targetMileage >= issue.trigger_mileage * 0.9;

            return (
              <div
                key={issue.id}
                onClick={() => onToggleIssue(issue.id)}
                className={`cursor-pointer p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                  isChecked
                    ? 'bg-amber-500/5 border-amber-500/40'
                    : 'bg-slate-950/50 border-slate-800 opacity-65 hover:opacity-100'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {}}
                    className="mt-1 w-4 h-4 accent-amber-400 rounded cursor-pointer"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-100">{issue.issue_title}</span>
                      {issue.is_critical && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/30 font-semibold">
                          จุดสำคัญ
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs">
                      <span className="text-slate-500 font-mono">{issue.system_category}</span>
                      {isDue ? (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <AlertTriangle className="w-3.5 h-3.5" /> ถึงรอบไมล์ (
                          {formatNum(issue.trigger_mileage)} กม.)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <CheckCircle2 className="w-3.5 h-3.5" /> รอบถัดไป{' '}
                          {formatNum(issue.trigger_mileage)} กม.
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-amber-300 font-mono">
                    ฿{formatNum(issue.est_cost_min)} – {formatNum(issue.est_cost_max)}
                  </div>
                  <div className="text-[11px] text-slate-500">ค่าอะไหล่ + ค่าแรง</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}