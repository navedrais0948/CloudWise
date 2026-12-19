import {
  calculateBreakEvenAnalysis,
  calculateCostModels,
  calculateMixedReservedPlan,
} from "@/lib/costCalculator";
import { runAllElasticitySimulations } from "@/lib/elasticity";
import { runRecommendationEngine } from "@/lib/recommender";
import type { EstimationResult, WorkloadInput } from "@/types/cloudwise";

/**
 * Unified CloudWise estimation pipeline.
 * Used identically by POST /api/estimate, POST /api/scenarios, and SSR fallback previews.
 */
export function runCloudWiseEstimate(input: WorkloadInput): EstimationResult {
  const {
    models,
    lowestFeasible,
    hourlyIaas,
    hourlyPaas,
    onPremiseServersRequired,
  } = calculateCostModels(input);

  const recommendation = runRecommendationEngine(input, models);
  const elasticityByTier = runAllElasticitySimulations(input.hourlyTrafficRps);

  // Default elasticity view follows PaaS if eligible, otherwise the optimal peak VM tier
  const peakRps = Math.max(...input.hourlyTrafficRps);
  const defaultElasticityTier = input.osLevelControl
    ? peakRps > 280
      ? "large"
      : peakRps > 140
        ? "medium"
        : "small"
    : "paas";
  const elasticity = elasticityByTier[defaultElasticityTier];

  const onDemandModel = models.find((m) => m.key === "on-demand-iaas")!;
  const reservedModel = models.find((m) => m.key === "reserved-iaas")!;
  const mixedPlan = calculateMixedReservedPlan(
    input,
    onDemandModel.totalMonthlyCost,
    reservedModel.totalMonthlyCost
  );

  const breakEven = calculateBreakEvenAnalysis(models, onPremiseServersRequired);

  const avgRps = Number(
    (
      input.hourlyTrafficRps.reduce((s, v) => s + v, 0) /
      input.hourlyTrafficRps.length
    ).toFixed(1)
  );
  const minRps = Math.min(...input.hourlyTrafficRps);
  const peakToAvgRatio = avgRps > 0 ? Number((peakRps / avgRps).toFixed(2)) : 1;
  const totalDailyRequests = Math.round(
    input.hourlyTrafficRps.reduce((s, rps) => s + rps * 3600, 0)
  );

  return {
    input,
    generatedAt: new Date().toISOString(),
    workloadMetrics: {
      peakRps,
      avgRps,
      minRps,
      peakToAvgRatio,
      totalDailyRequests,
      onPremiseServersRequired,
    },
    recommendation,
    costModels: models,
    lowestFeasibleModel: lowestFeasible,
    hourlyIaas,
    hourlyPaas,
    elasticity,
    elasticityByTier,
    mixedPlan,
    breakEven,
  };
}
