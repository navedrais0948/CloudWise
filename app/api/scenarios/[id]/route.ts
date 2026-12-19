import { NextResponse } from "next/server";
import {
  deleteScenarioById,
  getScenarioById,
  isDatabaseConfigured,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const NOT_CONFIGURED_MESSAGE =
  "Neon PostgreSQL is not connected. Add DATABASE_URL to your environment to access saved scenarios.";

export async function GET(
  _request: Request,
  context: { params: { id: string } }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { configured: false, error: NOT_CONFIGURED_MESSAGE },
      { status: 503 }
    );
  }

  const { id } = context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "Invalid scenario ID." }, { status: 400 });
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ configured: true, scenario }, { status: 200 });
  } catch (error) {
    console.error("GET /api/scenarios/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load scenario from Neon PostgreSQL." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { configured: false, error: NOT_CONFIGURED_MESSAGE },
      { status: 503 }
    );
  }

  const { id } = context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "Invalid scenario ID." }, { status: 400 });
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { configured: true, deleted: true, id },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE /api/scenarios/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete scenario from Neon PostgreSQL." },
      { status: 500 }
    );
  }
}
