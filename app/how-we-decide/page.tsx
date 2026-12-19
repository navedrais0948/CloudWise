"use client";

import React from "react";
import { BookOpen, Cpu, Globe, IndianRupee, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { RECOMMENDATION_RULES } from "@/lib/recommender";
import { ABES_RATE_CARD, SYSTEM_CONFIG } from "@/config/cloudwise";
import { useWorkload } from "@/components/WorkloadProvider";

export default function HowWeDecidePage() {
  const { result } = useWorkload();
  const activeRuleIds = new Set(
    result.recommendation.triggeredRules.map((r) => r.id)
  );

  const serviceRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "service"
  );
  const deploymentRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "deployment"
  );

  return (
    <div>
      <PageHeader
        badge="Explainable Rules & Formulas"
        title="How We Decide"
        description="CloudWise uses a 100% deterministic, rule-based engine — zero random AI guesswork. Every recommendation, cost calculation, and elasticity decision is documented directly from the live source rules."
      />

      {/* Active Workload Callout */}
      <div className="mb-6 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4 text-sm text-slate-200">
        For your active workload{" "}
        <strong className="text-white">&quot;{result.input.name}&quot;</strong>,
        CloudWise triggered{" "}
        <strong className="text-cyan-300">
          {result.recommendation.triggeredRules
            .map((r) => `Rule ${r.id} (${r.outcome})`)
            .join(" + ")}
        </strong>
        . Matched rules are highlighted below.
      </div>

      {/* Service Model Rules */}
      <div className="cw-card mb-6 p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              Service Model Rules (IaaS / PaaS / SaaS)
            </h2>
            <p className="text-xs text-slate-400">
              Evaluated strictly in priority order; first matching rule wins.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {serviceRules.map((rule) => {
            const matched = activeRuleIds.has(rule.id);
            return (
              <div
                key={rule.id}
                className={`rounded-xl border p-4 ${
                  matched
                    ? "border-cyan-400 bg-cyan-500/10 shadow-glow"
                    : "border-navy-700 bg-navy-950/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-navy-800 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                      {rule.id} · P{rule.priority}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {rule.title}
                    </span>
                    {matched && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                        Active Match
                      </span>
                    )}
                  </div>
                  <span className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                    → {rule.outcome}
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs text-amber-300">
                  IF {rule.condition}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{rule.rationale}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deployment Model Rules */}
      <div className="cw-card mb-6 p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/40 bg-indigo-500/10 text-indigo-300">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              Deployment Model Rules (Public / Private / Hybrid / Community)
            </h2>
            <p className="text-xs text-slate-400">
              Evaluated strictly in priority order; first matching rule wins.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {deploymentRules.map((rule) => {
            const matched = activeRuleIds.has(rule.id);
            return (
              <div
                key={rule.id}
                className={`rounded-xl border p-4 ${
                  matched
                    ? "border-cyan-400 bg-cyan-500/10 shadow-glow"
                    : "border-navy-700 bg-navy-950/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-navy-800 px-2 py-0.5 font-mono text-xs font-bold text-indigo-300">
                      {rule.id} · P{rule.priority}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {rule.title}
                    </span>
                    {matched && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                        Active Match
                      </span>
                    )}
                  </div>
                  <span className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-xs font-semibold text-purple-300">
                    → {rule.outcome}
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs text-amber-300">
                  IF {rule.condition}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{rule.rationale}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Central Config & Formulas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cw-card p-6">
          <div className="mb-3 flex items-center gap-2 text-cyan-300">
            <Settings2 className="h-5 w-5" />
            <h2 className="text-base font-bold text-white">
              Central System Configuration
            </h2>
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Defined in <code className="font-mono text-cyan-300">config/cloudwise.ts</code>
          </p>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">Target Utilization</dt>
              <dd className="font-mono font-bold text-white">
                {SYSTEM_CONFIG.targetUtilization * 100}%
              </dd>
            </div>
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">Minimum Instances (every hour)</dt>
              <dd className="font-mono font-bold text-white">
                {SYSTEM_CONFIG.minInstances}
              </dd>
            </div>
            <div className="flex justify-between border-b border-navy-700/60 pb-2">
              <dt className="text-slate-400">Scale-up Delay</dt>
              <dd className="font-mono font-bold text-white">
                {SYSTEM_CONFIG.scaleUpDelayHours} hour
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Billing Month</dt>
              <dd className="font-mono font-bold text-white">
                {SYSTEM_CONFIG.billingDaysPerMonth} days ={" "}
                {SYSTEM_CONFIG.billingHoursPerMonth} hours
              </dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-navy-700 bg-navy-950 p-4 font-mono text-xs text-cyan-200">
            <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">
              Instance Sizing Formula
            </div>
            instances = max(1, ceil(req_per_sec / (capacity × 0.70)))
            <div className="mt-3 text-[10px] uppercase tracking-wider text-slate-500">
              1-Hour Scale-Up Delay Formula
            </div>
            actual[h] = min(required[h], max(actual[h-1], required[h-1]))
          </div>
        </div>

        <div className="cw-card p-6">
          <div className="mb-3 flex items-center gap-2 text-emerald-300">
            <IndianRupee className="h-5 w-5" />
            <h2 className="text-base font-bold text-white">
              ABES Cloud Rate Card (INR)
            </h2>
          </div>
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3">
              <div className="font-semibold text-cyan-300">IaaS Virtual Machines</div>
              <ul className="mt-1.5 space-y-1 text-slate-300">
                {ABES_RATE_CARD.iaas.map((t) => (
                  <li key={t.id} className="flex justify-between font-mono">
                    <span>
                      {t.name} ({t.vcpu} vCPU, {t.ramGb} GB, {t.capacityRps} req/s)
                    </span>
                    <span className="text-white">₹{t.hourlyRate}/hr</span>
                  </li>
                ))}
              </ul>
              <div className="mt-1.5 text-slate-400">
                Reserved IaaS: {ABES_RATE_CARD.reservedIaas.discountRate * 100}%
                discount, billed for all{" "}
                {ABES_RATE_CARD.reservedIaas.billedHoursPerMonth} hrs/month.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3">
                <div className="font-semibold text-cyan-300">PaaS</div>
                <div className="mt-1 font-mono text-white">
                  ₹{ABES_RATE_CARD.paas.hourlyRate}/hr / instance
                </div>
                <div className="text-slate-400">
                  {ABES_RATE_CARD.paas.capacityRps} req/s capacity
                </div>
              </div>
              <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3">
                <div className="font-semibold text-cyan-300">SaaS</div>
                <div className="mt-1 font-mono text-white">
                  ₹{ABES_RATE_CARD.saas.monthlyRatePerUser}/user/month
                </div>
                <div className="text-slate-400">Unlimited capacity</div>
              </div>
            </div>

            <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3">
              <div className="font-semibold text-amber-300">On-Premise</div>
              <div className="mt-1 text-slate-300">
                Server: ₹2,40,000 amortized over 36 mo (₹6,666.67/mo) + ₹3,000/mo
                power &amp; upkeep. Capacity: 400 req/s (VM Large equivalent).
              </div>
            </div>

            <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3">
              <div className="font-semibold text-blue-300">Additional Charges</div>
              <div className="mt-1 flex justify-between font-mono text-slate-300">
                <span>Storage: ₹2/GB/month</span>
                <span>Data Transfer Out: ₹5/GB</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-900/60 px-4 py-3 text-xs text-slate-400">
        <BookOpen className="h-4 w-4 text-cyan-400" />
        <span>
          Viva Tip: Notice that VM Small, Medium, and Large all cost exactly
          ₹0.04 per raw req/s of capacity — the cost advantage comes from
          right-sizing hourly granularity and using Reserved base-load discounts.
        </span>
      </div>
    </div>
  );
}
