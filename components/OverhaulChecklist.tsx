'use client';

import { AlertTriangle, Check, Wrench } from 'lucide-react';
import type { CommonIssue } from '@/types/euro-car';
import Step from '@/components/ui/Step';

interface Props {
  issues: CommonIssue[];
  checkedIssueIds: number[];
  onToggleIssue: (id: number) => void;
  targetMileage: number;
}

const formatNum = (n: number) => new Intl.NumberFormat('th-TH').format(Math.round(n));

export function EmptyNote({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-dashed border-white/12 bg-black/15 p-5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/60">
        {icon}
      </span>
      <div>
        <p className="text-sm text-white/85">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--faint)]">{body}</p>
      </div>
    </div>
  );
}

export default function OverhaulChecklist({
  issues,
  checkedIssueIds,
  onToggleIssue,
  targetMileage,
}: Props) {
  return (
    <Step
      id="overhaul"
      index="03"
      title="งบเก็บงานตามอาการประจำรุ่น"
      subtitle="ติ๊กออกได้ถ้าเจ้าของเดิมมีบิลเซอร์วิสแล้ว"
    >
      {issues.length === 0 ? (
        <EmptyNote
          icon={<Wrench className="h-4 w-4" />}
          title="ยังไม่มีข้อมูลอาการประจำรุ่นนี้"
          body="เมื่อเพิ่มตารางรายการซ่อมบำรุงในฐานข้อมูลแล้ว รายการจะแสดงที่นี่พร้อมช่วงราคาอะไหล่และค่าแรง"
        />
      ) : (
        <ul className="space-y-2">
          {issues.map((issue) => {
            const checked = checkedIssueIds.includes(issue.id);
            const due = targetMileage >= issue.trigger_mileage * 0.9;
            return (
              <li key={issue.id}>
                <button
                  type="button"
                  onClick={() => onToggleIssue(issue.id)}
                  aria-pressed={checked}
                  className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${
                    checked
                      ? 'border-amber-300/30 bg-amber-300/[0.06]'
                      : 'border-white/[0.07] bg-black/15 opacity-70 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${
                      checked ? 'border-amber-300 bg-amber-300 text-black' : 'border-white/25'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm text-white">
                      {issue.issue_title}
                      {issue.is_critical && (
                        <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-[10px] text-rose-300">
                          จุดสำคัญ
                        </span>
                      )}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--faint)]">
                      <span className="font-mono">{issue.system_category}</span>
                      <span className={`inline-flex items-center gap-1 ${due ? 'text-amber-300' : ''}`}>
                        {due && <AlertTriangle className="h-3 w-3" />}
                        {due ? 'ถึงรอบ' : 'รอบถัดไป'} {formatNum(issue.trigger_mileage)} กม.
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-sm tabular-nums text-amber-200">
                    ฿{formatNum(issue.est_cost_min)}–{formatNum(issue.est_cost_max)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Step>
  );
}
