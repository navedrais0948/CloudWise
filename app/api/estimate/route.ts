import { NextResponse } from "next/server";
import { runCloudWiseEstimate } from "@/lib/estimator";
import { workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = workloadInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid workload input.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = runCloudWiseEstimate(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof SyntaxError
        ? "Request body must be valid JSON."
        : "Failed to calculate cloud estimate.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
