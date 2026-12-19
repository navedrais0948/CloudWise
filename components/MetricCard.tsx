import React from "react";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  label: string;
  value: string;
  subtext?: string;
  icon: LucideIcon;
  tone?: "cyan" | "blue" | "emerald" | "amber" | "rose" | "slate";
}

const TONE_MAP = {
  cyan: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  amber: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  rose: "bg-rose-500/10 text-rose-400 border-rose-500/30",
  slate: "bg-slate-500/10 text-slate-300 border-slate-500/30",
};

export function MetricCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = "cyan",
}: MetricCardProps) {
  return (
    <div className="cw-card-hover p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </div>
          <div className="mt-2 truncate text-2xl font-bold tracking-tight text-white">
            {value}
          </div>
          {subtext && (
            <div className="mt-1 text-xs text-slate-400">{subtext}</div>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${TONE_MAP[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
