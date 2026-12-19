"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  IndianRupee,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useWorkload } from "@/components/WorkloadProvider";
import { PageHeader } from "@/components/PageHeader";
import { MetricCard } from "@/components/MetricCard";
import { CostComparisonChart } from "@/components/charts/CostComparisonChart";
import { ElasticityChart } from "@/components/charts/ElasticityChart";
import { WORKLOAD_TEMPLATE_LIST } from "@/lib/templates";
import { formatINR, formatNumber, formatPct } from "@/lib/format";
import { exportScenarioToPdf } from "@/lib/pdfExport";

export default function DashboardPage() {
  const { input, result, applyTemplate, isEstimating } = useWorkload();
  const { recommendation, lowestFeasibleModel, elasticity, workloadMetrics } =
    result;

  return (
    <div>
      <PageHeader
        badge="Overview Dashboard"
        title="CloudWise Decision Console"
        description="Analyze workload traffic, select the optimal cloud service and deployment model, compare five pricing options in INR, and simulate 1-hour elasticity delays."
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
              Analyze Workload
              <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {/* Quick Template Switcher */}
      <div className="cw-card mb-6 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Load Template
            </div>
            <div className="text-sm text-slate-300">
              Switch between documented ABES hackathon sample traffic curves
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {WORKLOAD_TEMPLATE_LIST.map((tpl) => {
              const active = input.template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  disabled={isEstimating}
                  onClick={() => applyTemplate(tpl.id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                      : "border-navy-700 bg-navy-950/70 text-slate-300 hover:border-cyan-500/40 hover:text-white"
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Recommended Model"
          value={recommendation.serviceModel}
          subtext={`${recommendation.deploymentModel} Cloud deployment`}
          icon={Sparkles}
          tone="cyan"
        />
        <MetricCard
          label="Lowest Feasible Cost"
          value={formatINR(lowestFeasibleModel.totalMonthlyCost)}
          subtext={`${lowestFeasibleModel.label} / month`}
          icon={IndianRupee}
          tone="emerald"
        />
        <MetricCard
          label="Peak / Avg Traffic"
          value={`${workloadMetrics.peakRps} req/s`}
          subtext={`Avg ${workloadMetrics.avgRps} req/s (${workloadMetrics.peakToAvgRatio}× ratio)`}
          icon={Activity}
          tone="blue"
        />
        <MetricCard
          label="SLA Breach Hours"
          value={`${elasticity.slaBreachCount} / 24 hrs`}
          subtext={`Elasticity saves ${formatINR(elasticity.moneySavedMonthly)}/mo`}
          icon={elasticity.slaBreachCount > 0 ? AlertTriangle : CheckCircle2}
          tone={elasticity.slaBreachCount > 0 ? "rose" : "emerald"}
        />
      </div>

      {/* Recommendation Snapshot + Quick Specs */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="cw-card p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Deterministic Recommendation
                </div>
                <h2 className="text-lg font-bold text-white">
                  {recommendation.headline}
                </h2>
              </div>
            </div>
            <Link
              href="/how-we-decide"
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              View triggered rules →
            </Link>
          </div>

          <ul className="mt-4 space-y-2.5">
            {recommendation.reasons.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-navy-700/70 bg-navy-950/60 p-3 text-sm text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-2">
            {recommendation.triggeredRules.map((rule) => (
              <span
                key={rule.id}
                className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-300"
              >
                Rule {rule.id}: {rule.title} → {rule.outcome}
              </span>
            ))}
          </div>
        </div>

        <div className="cw-card flex flex-col justify-between p-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Workload Profile
            </div>
            <h3 className="mt-1 text-base font-bold text-white">{input.name}</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-navy-700/60 pb-2">
                <span className="flex items-center gap-2 text-slate-400">
                  <Users className="h-4 w-4" /> Expected Users
                </span>
                <span className="font-semibold text-slate-100">
                  {formatNumber(input.users)}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-700/60 pb-2">
                <span className="flex items-center gap-2 text-slate-400">
                  <Layers className="h-4 w-4" /> Storage / Egress
                </span>
                <span className="font-semibold text-slate-100">
                  {input.storageGb} GB / {input.dataTransferGb} GB
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-700/60 pb-2">
                <span className="flex items-center gap-2 text-slate-400">
                  <Cpu className="h-4 w-4" /> OS Control
                </span>
                <span
                  className={`font-semibold ${
                    input.osLevelControl ? "text-amber-300" : "text-slate-300"
                  }`}
                >
                  {input.osLevelControl ? "Required" : "Not Required"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-400">
                  <ShieldCheck className="h-4 w-4" /> Campus Data Only
                </span>
                <span
                  className={`font-semibold ${
                    input.dataMustStayOnCampus
                      ? "text-amber-300"
                      : "text-slate-300"
                  }`}
                >
                  {input.dataMustStayOnCampus ? "Yes" : "No"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-cyan-200">
            <div className="font-semibold">Bonus: Mixed Reserved Plan</div>
            <div className="mt-1 text-slate-300">
              {formatINR(result.mixedPlan.totalMonthlyCost)}/mo (saves{" "}
              {formatPct(result.mixedPlan.savingsPctVsOnDemand)} vs On-demand IaaS)
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="cw-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">
                Monthly Cost Comparison (INR)
              </h2>
              <p className="text-xs text-slate-400">
                Compute + Storage + Data Transfer across all 5 deployment options
              </p>
            </div>
            <Link
              href="/costs"
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              Details →
            </Link>
          </div>
          <CostComparisonChart models={result.costModels} height={300} />
        </div>

        <div className="cw-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">
                24-Hour Elasticity &amp; Delay Simulation
              </h2>
              <p className="text-xs text-slate-400">
                {elasticity.tierLabel} · 1-hr scale-up delay ·{" "}
                {elasticity.overProvisioningWastePct}% fixed over-provisioning waste
              </p>
            </div>
            <Link
              href="/elasticity"
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              Simulate →
            </Link>
          </div>
          <ElasticityChart simulation={elasticity} height={300} />
        </div>
      </div>
    </div>
  );
}
