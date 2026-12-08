'use client';

import { useEffect, useState, useMemo } from 'react';
import type { Variant, InsurancePlan, CommonIssue, CatalogResponse } from '@/types/euro-car';
import { brandOf, seriesOf } from '@/types/euro-car';
import { brandAccent, PAINTS, type Paint } from '@/lib/car-theme';
import TopNav from '@/components/TopNav';
import CarStage from '@/components/CarStage';
import CarSelector from '@/components/CarSelector';
import ConditionSimulator from '@/components/ConditionSimulator';
import OverhaulChecklist from '@/components/OverhaulChecklist';
import InsuranceSelector from '@/components/InsuranceSelector';
import BudgetSummary from '@/components/BudgetSummary';

const CURRENT_YEAR = new Date().getFullYear();
const DEFAULT_MILEAGE = 95000;

// The new schema has no common-issues or insurance tables yet, so these sections
// render their empty states until those tables are added.
const NO_ISSUES: CommonIssue[] = [];
const NO_INSURANCE_PLANS: InsurancePlan[] = [];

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

  // Selection & Simulator States
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedSeries, setSelectedSeries] = useState<string>('');
  const [activeVariant, setActiveVariant] = useState<Variant | null>(null);
  const [paint, setPaint] = useState<Paint>(PAINTS[2]);
  const [targetMileage, setTargetMileage] = useState<number>(DEFAULT_MILEAGE);
  const [targetYear, setTargetYear] = useState<number>(CURRENT_YEAR);
  const [customCarPrice, setCustomCarPrice] = useState<number>(0);
  const [checkedIssueIds, setCheckedIssueIds] = useState<number[]>([]);
  const [selectedInsuranceId, setSelectedInsuranceId] = useState<number>(0);

  const insurancePlans = NO_INSURANCE_PLANS;
  const issues = NO_ISSUES;

  const autoCheckIssues = (mileage: number) =>
    setCheckedIssueIds(
      issues.filter((issue) => mileage >= issue.trigger_mileage * 0.9).map((issue) => issue.id)
    );

  const applyVariantDefaults = (variant: Variant) => {
    setActiveVariant(variant);
    setSelectedBrand(brandOf(variant));
    setSelectedSeries(seriesOf(variant));
    setTargetMileage(DEFAULT_MILEAGE);
    setTargetYear(variant.year_end ?? CURRENT_YEAR);
    setCustomCarPrice(variant.used_car_price_thb ?? 0);
    autoCheckIssues(DEFAULT_MILEAGE);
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
        if (insurancePlans.length > 0) setSelectedInsuranceId(insurancePlans[0].id);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectBrand = (brand: string) => {
    const first = variants.find((v) => brandOf(v) === brand);
    if (first) applyVariantDefaults(first);
  };

  const handleSelectSeries = (series: string) => {
    const first = variants.find((v) => brandOf(v) === selectedBrand && seriesOf(v) === series);
    if (first) applyVariantDefaults(first);
  };

  const handleMileageChange = (newMileage: number) => {
    setTargetMileage(newMileage);
    autoCheckIssues(newMileage);
  };

  const handleToggleIssue = (issueId: number) => {
    setCheckedIssueIds((prev) =>
      prev.includes(issueId) ? prev.filter((id) => id !== issueId) : [...prev, issueId]
    );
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

  // Financial Calculations
  const carAge = Math.max(1, CURRENT_YEAR - targetYear);
  const sumInsured = Math.round((customCarPrice * 0.8) / 10000) * 10000;

  const calculatePremium = (plan: InsurancePlan) => {
    if (plan.fixed_price) return Number(plan.fixed_price);
    const baseRate = Number(plan.base_rate || 0.025);
    const phevAdd = activeVariant?.engine.fuel === 'phev' ? Number(plan.phev_surcharge_rate || 0) : 0;
    return Math.round(sumInsured * (baseRate + phevAdd));
  };

  const maintenanceTotals = useMemo(() => {
    const selected = issues.filter((i) => checkedIssueIds.includes(i.id));
    return {
      min: selected.reduce((sum, i) => sum + i.est_cost_min, 0),
      max: selected.reduce((sum, i) => sum + i.est_cost_max, 0),
      count: selected.length,
    };
  }, [issues, checkedIssueIds]);

  const activeInsurance =
    insurancePlans.find((p) => p.id === selectedInsuranceId) || insurancePlans[0];
  const insuranceCost = activeInsurance ? calculatePremium(activeInsurance) : 0;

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

            <ConditionSimulator
              activeVariant={activeVariant}
              targetMileage={targetMileage}
              onMileageChange={handleMileageChange}
              targetYear={targetYear}
              onYearChange={setTargetYear}
              customCarPrice={customCarPrice}
              onPriceChange={setCustomCarPrice}
              currentYear={CURRENT_YEAR}
              defaultMileage={DEFAULT_MILEAGE}
            />

            <OverhaulChecklist
              issues={issues}
              checkedIssueIds={checkedIssueIds}
              onToggleIssue={handleToggleIssue}
              targetMileage={targetMileage}
            />

            <InsuranceSelector
              plans={insurancePlans}
              selectedInsuranceId={selectedInsuranceId}
              onSelectInsurance={setSelectedInsuranceId}
              activeVariant={activeVariant}
              carAge={carAge}
              sumInsured={sumInsured}
              calculatePremium={calculatePremium}
            />
          </div>

          {/* Budget dock */}
          <div className="sticky bottom-3 z-20 mt-4 sm:bottom-5">
            <BudgetSummary
              activeVariant={activeVariant}
              targetYear={targetYear}
              targetMileage={targetMileage}
              customCarPrice={customCarPrice}
              maintenanceMin={maintenanceTotals.min}
              maintenanceMax={maintenanceTotals.max}
              maintenanceCount={maintenanceTotals.count}
              activeInsurance={activeInsurance}
              insuranceCost={insuranceCost}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
