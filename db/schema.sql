-- CloudWise Database Schema for Neon PostgreSQL (Free Tier)
-- Run this SQL in the Neon SQL Editor (optional — API routes also run this automatically).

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
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
