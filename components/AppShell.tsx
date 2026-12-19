"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  SlidersHorizontal,
  IndianRupee,
  Activity,
  Database,
  GitCompare,
  BookOpen,
  Cloud,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { useWorkload } from "@/components/WorkloadProvider";
import { PROJECT_META } from "@/config/cloudwise";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analyzer", label: "Workload Analyzer", icon: SlidersHorizontal },
  { href: "/costs", label: "Cost Comparison", icon: IndianRupee },
  { href: "/elasticity", label: "Elasticity Simulator", icon: Activity },
  { href: "/scenarios", label: "Saved Scenarios", icon: Database },
  { href: "/compare", label: "Compare Scenarios", icon: GitCompare },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { dbStatus, input } = useWorkload();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const renderDbBadge = () => {
    if (dbStatus === "checking") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-600/50 bg-slate-800/60 px-2.5 py-1 text-[11px] font-medium text-slate-300">
          <Loader2 className="h-3 w-3 animate-spin" />
          Checking DB
        </span>
      );
    }
    if (dbStatus === "connected") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          Neon DB Connected
        </span>
      );
    }
    return (
      <Link
        href="/scenarios"
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 transition hover:bg-amber-500/20"
        title="Click for Neon PostgreSQL setup steps"
      >
        <AlertTriangle className="h-3 w-3" />
        DB Not Configured
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-navy-700/80 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-glow">
          <Cloud className="h-5 w-5 text-white" />
        </div>
        <div>
          <div className="text-base font-bold tracking-tight text-white">
            {PROJECT_META.name}
          </div>
          <div className="text-[11px] font-medium text-cyan-400">
            Cloud Cost & Model Advisor
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "border border-cyan-500/40 bg-gradient-to-r from-cyan-500/15 to-blue-600/15 text-cyan-300 shadow-sm"
                  : "border border-transparent text-slate-300 hover:bg-navy-800/70 hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active
                    ? "text-cyan-400"
                    : "text-slate-400 group-hover:text-cyan-300"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Active Workload Footer Info */}
      <div className="border-t border-navy-700/80 p-4">
        <div className="rounded-xl border border-navy-700 bg-navy-950/70 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Active Workload
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-slate-200">
            {input.name}
          </div>
          <div className="mt-2">{renderDbBadge()}</div>
        </div>
        <div className="mt-3 text-center text-[10px] leading-relaxed text-slate-500">
          {PROJECT_META.institution}
          <br />
          {PROJECT_META.course}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-navy-700/80 bg-navy-900/90 backdrop-blur-md lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-navy-700 bg-navy-900">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile / Utility Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-navy-700/70 bg-navy-950/85 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-navy-700 bg-navy-900 p-2 text-slate-200 hover:border-cyan-500/40"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600">
                <Cloud className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-bold text-white">
                {PROJECT_META.name}
              </span>
            </div>
          </div>
          {renderDbBadge()}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
