"use client";

import React from "react";
import { Database, ExternalLink, Terminal } from "lucide-react";

export function DatabaseSetupBanner({ message }: { message?: string }) {
  return (
    <div className="cw-card border-amber-500/40 bg-amber-500/5 p-6">
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
          <Database className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-amber-200">
            Neon PostgreSQL Not Connected
          </h3>
          <p className="mt-1 text-sm text-slate-300">
            {message ||
              "CloudWise never fakes persistence. To save, share, and compare scenarios in the cloud, connect a free Neon PostgreSQL database:"}
          </p>

          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-300">
            <li>
              Create a free project on{" "}
              <a
                href="https://neon.tech"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-cyan-400 hover:underline"
              >
                neon.tech
                <ExternalLink className="h-3 w-3" />
              </a>{" "}
              (no credit card required).
            </li>
            <li>
              Copy your pooled PostgreSQL connection string into a{" "}
              <code className="rounded bg-navy-950 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
                .env.local
              </code>{" "}
              file in the project root (or in Vercel → Project Settings →
              Environment Variables):
            </li>
          </ol>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-navy-700 bg-navy-950 p-3 font-mono text-xs text-cyan-200">
            <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <code className="break-all">
              DATABASE_URL=&quot;postgresql://USER:PASSWORD@HOST/neondb?sslmode=require&quot;
            </code>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Restart <code className="font-mono text-slate-300">npm run dev</code>{" "}
            after adding <code className="font-mono text-slate-300">DATABASE_URL</code>.
            The <code className="font-mono text-slate-300">scenarios</code> table is
            created automatically on the first request (SQL schema also available in{" "}
            <code className="font-mono text-slate-300">db/schema.sql</code>).
          </p>
        </div>
      </div>
    </div>
  );
}
