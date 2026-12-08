'use client';

import { useEffect, useState, useMemo } from 'react';
import type { Variant, CatalogResponse } from '@/types/euro-car';
import { brandOf, seriesOf } from '@/types/euro-car';
import { brandAccent, PAINTS, type Paint } from '@/lib/car-theme';
import TopNav from '@/components/TopNav';
import CarStage from '@/components/CarStage';
import CarSelector from '@/components/CarSelector';
import MarketPrice from '@/components/MarketPrice';

// Only data that exists in the database is shown. Mileage, registration year,
// common issues, insurance and the budget total come back once their tables exist
// (components/ConditionSimulator, OverhaulChecklist, InsuranceSelector, BudgetSummary).

function Ambient() {
  return (
    <div className="ambient" aria-hidden>
      <span />
      <span />
      <span />
    </div>
  );
}

export default function HomePage() {
  const [variants, setVariants] = useState<Variant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selection state
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedSeries, setSelectedSeries] = useState<string>('');
  const [activeVariant, setActiveVariant] = useState<Variant | null>(null);
  const [paint, setPaint] = useState<Paint>(PAINTS[2]);

  const applyVariantDefaults = (variant: Variant) => {
    setActiveVariant(variant);
    setSelectedBrand(brandOf(variant));
    setSelectedSeries(seriesOf(variant));
  };

  // Fetch data from our Backend API route (/api/catalog)
  useEffect(() => {
    async function fetchCatalog() {
      try {
        const res = await fetch('/api/catalog');
        const data: CatalogResponse & { error?: string } = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load catalog from /api/catalog');

        setVariants(data.variants);
        if (data.variants.length > 0) applyVariantDefaults(data.variants[0]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchCatalog();
  }, []);

  const handleSelectBrand = (brand: string) => {
    const first = variants.find((v) => brandOf(v) === brand);
    if (first) applyVariantDefaults(first);
  };

  const handleSelectSeries = (series: string) => {
    const first = variants.find((v) => brandOf(v) === selectedBrand && seriesOf(v) === series);
    if (first) applyVariantDefaults(first);
  };

  const brands = useMemo(() => Array.from(new Set(variants.map(brandOf))), [variants]);
  const seriesList = useMemo(
    () =>
      Array.from(new Set(variants.filter((v) => brandOf(v) === selectedBrand).map(seriesOf))),
    [variants, selectedBrand]
  );
  const seriesVariants = useMemo(
    () =>
      variants.filter((v) => brandOf(v) === selectedBrand && seriesOf(v) === selectedSeries),
    [variants, selectedBrand, selectedSeries]
  );

  const accentStyle = { '--accent': brandAccent(selectedBrand) } as React.CSSProperties;

  // Loading & Error States
  if (loading) {
    return (
      <div className="relative grid min-h-screen place-items-center" style={accentStyle}>
        <Ambient />
        <div className="relative z-10 flex flex-col items-center gap-5">
          <span className="text-[13px] font-medium uppercase tracking-[0.32em] text-white/80">
            Build Your Euro
          </span>
          <div className="h-px w-48 overflow-hidden bg-white/10">
            <div className="h-full w-1/3 animate-[drift_1.2s_ease-in-out_infinite_alternate] bg-white/70" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !activeVariant) {
    return (
      <div className="relative grid min-h-screen place-items-center p-6" style={accentStyle}>
        <Ambient />
        <div className="glass relative z-10 max-w-md rounded-[28px] p-8">
          <div className="eyebrow text-rose-300/80">เชื่อมต่อฐานข้อมูลไม่สำเร็จ</div>
          <p className="mt-3 text-sm text-white/80">
            {error || 'No vehicle data found in the variants table.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen" style={accentStyle}>
      <Ambient />

      <TopNav
        brands={brands}
        selectedBrand={selectedBrand}
        onSelectBrand={handleSelectBrand}
        variantCount={variants.length}
      />

      <main className="relative z-10 mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)]">
        {/* Stage: sticky on desktop, hero on mobile */}
        <section className="h-[78vh] min-h-[540px] lg:sticky lg:top-0 lg:h-screen">
          <CarStage variant={activeVariant} paint={paint} onPaintChange={setPaint} />
        </section>

        {/* Configurator panel */}
        <div className="relative px-3 pb-6 sm:px-5 lg:pt-24">
          <div className="space-y-4">
            <CarSelector
              seriesList={seriesList}
              selectedSeries={selectedSeries}
              onSelectSeries={handleSelectSeries}
              variants={seriesVariants}
              activeVariant={activeVariant}
              onSelectVariant={applyVariantDefaults}
            />

            <MarketPrice variant={activeVariant} />
          </div>
        </div>
      </main>
    </div>
  );
}
