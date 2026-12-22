import { NextResponse } from "next/server";
import { runCloudWiseEstimate } from "@/lib/estimator";
import { workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = workloadInputSchema.safeParse(body);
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
    const result = runCloudWiseEstimate(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("POST /api/estimate error:", error);
    return NextResponse.json(
      { error: "Failed to calculate cloud estimate." },
      { status: 500 }
    );
  }
}
