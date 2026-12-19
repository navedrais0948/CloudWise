"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  Gauge,
  Percent,
  Server,
} from "lucide-react";
import { useWorkload } from "@/components/WorkloadProvider";
import { PageHeader } from "@/components/PageHeader";
import { MetricCard } from "@/components/MetricCard";
import { ElasticityChart } from "@/components/charts/ElasticityChart";
import { runElasticitySimulation } from "@/lib/elasticity";
import { ABES_RATE_CARD, SYSTEM_CONFIG } from "@/config/cloudwise";
import { formatINR, formatPct } from "@/lib/format";
import type { ElasticityTierKey } from "@/types/cloudwise";

const TIER_OPTIONS: { key: ElasticityTierKey; label: string; meta: string }[] = [
  {
    key: "paas",
    label: "PaaS Instance",
    meta: `${ABES_RATE_CARD.paas.capacityRps} req/s · ₹${ABES_RATE_CARD.paas.hourlyRate}/hr`,
  },
  {
    key: "small",
    label: "VM Small",
    meta: "100 req/s · ₹4/hr",
  },
  {
    key: "medium",
    label: "VM Medium",
    meta: "200 req/s · ₹8/hr",
  },
  {
    key: "large",
    label: "VM Large",
    meta: "400 req/s · ₹16/hr",
  },
];

