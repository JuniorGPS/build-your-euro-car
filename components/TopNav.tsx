'use client';

import Glass from '@/components/ui/Glass';

interface Props {
  brands: string[];
  selectedBrand: string;
  onSelectBrand: (brand: string) => void;
  variantCount: number;
}

export default function TopNav({ brands, selectedBrand, onSelectBrand, variantCount }: Props) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5">
      <Glass
        variant="strong"
        className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 rounded-full pl-5 pr-2 sm:pl-6"
      >
        <a href="#" className="shrink-0 text-[13px] font-medium uppercase tracking-[0.28em] text-white">
          Build<span className="hidden text-[var(--muted)] sm:inline"> Your</span> Euro
        </a>

        <nav className="no-scrollbar -mx-2 flex min-w-0 items-center gap-1 overflow-x-auto px-2">
          {brands.map((brand) => {
            const active = brand === selectedBrand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => onSelectBrand(brand)}
                aria-current={active ? 'page' : undefined}
                className={`relative shrink-0 rounded-full px-4 py-2 text-sm transition-colors duration-300 ${
                  active ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                }`}
              >
                {brand}
              </button>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] text-white/70 md:flex">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
          Live · {variantCount} รุ่นย่อย
        </div>
      </Glass>
    </header>
  );
}
