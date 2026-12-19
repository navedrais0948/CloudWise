"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GitCompare, Loader2 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { PageHeader } from "@/components/PageHeader";
import { DatabaseSetupBanner } from "@/components/DatabaseSetupBanner";
import { formatINR, formatINRCompact, formatNumber, formatPct } from "@/lib/format";
import type { SavedScenarioRecord } from "@/types/cloudwise";

function CompareContent() {
  const searchParams = useSearchParams();
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [idA, setIdA] = useState<string>("");
  const [idB, setIdB] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (res.status === 503 || data.configured === false) {
        setConfigured(false);
        setError(data.error || null);
      } else if (!res.ok) {
        setError(data.error || "Failed to load scenarios.");
      } else {
        const list = (data.scenarios || []) as SavedScenarioRecord[];
        setScenarios(list);
        const paramA = searchParams.get("a");
        const paramB = searchParams.get("b");
        if (list.length >= 1) {
          setIdA(paramA && list.some((s) => s.id === paramA) ? paramA : list[0].id);
        }
        if (list.length >= 2) {
          setIdB(paramB && list.some((s) => s.id === paramB) ? paramB : list[1].id);
        } else if (list.length === 1) {
          setIdB(list[0].id);
        }
      }
    } catch {
      setError("Network error while fetching scenarios.");
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  const scenarioA = useMemo(
    () => scenarios.find((s) => s.id === idA) ?? null,
    [scenarios, idA]
  );
  const scenarioB = useMemo(
    () => scenarios.find((s) => s.id === idB) ?? null,
    [scenarios, idB]
  );

  const chartData = useMemo(() => {
    if (!scenarioA || !scenarioB) return [];
    return scenarioA.result.costModels.map((m, idx) => ({
      model: m.shortLabel,
      [scenarioA.name]: Math.round(m.totalMonthlyCost),
      [scenarioB.name]: Math.round(
        scenarioB.result.costModels[idx]?.totalMonthlyCost ?? 0
      ),
    }));
  }, [scenarioA, scenarioB]);

  return (
    <div>
      <PageHeader
        badge="Scenario Comparison"
        title="Compare Two Saved Scenarios"
        description="Evaluate architecture recommendations, monthly costs across all five models, elasticity waste, and SLA breaches side by side."
      />

      {!loading && !configured && (
        <DatabaseSetupBanner message={error || undefined} />
      )}

      {error && configured && (
        <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="cw-card flex items-center justify-center gap-3 p-12 text-sm text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          Loading saved scenarios...
        </div>
      ) : configured && scenarios.length < 2 ? (
        <div className="cw-card flex flex-col items-center justify-center p-12 text-center">
          <GitCompare className="h-10 w-10 text-cyan-400" />
          <h3 className="mt-3 text-base font-bold text-white">
            Save at least 2 scenarios to compare
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            Currently {scenarios.length} scenario(s) found in Neon PostgreSQL.
            Save two different workloads (for example, College ERP vs Food
            Delivery) in the Workload Analyzer.
          </p>
          <Link href="/analyzer" className="cw-btn-primary mt-5">
            Create &amp; Save Scenario
          </Link>
        </div>
      ) : (
        configured &&
        scenarioA &&
        scenarioB && (
          <div className="space-y-6">
            {/* Selectors */}
            <div className="cw-card grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
              <div>
                <label className="cw-label" htmlFor="compare-a">
                  Scenario A
                </label>
                <select
                  id="compare-a"
                  className="cw-input"
                  value={idA}
                  onChange={(e) => setIdA(e.target.value)}
                >
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatINR(s.lowestMonthlyCost)}/mo)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="cw-label" htmlFor="compare-b">
                  Scenario B
                </label>
                <select
                  id="compare-b"
                  className="cw-input"
                  value={idB}
                  onChange={(e) => setIdB(e.target.value)}
                >
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatINR(s.lowestMonthlyCost)}/mo)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Grouped Bar Chart */}
            <div className="cw-card p-6">
              <h2 className="mb-1 text-base font-bold text-white">
                Monthly Cost Comparison Chart (INR)
              </h2>
              <p className="mb-4 text-xs text-slate-400">
                Direct side-by-side comparison across all five pricing options
              </p>
              <div style={{ width: "100%", height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#1E3158"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="model"
                      stroke="#94A3B8"
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#94A3B8"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(v) => formatINRCompact(Number(v))}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0A1224",
                        borderColor: "#1E3158",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                      formatter={(val, name) => [
                        formatINR(Number(val)),
                        String(name),
                      ]}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar
                      dataKey={scenarioA.name}
                      fill="#22D3EE"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey={scenarioB.name}
                      fill="#6366F1"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Comparison Table */}
            <div className="cw-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-navy-700 bg-navy-950/80 text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-6 py-3.5">Metric</th>
                      <th className="px-6 py-3.5 text-cyan-300">
                        {scenarioA.name}
                      </th>
                      <th className="px-6 py-3.5 text-indigo-300">
                        {scenarioB.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800">
                    <tr>
                      <td className="px-6 py-3 text-slate-400">Template</td>
                      <td className="px-6 py-3 text-white">{scenarioA.template}</td>
                      <td className="px-6 py-3 text-white">{scenarioB.template}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">Expected Users</td>
                      <td className="px-6 py-3 font-mono text-white">
                        {formatNumber(scenarioA.input.users)}
                      </td>
                      <td className="px-6 py-3 font-mono text-white">
                        {formatNumber(scenarioB.input.users)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">
                        Peak / Avg Traffic (req/s)
                      </td>
                      <td className="px-6 py-3 font-mono text-white">
                        {scenarioA.result.workloadMetrics.peakRps} /{" "}
                        {scenarioA.result.workloadMetrics.avgRps}
                      </td>
                      <td className="px-6 py-3 font-mono text-white">
                        {scenarioB.result.workloadMetrics.peakRps} /{" "}
                        {scenarioB.result.workloadMetrics.avgRps}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">
                        Recommended Service &amp; Deployment
                      </td>
                      <td className="px-6 py-3 font-semibold text-cyan-300">
                        {scenarioA.result.recommendation.headline}
                      </td>
                      <td className="px-6 py-3 font-semibold text-indigo-300">
                        {scenarioB.result.recommendation.headline}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">
                        Lowest Feasible Monthly Cost
                      </td>
                      <td className="px-6 py-3 font-mono font-bold text-emerald-300">
                        {formatINR(scenarioA.lowestMonthlyCost)} (
                        {scenarioA.lowestCostModel})
                      </td>
                      <td className="px-6 py-3 font-mono font-bold text-emerald-300">
                        {formatINR(scenarioB.lowestMonthlyCost)} (
                        {scenarioB.lowestCostModel})
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">
                        Mixed Reserved + On-Demand Plan
                      </td>
                      <td className="px-6 py-3 font-mono text-white">
                        {formatINR(scenarioA.result.mixedPlan.totalMonthlyCost)}
                      </td>
                      <td className="px-6 py-3 font-mono text-white">
                        {formatINR(scenarioB.result.mixedPlan.totalMonthlyCost)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">
                        Over-Provisioning Waste %
                      </td>
                      <td className="px-6 py-3 font-mono text-white">
                        {formatPct(
                          scenarioA.result.elasticity.overProvisioningWastePct
                        )}
                      </td>
                      <td className="px-6 py-3 font-mono text-white">
                        {formatPct(
                          scenarioB.result.elasticity.overProvisioningWastePct
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">
                        Elasticity Monthly Savings
                      </td>
                      <td className="px-6 py-3 font-mono text-emerald-300">
                        {formatINR(
                          scenarioA.result.elasticity.moneySavedMonthly
                        )}
                      </td>
                      <td className="px-6 py-3 font-mono text-emerald-300">
                        {formatINR(
                          scenarioB.result.elasticity.moneySavedMonthly
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 text-slate-400">
                        SLA Breach Hours (1-hr delay)
                      </td>
                      <td
                        className={`px-6 py-3 font-mono font-bold ${
                          scenarioA.slaBreachCount > 0
                            ? "text-rose-400"
                            : "text-emerald-300"
                        }`}
                      >
                        {scenarioA.slaBreachCount} / 24
                      </td>
                      <td
                        className={`px-6 py-3 font-mono font-bold ${
                          scenarioB.slaBreachCount > 0
                            ? "text-rose-400"
                            : "text-emerald-300"
                        }`}
                      >
                        {scenarioB.slaBreachCount} / 24
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="cw-card flex items-center justify-center gap-3 p-12 text-sm text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          Loading comparator...
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
