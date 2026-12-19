"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  Info,
  Sparkles,
  TrendingDown,
  XCircle,
} from "lucide-react";
import { useWorkload } from "@/components/WorkloadProvider";
import { PageHeader } from "@/components/PageHeader";
import { CostComparisonChart } from "@/components/charts/CostComparisonChart";
import { BreakEvenChart } from "@/components/charts/BreakEvenChart";
import { ABES_RATE_CARD, SYSTEM_CONFIG } from "@/config/cloudwise";
import { formatINR, formatPct } from "@/lib/format";
import { exportScenarioToPdf } from "@/lib/pdfExport";

export default function CostsPage() {
  const { input, result } = useWorkload();
  const { costModels, lowestFeasibleModel, mixedPlan, breakEven } = result;

  return (
    <div>
      <PageHeader
        badge="Cost Comparison"
        title="Monthly Cost Comparison (INR ₹)"
        description={`Comparing all 5 infrastructure options for "${input.name}" across a ${SYSTEM_CONFIG.billingDaysPerMonth}-day (${SYSTEM_CONFIG.billingHoursPerMonth}-hour) billing month using the ABES Cloud Rate Card.`}
        actions={
          <>
            <button
              onClick={() => exportScenarioToPdf(result)}
              className="cw-btn-secondary"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>
            <Link href="/analyzer" className="cw-btn-primary">
              Edit Workload
            </Link>
          </>
        }
      />

      {/* Lowest-Cost Feasible Highlight Banner */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Lowest-Cost Feasible Option
            </div>
            <div className="text-xl font-bold text-white">
              {lowestFeasibleModel.label} —{" "}
              {formatINR(lowestFeasibleModel.totalMonthlyCost)} / month
            </div>
            <div className="text-xs text-slate-300">
              {lowestFeasibleModel.feasibilityNote}
            </div>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-xs text-slate-400">Recommended Architecture</div>
          <div className="text-sm font-bold text-cyan-300">
            {result.recommendation.headline}
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="cw-card mb-6 overflow-hidden">
        <div className="border-b border-navy-700/80 px-6 py-4">
          <h2 className="text-base font-bold text-white">
            Side-by-Side Monthly Breakdown
          </h2>
          <p className="text-xs text-slate-400">
            Storage ({input.storageGb} GB × ₹
            {ABES_RATE_CARD.additionalCharges.storagePerGbMonth}) and egress (
            {input.dataTransferGb} GB × ₹
            {ABES_RATE_CARD.additionalCharges.dataTransferOutPerGb}) are included
            consistently across all comparable cloud options.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-navy-700 bg-navy-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Option</th>
                <th className="px-4 py-3.5 font-semibold text-right">Compute</th>
                <th className="px-4 py-3.5 font-semibold text-right">Storage</th>
                <th className="px-4 py-3.5 font-semibold text-right">
                  Data Transfer
                </th>
                <th className="px-4 py-3.5 font-semibold text-right">
                  Total / Month
                </th>
                <th className="px-6 py-3.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700/60">
              {costModels.map((model) => (
                <tr
                  key={model.key}
                  className={
                    model.isLowestFeasible
                      ? "bg-emerald-500/5"
                      : !model.feasible
                        ? "bg-navy-950/40 opacity-75"
                        : "hover:bg-navy-800/30"
                  }
                >
                  <td className="px-6 py-4">
                    <div className="font-semibold text-white">{model.label}</div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {model.details[0]}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right font-mono text-slate-200">
                    {formatINR(model.computeCost)}
                  </td>
                  <td className="px-4 py-4 text-right font-mono text-slate-300">
                    {formatINR(model.storageCost)}
                  </td>
                  <td className="px-4 py-4 text-right font-mono text-slate-300">
                    {formatINR(model.dataTransferCost)}
                  </td>
                  <td className="px-4 py-4 text-right font-mono text-base font-bold text-white">
                    {formatINR(model.totalMonthlyCost)}
                  </td>
                  <td className="px-6 py-4">
                    {model.isLowestFeasible ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Lowest Feasible
                      </span>
                    ) : model.feasible ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300">
                        Feasible
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300">
                        <XCircle className="h-3.5 w-3.5" />
                        Not Feasible
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stacked Cost Chart + On-Premise Assumptions */}
      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="cw-card p-6 xl:col-span-2">
          <h2 className="mb-1 text-base font-bold text-white">
            Cost Breakdown Visualization
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            Stacked monthly cost showing compute, storage, and data transfer out
          </p>
          <CostComparisonChart models={costModels} height={330} />
        </div>

        <div className="cw-card p-6">
          <div className="flex items-center gap-2 text-amber-300">
            <Info className="h-4 w-4" />
            <h2 className="text-base font-bold text-white">
              On-Premise Assumptions
            </h2>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Required physical servers at 70% utilization target:{" "}
            <strong className="text-white">
              {result.workloadMetrics.onPremiseServersRequired} server(s)
            </strong>{" "}
            (each equivalent to VM Large: 400 req/s raw / 280 req/s effective).
          </p>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-300">
            {costModels
              .find((m) => m.key === "on-premise")!
              .assumptions.map((note, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-navy-700/70 bg-navy-950/60 p-3"
                >
                  {note}
                </li>
              ))}
          </ul>
        </div>
      </div>

      {/* BONUS SECTION: Mixed Reserved + On-Demand Plan */}
      <div className="cw-card mb-6 border-cyan-500/35 bg-gradient-to-br from-navy-900 to-navy-950 p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 text-cyan-300">
              <TrendingDown className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                Bonus Optimization Plan
              </span>
              <h2 className="text-lg font-bold text-white">
                Mixed Reserved Base-Load + On-Demand Peak-Load
              </h2>
            </div>
          </div>
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-sm font-bold text-emerald-300">
            {formatINR(mixedPlan.totalMonthlyCost)} / mo
          </div>
        </div>
        <p className="text-sm text-slate-300">{mixedPlan.description}</p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Reserved Base Compute
            </div>
            <div className="mt-1 font-mono text-base font-bold text-white">
              {formatINR(mixedPlan.reservedMonthlyCompute)}
            </div>
            <div className="text-[11px] text-slate-400">
              {mixedPlan.reservedInstances} × {mixedPlan.reservedTierName} (40% off)
            </div>
          </div>
          <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              On-Demand Peak Burst
            </div>
            <div className="mt-1 font-mono text-base font-bold text-white">
              {formatINR(mixedPlan.onDemandMonthlyPeakCompute)}
            </div>
            <div className="text-[11px] text-slate-400">
              Covers spikes above {mixedPlan.baseRpsCovered} req/s
            </div>
          </div>
          <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Savings vs Pure On-Demand
            </div>
            <div className="mt-1 font-mono text-base font-bold text-emerald-400">
              {formatINR(mixedPlan.savingsVsOnDemand)}
            </div>
            <div className="text-[11px] text-emerald-300/80">
              {formatPct(mixedPlan.savingsPctVsOnDemand)} reduction
            </div>
          </div>
          <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Savings vs Pure Reserved
            </div>
            <div className="mt-1 font-mono text-base font-bold text-cyan-400">
              {formatINR(mixedPlan.savingsVsReserved)}
            </div>
            <div className="text-[11px] text-slate-400">
              Avoids idle peak reservations
            </div>
          </div>
        </div>
      </div>

      {/* BONUS SECTION: On-Premise vs Cloud Break-Even Chart */}
      <div className="cw-card p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
              Bonus Financial Analysis
            </span>
            <h2 className="text-base font-bold text-white">
              48-Month Cumulative Break-Even Chart (On-Premise vs Cloud)
            </h2>
            <p className="text-xs text-slate-400">{breakEven.summary}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300">
              CapEx: {formatINR(breakEven.upfrontCapex)}
            </span>
            <span className="rounded-lg border border-navy-700 bg-navy-950 px-2.5 py-1 text-slate-300">
              Upkeep: {formatINR(breakEven.monthlyOnPremRecurring)}/mo
            </span>
          </div>
        </div>
        <BreakEvenChart analysis={breakEven} height={320} />

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "vs On-demand IaaS", months: breakEven.breakEvenMonths.onDemandIaas },
            { label: "vs Reserved IaaS", months: breakEven.breakEvenMonths.reservedIaas },
            { label: "vs PaaS", months: breakEven.breakEvenMonths.paas },
            { label: "vs SaaS", months: breakEven.breakEvenMonths.saas },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-navy-700 bg-navy-950/70 p-3 text-center"
            >
              <div className="text-[11px] text-slate-400">{item.label}</div>
              <div className="mt-1 font-mono text-sm font-bold text-white">
                {item.months !== null ? `${item.months.toFixed(1)} months` : "Never"}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hourly IaaS Tier Sizing Table */}
      <div className="cw-card mt-6 overflow-hidden">
        <div className="border-b border-navy-700/80 px-6 py-4">
          <h2 className="text-base font-bold text-white">
            24-Hour IaaS Optimal VM Sizing Schedule
          </h2>
          <p className="text-xs text-slate-400">
            Formula: instances = max(1, ceil(req/s ÷ (capacity × 0.70)))
          </p>
        </div>
        <div className="max-h-96 overflow-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="sticky top-0 border-b border-navy-700 bg-navy-950 text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Hour</th>
                <th className="px-4 py-2.5 text-right">Traffic (req/s)</th>
                <th className="px-4 py-2.5">Selected VM Tier</th>
                <th className="px-4 py-2.5 text-right">Instances</th>
                <th className="px-4 py-2.5 text-right">Effective Cap.</th>
                <th className="px-4 py-2.5 text-right">Utilization</th>
                <th className="px-4 py-2.5 text-right">Hourly Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {result.hourlyIaas.map((h) => (
                <tr key={h.hour} className="hover:bg-navy-800/40">
                  <td className="px-4 py-2 font-mono text-cyan-300">{h.label}</td>
                  <td className="px-4 py-2 text-right font-mono text-white">
                    {h.rps}
                  </td>
                  <td className="px-4 py-2 text-slate-200">{h.tierName}</td>
                  <td className="px-4 py-2 text-right font-mono text-white">
                    {h.instances}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-slate-300">
                    {Math.round(h.effectiveCapacityRps)} req/s
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-slate-300">
                    {formatPct(h.utilizationPct)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono font-semibold text-emerald-300">
                    {formatINR(h.hourlyCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
