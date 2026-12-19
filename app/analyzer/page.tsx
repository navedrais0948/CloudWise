"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Info,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Share2,
} from "lucide-react";
import { useWorkload } from "@/components/WorkloadProvider";
import { PageHeader } from "@/components/PageHeader";
import { TrafficPreviewChart } from "@/components/charts/TrafficPreviewChart";
import { DatabaseSetupBanner } from "@/components/DatabaseSetupBanner";
import {
  WORKLOAD_TEMPLATE_LIST,
  WORKLOAD_TEMPLATES,
  createInputFromTemplate,
} from "@/lib/templates";
import { workloadInputSchema } from "@/lib/validation";
import { formatHourLabel, formatINR } from "@/lib/format";
import { exportScenarioToPdf } from "@/lib/pdfExport";
import type { WorkloadInput, WorkloadTemplateId } from "@/types/cloudwise";

export default function AnalyzerPage() {
  const router = useRouter();
  const {
    input,
    result,
    isEstimating,
    apiError,
    dbStatus,
    analyzeWorkload,
    setLastSavedId,
  } = useWorkload();

  const [form, setForm] = useState<WorkloadInput>(input);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
    shareUrl?: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm(input);
  }, [input]);

  const handleTemplateSelect = (templateId: WorkloadTemplateId) => {
    const next = createInputFromTemplate(templateId);
    setForm(next);
    setFieldErrors({});
    setFeedback(null);
  };

  const updateHour = (hour: number, raw: string) => {
    const parsed = raw === "" ? 0 : Number(raw);
    const nextCurve = [...form.hourlyTrafficRps];
    nextCurve[hour] = Number.isFinite(parsed) ? parsed : 0;
    setForm({ ...form, hourlyTrafficRps: nextCurve });
  };

  const scaleCurve = (factor: number) => {
    setForm({
      ...form,
      hourlyTrafficRps: form.hourlyTrafficRps.map((v) =>
        Math.max(0, Math.round(v * factor))
      ),
    });
  };

  const validateAndNormalize = (): WorkloadInput | null => {
    const parsed = workloadInputSchema.safeParse(form);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [key, errs] of Object.entries(flat)) {
        if (errs && errs.length > 0) mapped[key] = errs[0];
      }
      setFieldErrors(mapped);
      setFeedback({
        type: "error",
        text: "Please fix the highlighted input errors before running analysis.",
      });
      return null;
    }
    setFieldErrors({});
    return parsed.data;
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const valid = validateAndNormalize();
    if (!valid) return;

    const updated = await analyzeWorkload(valid);
    if (updated) {
      setFeedback({
        type: "success",
        text: `Analyzed "${valid.name}" via POST /api/estimate — recommended ${updated.recommendation.headline}.`,
      });
    }
  };

  const handleSaveScenario = async () => {
    setFeedback(null);
    const valid = validateAndNormalize();
    if (!valid) return;

    setIsSaving(true);
    try {
      await analyzeWorkload(valid);
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: valid }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to save scenario to Neon PostgreSQL.",
        });
        return;
      }
      setLastSavedId(data.scenario.id);
      setFeedback({
        type: "success",
        text: `Saved "${valid.name}" to Neon PostgreSQL!`,
        shareUrl: data.shareUrl,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving scenario.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const activeTemplate = WORKLOAD_TEMPLATES[form.template];
  const peak = Math.max(...form.hourlyTrafficRps);
  const avg = (
    form.hourlyTrafficRps.reduce((s, v) => s + v, 0) / 24
  ).toFixed(1);

  return (
    <div>
      <PageHeader
        badge="Workload Analyzer"
        title="Configure Your Application Workload"
        description="Enter expected users, infrastructure requirements, and a 24-hour requests-per-second (req/s) traffic curve to generate a deterministic recommendation and cost estimate."
        actions={
          <>
            <button
              type="button"
              onClick={() => exportScenarioToPdf(result)}
              className="cw-btn-secondary"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => router.push("/costs")}
              className="cw-btn-secondary"
            >
              View Cost Breakdown →
            </button>
          </>
        }
      />

      {/* Users vs req/s clarity callout */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-sm text-slate-200">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
        <div>
          <span className="font-semibold text-cyan-300">
            Important distinction — Expected Users vs Requests per Second (req/s):
          </span>{" "}
          <strong>Expected Users</strong> is your total monthly user base and is
          used to price <strong>SaaS</strong> (₹150/user/month).{" "}
          <strong>Requests per second (req/s)</strong> measures actual live API/web
          load each hour and is used to size <strong>IaaS</strong>,{" "}
          <strong>PaaS</strong>, and <strong>On-premise</strong> capacity at 70%
          target utilization.
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-6 flex flex-col gap-3 rounded-2xl border p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${
            feedback.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          {feedback.shareUrl && (
            <Link
              href={feedback.shareUrl}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500/30"
            >
              <Share2 className="h-3.5 w-3.5" />
              Open Shareable Link
            </Link>
          )}
        </div>
      )}

      {apiError && (
        <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {apiError}
        </div>
      )}

      <form onSubmit={handleAnalyze} className="space-y-6">
        {/* Step 1: Template Selection */}
        <div className="cw-card p-6">
          <h2 className="mb-3 text-base font-bold text-white">
            1. Choose a Workload Template
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {WORKLOAD_TEMPLATE_LIST.map((tpl) => {
              const selected = form.template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleTemplateSelect(tpl.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    selected
                      ? "border-cyan-400 bg-cyan-500/15 shadow-glow"
                      : "border-navy-700 bg-navy-950/70 hover:border-cyan-500/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">
                      {tpl.label}
                    </span>
                    {selected && (
                      <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{tpl.shortDesc}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-400">
            <strong className="text-slate-300">Sample pattern note:</strong>{" "}
            {activeTemplate.patternNote}
          </p>
        </div>

        {/* Step 2: Core Parameters & Constraints */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="cw-card p-6 lg:col-span-2">
            <h2 className="mb-4 text-base font-bold text-white">
              2. Application Parameters
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="cw-label" htmlFor="workload-name">
                  Application / Workload Name
                </label>
                <input
                  id="workload-name"
                  type="text"
                  className="cw-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., ABES Student Portal"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label className="cw-label" htmlFor="expected-users">
                  Expected Users (Monthly Base)
                </label>
                <input
                  id="expected-users"
                  type="number"
                  min={1}
                  className="cw-input"
                  value={form.users}
                  onChange={(e) =>
                    setForm({ ...form, users: Number(e.target.value) })
                  }
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Used for SaaS pricing: ₹150 × users ={" "}
                  {formatINR(form.users * 150)}/mo
                </p>
                {fieldErrors.users && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.users}</p>
                )}
              </div>

              <div>
                <label className="cw-label" htmlFor="storage-gb">
                  Storage Required (GB)
                </label>
                <input
                  id="storage-gb"
                  type="number"
                  min={0}
                  step="any"
                  className="cw-input"
                  value={form.storageGb}
                  onChange={(e) =>
                    setForm({ ...form, storageGb: Number(e.target.value) })
                  }
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Cloud rate: ₹2/GB/month = {formatINR(form.storageGb * 2)}/mo
                </p>
                {fieldErrors.storageGb && (
                  <p className="mt-1 text-xs text-rose-400">
                    {fieldErrors.storageGb}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="cw-label" htmlFor="egress-gb">
                  Monthly Data Transfer Out / Egress (GB)
                </label>
                <input
                  id="egress-gb"
                  type="number"
                  min={0}
                  step="any"
                  className="cw-input"
                  value={form.dataTransferGb}
                  onChange={(e) =>
                    setForm({ ...form, dataTransferGb: Number(e.target.value) })
                  }
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Cloud rate: ₹5/GB = {formatINR(form.dataTransferGb * 5)}/mo
                </p>
                {fieldErrors.dataTransferGb && (
                  <p className="mt-1 text-xs text-rose-400">
                    {fieldErrors.dataTransferGb}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="cw-card flex flex-col justify-between p-6">
            <div>
              <h2 className="mb-4 text-base font-bold text-white">
                3. Architecture Constraints
              </h2>
              <div className="space-y-4">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-navy-700 bg-navy-950/70 p-3.5 transition hover:border-cyan-500/40">
                  <input
                    type="checkbox"
                    checked={form.osLevelControl}
                    onChange={(e) =>
                      setForm({ ...form, osLevelControl: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-navy-600 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
                  />
                  <div>
                    <div className="text-sm font-semibold text-white">
                      OS-level control required
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      Needs root SSH, custom kernels, drivers, or system daemons.
                      Forces IaaS recommendation.
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-navy-700 bg-navy-950/70 p-3.5 transition hover:border-cyan-500/40">
                  <input
                    type="checkbox"
                    checked={form.dataMustStayOnCampus}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dataMustStayOnCampus: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-navy-600 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
                  />
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Data must stay on campus
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      Compliance residency rule. Steers deployment to Private or
                      Hybrid cloud.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-navy-700 bg-navy-950/80 p-3 text-xs text-slate-400">
              Live Traffic Summary:{" "}
              <span className="font-semibold text-cyan-300">Peak {peak} req/s</span>{" "}
              · <span className="font-semibold text-slate-200">Avg {avg} req/s</span>
            </div>
          </div>
        </div>

        {/* Step 4: Editable 24-Hour Traffic Curve */}
        <div className="cw-card p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-white">
                4. 24-Hour Traffic Curve (requests per second)
              </h2>
              <p className="text-xs text-slate-400">
                Edit any hour (00:00 – 23:00) manually. Changes update the live
                preview below.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => scaleCurve(1.25)}
                className="cw-btn-secondary px-3 py-1.5 text-xs"
              >
                +25% Load
              </button>
              <button
                type="button"
                onClick={() => scaleCurve(0.75)}
                className="cw-btn-secondary px-3 py-1.5 text-xs"
              >
                -25% Load
              </button>
              <button
                type="button"
                onClick={() => handleTemplateSelect(form.template)}
                className="cw-btn-secondary px-3 py-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Curve
              </button>
            </div>
          </div>

          <div className="mb-5 rounded-xl border border-navy-700/70 bg-navy-950/50 p-3">
            <TrafficPreviewChart
              hourlyTrafficRps={form.hourlyTrafficRps}
              height={220}
            />
          </div>

          {fieldErrors.hourlyTrafficRps && (
            <p className="mb-3 text-xs text-rose-400">
              {fieldErrors.hourlyTrafficRps}
            </p>
          )}

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {form.hourlyTrafficRps.map((val, hour) => (
              <div
                key={hour}
                className="rounded-xl border border-navy-700/80 bg-navy-950/70 p-2"
              >
                <label
                  htmlFor={`hour-${hour}`}
                  className="mb-1 block font-mono text-[10px] font-semibold text-cyan-400"
                >
                  {formatHourLabel(hour)}
                </label>
                <input
                  id={`hour-${hour}`}
                  type="number"
                  min={0}
                  max={50000}
                  step="any"
                  value={val}
                  onChange={(e) => updateHour(hour, e.target.value)}
                  className="w-full rounded-lg border border-navy-700 bg-navy-900 px-2 py-1 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Submit / Save Action Bar */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={isSaving || isEstimating}
            onClick={handleSaveScenario}
            className="cw-btn-secondary"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Scenario to Neon DB
          </button>
          <button
            type="submit"
            disabled={isEstimating || isSaving}
            className="cw-btn-primary px-6"
          >
            {isEstimating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Run CloudWise Analysis
          </button>
        </div>
      </form>

      {dbStatus === "not_configured" && (
        <div className="mt-6">
          <DatabaseSetupBanner message="You can run all workload calculations, cost comparisons, and elasticity simulations immediately without a database. Connect Neon PostgreSQL to enable cloud saving and shareable /scenario/[id] URLs." />
        </div>
      )}
    </div>
  );
}
