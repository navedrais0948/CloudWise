import { NextResponse } from "next/server";
import { PROJECT_META } from "@/config/cloudwise";

export const dynamic = "force-dynamic";

export async function GET() {
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
    process.env.GIT_COMMIT ||
    "local";

  return NextResponse.json(
    {
      status: "ok",
      project: PROJECT_META.name,
      problem: PROJECT_META.problemNumber,
      roll_no: "2500320100757",
      commit,
    },
    { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
