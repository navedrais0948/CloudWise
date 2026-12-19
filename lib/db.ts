import { neon } from "@neondatabase/serverless";
import crypto from "crypto";
import type {
  EstimationResult,
  SavedScenarioRecord,
  WorkloadInput,
  WorkloadTemplateId,
} from "@/types/cloudwise";

/**
 * Checks whether Neon PostgreSQL credentials are present on the server.
 * Never exposes the connection string to client code.
 */
export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return typeof url === "string" && url.trim().length > 0;
}

function getSql() {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "Neon PostgreSQL is not configured. Set DATABASE_URL in .env.local (or Vercel Environment Variables)."
    );
  }
  return neon(process.env.DATABASE_URL!);
}

let tableInitialized = false;

/** Ensures the `scenarios` table exists in Neon PostgreSQL. */
export async function ensureSchema(): Promise<void> {
  if (tableInitialized) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      template TEXT NOT NULL,
      input_json JSONB NOT NULL,
      result_json JSONB NOT NULL,
      recommended_service_model TEXT NOT NULL,
      recommended_deployment_model TEXT NOT NULL,
      lowest_cost_model TEXT NOT NULL,
      lowest_monthly_cost DOUBLE PRECISION NOT NULL,
      sla_breach_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
    ON scenarios (created_at DESC)
  `;
  tableInitialized = true;
}

interface ScenarioRow {
  id: string;
  name: string;
  template: string;
  input_json: WorkloadInput;
  result_json: EstimationResult;
  recommended_service_model: SavedScenarioRecord["recommendedServiceModel"];
  recommended_deployment_model: SavedScenarioRecord["recommendedDeploymentModel"];
  lowest_cost_model: string;
  lowest_monthly_cost: number;
  sla_breach_count: number;
  created_at: string | Date;
}

function mapRow(row: ScenarioRow): SavedScenarioRecord {
  return {
    id: row.id,
    name: row.name,
    template: row.template as WorkloadTemplateId,
    input:
      typeof row.input_json === "string"
        ? (JSON.parse(row.input_json) as WorkloadInput)
        : row.input_json,
    result:
      typeof row.result_json === "string"
        ? (JSON.parse(row.result_json) as EstimationResult)
        : row.result_json,
    recommendedServiceModel: row.recommended_service_model,
    recommendedDeploymentModel: row.recommended_deployment_model,
    lowestCostModel: row.lowest_cost_model,
    lowestMonthlyCost: Number(row.lowest_monthly_cost),
    slaBreachCount: Number(row.sla_breach_count),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

/** Tests live connectivity to Neon PostgreSQL. */
export async function checkDatabaseHealth(): Promise<
  "connected" | "not_configured" | "error"
> {
  if (!isDatabaseConfigured()) return "not_configured";
  try {
    const sql = getSql();
    await sql`SELECT 1`;
    return "connected";
  } catch {
    return "error";
  }
}

export async function listScenarios(): Promise<SavedScenarioRecord[]> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT
      id,
      name,
      template,
      input_json,
      result_json,
      recommended_service_model,
      recommended_deployment_model,
      lowest_cost_model,
      lowest_monthly_cost,
      sla_breach_count,
      created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT 100
  `) as ScenarioRow[];
  return rows.map(mapRow);
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT
      id,
      name,
      template,
      input_json,
      result_json,
      recommended_service_model,
      recommended_deployment_model,
      lowest_cost_model,
      lowest_monthly_cost,
      sla_breach_count,
      created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `) as ScenarioRow[];
  if (rows.length === 0) return null;
  return mapRow(rows[0]);
}

export async function saveScenario(
  input: WorkloadInput,
  result: EstimationResult
): Promise<SavedScenarioRecord> {
  await ensureSchema();
  const sql = getSql();
  const id = crypto.randomUUID();
  const rows = (await sql`
    INSERT INTO scenarios (
      id,
      name,
      template,
      input_json,
      result_json,
      recommended_service_model,
      recommended_deployment_model,
      lowest_cost_model,
      lowest_monthly_cost,
      sla_breach_count
    ) VALUES (
      ${id},
      ${input.name},
      ${input.template},
      ${JSON.stringify(input)}::jsonb,
      ${JSON.stringify(result)}::jsonb,
      ${result.recommendation.serviceModel},
      ${result.recommendation.deploymentModel},
      ${result.lowestFeasibleModel.label},
      ${result.lowestFeasibleModel.totalMonthlyCost},
      ${result.elasticity.slaBreachCount}
    )
    RETURNING
      id,
      name,
      template,
      input_json,
      result_json,
      recommended_service_model,
      recommended_deployment_model,
      lowest_cost_model,
      lowest_monthly_cost,
      sla_breach_count,
      created_at
  `) as ScenarioRow[];
  return mapRow(rows[0]);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM scenarios
    WHERE id = ${id}
    RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}
