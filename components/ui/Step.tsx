import type { ReactNode } from 'react';
import Glass from '@/components/ui/Glass';

interface Props {
  index: string;
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
}

/** One configurator step: numbered heading on a glass panel. */
export default function Step({ index, title, subtitle, aside, children, id }: Props) {
  return (
    <Glass as="section" id={id} className="scroll-mt-24 rounded-[28px] p-6 sm:p-7">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="eyebrow">ขั้นตอน {index}</div>
          <h2 className="mt-2 text-2xl font-light tracking-tight text-white">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>}
        </div>
        {aside}
      </header>
      {children}
    </Glass>
  );
}
