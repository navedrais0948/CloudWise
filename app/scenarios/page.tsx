"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  GitCompare,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DatabaseSetupBanner } from "@/components/DatabaseSetupBanner";
import { useWorkload } from "@/components/WorkloadProvider";
import { formatDateTime, formatINR } from "@/lib/format";
import type { SavedScenarioRecord } from "@/types/cloudwise";

export default function SavedScenariosPage() {
  const router = useRouter();
  const { refreshDbStatus } = useWorkload();
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [configured, setConfigured] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const fetchScenarios = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (res.status === 503 || data.configured === false) {
        setConfigured(false);
        setScenarios([]);
        setError(data.error || null);
      } else if (!res.ok) {
        setConfigured(true);
        setError(data.error || "Failed to load saved scenarios.");
      } else {
        setConfigured(true);
        setScenarios(data.scenarios || []);
      }
    } catch {
      setError("Network error while reaching /api/scenarios.");
    } finally {
      setLoading(false);
      refreshDbStatus();
    }
  }, [refreshDbStatus]);

  useEffect(() => {
    fetchScenarios();
  }, [fetchScenarios]);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete scenario "${name}" from Neon PostgreSQL?`)) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyShareUrl = async (id: string) => {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError(`Share URL: ${url}`);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleCompareSelected = () => {
    if (selectedIds.length === 2) {
      router.push(`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`);
    }
  };

  return (
    <div>
      <PageHeader
        badge="Cloud Persistence"
        title="Saved Scenarios (Neon PostgreSQL)"
        description="Every scenario you save is persisted in Neon PostgreSQL with its full inputs, deterministic recommendation, cost breakdown, and unique shareable URL."
        actions={
          <>
            <button
              onClick={fetchScenarios}
              disabled={loading}
              className="cw-btn-secondary"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <Link href="/analyzer" className="cw-btn-primary">
              <Plus className="h-4 w-4" />
              New Scenario
            </Link>
          </>
        }
      />

      {!loading && !configured && (
        <DatabaseSetupBanner message={error || undefined} />
      )}

      {error && configured && (
        <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/40 bg-cyan-500/10 px-5 py-3 text-sm text-cyan-100">
          <span>
            {selectedIds.length === 1
              ? "Select 1 more scenario to compare side by side."
              : "2 scenarios selected for side-by-side comparison."}
          </span>
          <button
            disabled={selectedIds.length !== 2}
            onClick={handleCompareSelected}
            className="cw-btn-primary px-4 py-1.5 text-xs"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare Selected
          </button>
        </div>
      )}

      {loading ? (
        <div className="cw-card flex items-center justify-center gap-3 p-12 text-sm text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          Loading scenarios from Neon PostgreSQL...
        </div>
      ) : configured && scenarios.length === 0 ? (
        <div className="cw-card flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-navy-600 bg-navy-950 text-cyan-400">
            <Database className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-white">
            No Saved Scenarios Yet
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            Configure a workload in the Workload Analyzer and click{" "}
            <strong className="text-slate-200">Save Scenario to Neon DB</strong>{" "}
            to generate a persistent shareable link.
          </p>
          <Link href="/analyzer" className="cw-btn-primary mt-5">
            Go to Workload Analyzer
          </Link>
        </div>
      ) : (
        configured && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {scenarios.map((s) => {
              const isSelected = selectedIds.includes(s.id);
              return (
                <div
                  key={s.id}
                  className={`cw-card p-5 transition ${
                    isSelected
                      ? "border-cyan-400 bg-cyan-500/5 shadow-glow"
                      : "hover:border-cyan-500/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(s.id)}
                          className="h-4 w-4 rounded border-navy-600 bg-navy-950 text-cyan-500"
                        />
                        <h3 className="truncate text-base font-bold text-white">
                          {s.name}
                        </h3>
                      </label>
                      <div className="mt-1 text-xs text-slate-400">
                        Template:{" "}
                        <span className="font-medium text-slate-300">
                          {s.template}
                        </span>{" "}
                        · Saved {formatDateTime(s.createdAt)}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300">
                      {s.recommendedServiceModel} · {s.recommendedDeploymentModel}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-navy-700/80 bg-navy-950/70 p-3 text-center">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        Lowest Cost
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300">
                        {formatINR(s.lowestMonthlyCost)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        Best Option
                      </div>
                      <div className="mt-0.5 truncate text-xs font-semibold text-white">
                        {s.lowestCostModel}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        SLA Breaches
                      </div>
                      <div
                        className={`mt-0.5 font-mono text-sm font-bold ${
                          s.slaBreachCount > 0
                            ? "text-rose-400"
                            : "text-emerald-300"
                        }`}
                      >
                        {s.slaBreachCount} hrs
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/scenario/${s.id}`}
                        className="cw-btn-secondary px-3 py-1.5 text-xs"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCopyShareUrl(s.id)}
                        className="cw-btn-secondary px-3 py-1.5 text-xs"
                      >
                        {copiedId === s.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Link
                          </>
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === s.id}
                      onClick={() => handleDelete(s.id, s.name)}
                      className="cw-btn-danger px-3 py-1.5 text-xs"
                    >
                      {deletingId === s.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
