"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DatabaseSetupBanner } from "@/components/DatabaseSetupBanner";
import { CostComparisonChart } from "@/components/charts/CostComparisonChart";
import { ElasticityChart } from "@/components/charts/ElasticityChart";
import { formatDateTime, formatINR, formatNumber, formatPct } from "@/lib/format";
import { exportScenarioToPdf } from "@/lib/pdfExport";
import type { SavedScenarioRecord } from "@/types/cloudwise";

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [scenario, setScenario] = useState<SavedScenarioRecord | null>(null);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    fetch(`/api/scenarios/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (res.status === 503 || data.configured === false) {
          setConfigured(false);
          setError(data.error || null);
        } else if (!res.ok) {
          setError(data.error || "Scenario not found.");
        } else {
          setScenario(data.scenario);
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading scenario.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <div className="cw-card flex items-center justify-center gap-3 p-14 text-sm text-slate-300">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
        Loading shared scenario from Neon PostgreSQL...
      </div>
    );
  }

  if (!configured) {
    return (
      <div>
        <PageHeader
          badge="Shared Scenario"
          title="Database Required"
          description="Connect Neon PostgreSQL to open shared scenario URLs."
        />
        <DatabaseSetupBanner message={error || undefined} />
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="cw-card p-10 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-rose-400" />
        <h2 className="mt-3 text-lg font-bold text-white">
          {error || "Scenario Not Found"}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          This scenario may have been deleted or the URL may be incorrect.
        </p>
        <Link href="/scenarios" className="cw-btn-primary mt-5">
          <ArrowLeft className="h-4 w-4" />
          Back to Saved Scenarios
        </Link>
      </div>
    );
  }

  const { result, input } = scenario;

  return (
    <div>
      <PageHeader
        badge="Shareable Scenario Report"
        title={scenario.name}
        description={`Saved ${formatDateTime(scenario.createdAt)} · Template: ${scenario.template} · Scenario ID: ${scenario.id.slice(0, 8)}`}
        actions={
          <>
            <Link href="/scenarios" className="cw-btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              All Scenarios
            </Link>
            <button onClick={handleCopyLink} className="cw-btn-secondary">
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy URL
                </>
              )}
            </button>
            <button
              onClick={() => exportScenarioToPdf(result)}
              className="cw-btn-primary"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>
          </>
        }
      />

      {/* Recommendation + Key Inputs */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="cw-card p-6 lg:col-span-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Recommendation
          </div>
          <h2 className="mt-1 text-2xl font-bold text-white">
            {result.recommendation.headline}
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-slate-300">
            {result.recommendation.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-xs">
              <div className="font-semibold text-emerald-300">Advantages</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-300">
                {result.recommendation.advantages.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 text-xs">
              <div className="font-semibold text-amber-300">Limitations</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-300">
                {result.recommendation.limitations.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="cw-card p-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Saved Input Snapshot
          </div>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">Users</dt>
              <dd className="font-mono font-semibold text-white">
                {formatNumber(input.users)}
              </dd>
            </div>
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">Peak / Avg req/s</dt>
              <dd className="font-mono font-semibold text-white">
                {result.workloadMetrics.peakRps} / {result.workloadMetrics.avgRps}
              </dd>
            </div>
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">Storage</dt>
              <dd className="font-mono text-white">{input.storageGb} GB</dd>
            </div>
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">Data Transfer</dt>
              <dd className="font-mono text-white">{input.dataTransferGb} GB</dd>
            </div>
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">OS Control</dt>
              <dd className="text-white">
                {input.osLevelControl ? "Required" : "No"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Campus Only</dt>
              <dd className="text-white">
                {input.dataMustStayOnCampus ? "Yes" : "No"}
              </dd>
            </div>
          </dl>
          <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <div className="font-semibold">Lowest Feasible Cost</div>
            <div className="mt-0.5 text-base font-bold text-white">
              {formatINR(result.lowestFeasibleModel.totalMonthlyCost)}/mo
            </div>
            <div>{result.lowestFeasibleModel.label}</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="cw-card p-6">
          <h3 className="mb-3 text-base font-bold text-white">
            Monthly Cost Breakdown (INR)
          </h3>
          <CostComparisonChart models={result.costModels} height={300} />
        </div>
        <div className="cw-card p-6">
          <h3 className="mb-1 text-base font-bold text-white">
            Elasticity Simulation ({result.elasticity.tierLabel})
          </h3>
          <p className="mb-3 text-xs text-slate-400">
            Waste: {formatPct(result.elasticity.overProvisioningWastePct)} ·
            Savings: {formatINR(result.elasticity.moneySavedMonthly)}/mo · SLA
            Breaches: {result.elasticity.slaBreachCount}/24 hrs
          </p>
          <ElasticityChart simulation={result.elasticity} height={280} />
        </div>
      </div>
    </div>
  );
}