export default function ElasticityPage() {
  const { input, result } = useWorkload();
  const [tierKey, setTierKey] = useState<ElasticityTierKey>(
    result.elasticity.tierKey
  );
  const [trafficMultiplier, setTrafficMultiplier] = useState<number>(1.0);

  const simulation = useMemo(() => {
    const adjusted = input.hourlyTrafficRps.map((rps) =>
      Math.max(0, Math.round(rps * trafficMultiplier))
    );
    return runElasticitySimulation(adjusted, tierKey);
  }, [input.hourlyTrafficRps, tierKey, trafficMultiplier]);

  return (
    <div>
      <PageHeader
        badge="Elasticity Simulator"
        title="24-Hour Elasticity & Scale-Up Delay Lab"
        description={`Interactive simulation showing how the ${SYSTEM_CONFIG.scaleUpDelayHours}-hour scale-up delay creates temporary SLA breach hours while saving money versus fixed peak provisioning.`}
      />

      {/* Interactive Controls */}
      <div className="cw-card mb-6 grid grid-cols-1 gap-5 p-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="cw-label">Compute Tier to Simulate</div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {TIER_OPTIONS.map((t) => {
              const active = tierKey === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTierKey(t.key)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-cyan-400 bg-cyan-500/15 shadow-glow"
                      : "border-navy-700 bg-navy-950/70 hover:border-cyan-500/40"
                  }`}
                >
                  <div className="text-xs font-bold text-white">{t.label}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-cyan-300">
                    {t.meta}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="cw-label mb-0">Traffic Spike Stress Test</span>
            <span className="font-mono text-sm font-bold text-cyan-300">
              {trafficMultiplier.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.1}
            value={trafficMultiplier}
            onChange={(e) => setTrafficMultiplier(Number(e.target.value))}
            className="mt-3 w-full accent-cyan-400"
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-500">
            <span>0.5×</span>
            <span>1.0× (Actual)</span>
            <span>2.5× (Surge)</span>
          </div>
        </div>
      </div>

      {/* Explanation of 1-Hour Scale-Up Delay */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-slate-200">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        <div>
          <span className="font-semibold text-amber-200">
            How the {SYSTEM_CONFIG.scaleUpDelayHours}-Hour Scale-Up Delay Works:
          </span>{" "}
          When hourly demand jumps upward, auto-scaling requests new instances
          immediately—but booting, health-checking, and registering them takes{" "}
          <strong>{SYSTEM_CONFIG.scaleUpDelayHours} hour</strong>. So during the
          first hour of a spike, actual running instances stay behind required
          instances, causing an <strong>SLA breach hour</strong> (highlighted in
          red below). Scale-down happens immediately once demand drops. Minimum
          running instances is always {SYSTEM_CONFIG.minInstances}.
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Fixed Peak Instances"
          value={String(simulation.fixedInstances)}
          subtext={`${simulation.totalFixedInstanceHours} inst-hrs/day`}
          icon={Server}
          tone="amber"
        />
        <MetricCard
          label="Dynamic Cost / Mo"
          value={formatINR(simulation.dynamicMonthlyCost)}
          subtext={`${formatINR(simulation.dynamicDailyCost)}/day`}
          icon={DollarSign}
          tone="cyan"
        />
        <MetricCard
          label="Fixed Cost / Mo"
          value={formatINR(simulation.fixedMonthlyCost)}
          subtext={`${formatINR(simulation.fixedDailyCost)}/day`}
          icon={Gauge}
          tone="slate"
        />
        <MetricCard
          label="Over-Prov. Waste"
          value={formatPct(simulation.overProvisioningWastePct)}
          subtext={`Saves ${formatINR(simulation.moneySavedMonthly)}/mo`}
          icon={Percent}
          tone="emerald"
        />
        <MetricCard
          label="SLA Breach Hours"
          value={`${simulation.slaBreachCount} / 24`}
          subtext={`${formatPct(simulation.slaCompliancePct)} hourly SLA met`}
          icon={simulation.slaBreachCount > 0 ? AlertTriangle : CheckCircle2}
          tone={simulation.slaBreachCount > 0 ? "rose" : "emerald"}
        />
      </div>

      {/* Main Recharts Chart */}
      <div className="cw-card mb-6 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              Traffic, Required Instances, Actual Instances (1-hr Delay) &amp; Fixed Peak
            </h2>
            <p className="text-xs text-slate-400">
              {simulation.tierLabel} · Effective capacity:{" "}
              {simulation.effectiveCapacityRpsPerInstance} req/s per instance (70%
              of {simulation.capacityRpsPerInstance} req/s). Red dots mark SLA
              breach hours.
            </p>
          </div>
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            Money Saved: {formatINR(simulation.moneySavedMonthly)}/mo (
            {formatPct(simulation.moneySavedPct)})
          </div>
        </div>
        <ElasticityChart simulation={simulation} height={380} />
      </div>

      {/* SLA Breach Hours Panel (Never Hidden!) */}
      <div className="cw-card mb-6 overflow-hidden border-rose-500/30">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700/80 bg-rose-500/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-400" />
            <h2 className="text-base font-bold text-white">
              SLA Breach Hours ({simulation.slaBreachCount})
            </h2>
          </div>
          <span className="text-xs text-rose-200">
            All delayed under-provisioned hours are explicitly surfaced
          </span>
        </div>

        {simulation.slaBreachHours.length === 0 ? (
          <div className="flex items-center gap-2.5 p-6 text-sm text-emerald-300">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            No SLA breaches detected at this tier and traffic level! Instance
            headroom stayed above 70% target across all 24 hours.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-navy-700 bg-navy-950/80 uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Hour</th>
                  <th className="px-4 py-3 text-right">Traffic</th>
                  <th className="px-4 py-3 text-right">Required</th>
                  <th className="px-4 py-3 text-right">Actual</th>
                  <th className="px-4 py-3 text-right">Deficit</th>
                  <th className="px-4 py-3 text-right">Target Shortfall</th>
                  <th className="px-5 py-3">Root Cause</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800">
                {simulation.slaBreachHours.map((b) => (
                  <tr key={b.hour} className="bg-rose-500/5 hover:bg-rose-500/10">
                    <td className="px-5 py-3 font-mono font-bold text-rose-300">
                      {b.label}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-white">
                      {b.trafficRps} req/s
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-cyan-300">
                      {b.requiredInstances}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-rose-400">
                      {b.actualInstances}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-rose-300">
                      -{b.deficitInstances}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-amber-300">
                      {b.shortfallRps} req/s
                    </td>
                    <td className="px-5 py-3 text-slate-300">{b.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full 24-Hour Table */}
      <div className="cw-card overflow-hidden">
        <div className="border-b border-navy-700/80 px-6 py-4">
          <h2 className="text-base font-bold text-white">
            Complete 24-Hour Elasticity Schedule
          </h2>
          <p className="text-xs text-slate-400">
            Hour-by-hour comparison of required, actual, and fixed peak instances
          </p>
        </div>
        <div className="max-h-96 overflow-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="sticky top-0 border-b border-navy-700 bg-navy-950 text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Hour</th>
                <th className="px-4 py-2.5 text-right">Traffic (req/s)</th>
                <th className="px-4 py-2.5 text-right">Required</th>
                <th className="px-4 py-2.5 text-right">Actual (Delay)</th>
                <th className="px-4 py-2.5 text-right">Fixed Peak</th>
                <th className="px-4 py-2.5 text-right">Dynamic Cost</th>
                <th className="px-4 py-2.5 text-right">Fixed Cost</th>
                <th className="px-4 py-2.5">SLA Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {simulation.hourly.map((h) => (
                <tr
                  key={h.hour}
                  className={
                    h.isSlaBreach
                      ? "bg-rose-500/10"
                      : "hover:bg-navy-800/40"
                  }
                >
                  <td className="px-4 py-2 font-mono text-cyan-300">{h.label}</td>
                  <td className="px-4 py-2 text-right font-mono text-white">
                    {h.trafficRps}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-cyan-300">
                    {h.requiredInstances}
                  </td>
                  <td
                    className={`px-4 py-2 text-right font-mono font-bold ${
                      h.isSlaBreach ? "text-rose-400" : "text-emerald-300"
                    }`}
                  >
                    {h.actualInstances}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-amber-300">
                    {h.fixedInstances}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-slate-200">
                    {formatINR(h.dynamicHourlyCost)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-slate-400">
                    {formatINR(h.fixedHourlyCost)}
                  </td>
                  <td className="px-4 py-2">
                    {h.isSlaBreach ? (
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                        Breach (-{h.deficitInstances})
                      </span>
                    ) : (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        OK
                      </span>
                    )}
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
