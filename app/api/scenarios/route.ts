import { NextResponse } from "next/server";
import {
  isDatabaseConfigured,
  listScenarios,
  saveScenario,
} from "@/lib/db";
import { runCloudWiseEstimate } from "@/lib/estimator";
import { workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const NOT_CONFIGURED_MESSAGE =
  "Neon PostgreSQL is not connected. Add DATABASE_URL to your .env.local file (or Vercel Environment Variables) and restart the server to save and load cloud scenarios.";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        scenarios: [],
        error: NOT_CONFIGURED_MESSAGE,
      },
      { status: 503 }
    );
  }

  try {
    const scenarios = await listScenarios();
    return NextResponse.json(
      { configured: true, scenarios },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/scenarios error:", error);
    return NextResponse.json(
      {
        configured: true,
        scenarios: [],
        error:
          "Failed to query Neon PostgreSQL. Verify DATABASE_URL and network access.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error: NOT_CONFIGURED_MESSAGE,
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { configured: true, error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const rawInput =
    typeof body === "object" && body !== null && "input" in body
      ? (body as { input?: unknown }).input ?? body
      : body;
  const parsed = workloadInputSchema.safeParse(rawInput);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid workload input.",
        details: parsed.error.flatten().fieldErrors,
        formErrors: parsed.error.flatten().formErrors,
      },
      { status: 400 }
    );
  }

  try {
    // Recompute deterministically on the server so persisted math cannot be tampered with.
    const result = runCloudWiseEstimate(parsed.data);
    const scenario = await saveScenario(parsed.data, result);

    return NextResponse.json(
      {
        configured: true,
        scenario,
        shareUrl: `/scenario/${scenario.id}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/scenarios error:", error);
    return NextResponse.json(
      {
        configured: true,
        error: "Failed to save scenario to Neon PostgreSQL.",
      },
      { status: 500 }
    );
  }
}
