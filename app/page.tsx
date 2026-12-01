'use client';

import { useEffect, useState, useMemo } from 'react';
import { Database, Sparkles } from 'lucide-react';
import type { Variant, InsurancePlan, CommonIssue, CatalogResponse } from '@/types/euro-car';
import { brandOf, seriesOf } from '@/types/euro-car';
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

export default function HomePage() {
  const [variants, setVariants] = useState<Variant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selection & Simulator States
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedSeries, setSelectedSeries] = useState<string>('');
  const [activeVariant, setActiveVariant] = useState<Variant | null>(null);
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
    setCustomCarPrice(variant.new_car_price_thb ?? 0);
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
  const stats = useMemo(
    () => ({
      variants: variants.length,
      chassis: new Set(variants.map((v) => v.chassis.id)).size,
      engines: new Set(variants.map((v) => v.engine.id)).size,
    }),
    [variants]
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

  // Loading & Error States
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        <div className="animate-pulse flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
          <p className="text-sm font-mono">Loading Euro Car Market Data from /api/catalog...</p>
        </div>
      </div>
    );
  }

  if (error || !activeVariant) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-6 max-w-md text-rose-200">
          <h2 className="font-bold text-lg mb-1">Database Connection Error</h2>
          <p className="text-sm">{error || 'No vehicle data found in the variants table.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-950/25 via-slate-950 to-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Header + Data Pill */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/90 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2 text-sky-400 text-xs font-mono uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Thailand Used Euro Car TCO & Overhaul Planner</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Build Your Euro Car</h1>
            <p className="text-slate-400 text-sm mt-1">
              ประเมินราคากลางรถยุโรปมือสอง + งบเก็บงานอู่นอกตามอาการประจำรุ่น + เบี้ยประกันปีแรก
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3 text-xs">
            <Database className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-200">Supabase Live Data</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono text-[11px]">
                  {stats.variants} variants
                </span>
              </div>
              <p className="text-slate-400 mt-0.5">
                {brands.length} brands • {stats.chassis} chassis • {stats.engines} engines
              </p>
            </div>
          </div>
        </header>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <CarSelector
              brands={brands}
              selectedBrand={selectedBrand}
              onSelectBrand={handleSelectBrand}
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

          <div className="lg:col-span-4">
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
      </div>
    </div>
  );
}
