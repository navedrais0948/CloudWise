import { NextResponse } from "next/server";
import { PROJECT_META } from "@/config/cloudwise";
import { checkDatabaseHealth, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
    process.env.GIT_COMMIT ||
    "local";
  const database = await checkDatabaseHealth();

  return NextResponse.json(
    {
      status: "ok",
      project: PROJECT_META.name,
      problem: PROJECT_META.problemNumber,
      commit,
      database,
      databaseConfigured: isDatabaseConfigured(),
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
