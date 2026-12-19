import type { IaaSTierId } from "@/config/cloudwise";

export type WorkloadTemplateId =
  | "college-erp"
  | "food-delivery"
  | "e-commerce"
  | "custom";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export type CostModelKey =
  | "on-demand-iaas"
  | "reserved-iaas"
  | "paas"
  | "saas"
  | "on-premise";

export type ElasticityTierKey = "paas" | IaaSTierId;

export interface WorkloadInput {
  name: string;
  users: number;
  template: WorkloadTemplateId;
  /** Exactly 24 values representing average requests per second for hours 00..23. */
  hourlyTrafficRps: number[];
  storageGb: number;
  dataTransferGb: number;
  osLevelControl: boolean;
  dataMustStayOnCampus: boolean;
}

export interface HourlyIaasAllocation {
  hour: number;
  label: string;
  rps: number;
  tierId: IaaSTierId;
  tierName: string;
  instances: number;
  hourlyCost: number;
  effectiveCapacityRps: number;
  utilizationPct: number;
}

export interface HourlyPaasAllocation {
  hour: number;
  label: string;
  rps: number;
  instances: number;
  hourlyCost: number;
  effectiveCapacityRps: number;
  utilizationPct: number;
}

export interface CostModelBreakdown {
  key: CostModelKey;
  label: string;
  shortLabel: string;
  serviceCategory: string;
  computeCost: number;
  storageCost: number;
  dataTransferCost: number;
  totalMonthlyCost: number;
  feasible: boolean;
  feasibilityNote: string;
  isLowestFeasible: boolean;
  details: string[];
  assumptions: string[];
}

export interface MixedPlanResult {
  baseRpsCovered: number;
  reservedTierId: IaaSTierId;
  reservedTierName: string;
  reservedInstances: number;
  reservedMonthlyCompute: number;
  onDemandMonthlyPeakCompute: number;
  storageCost: number;
  dataTransferCost: number;
  totalMonthlyCost: number;
  savingsVsOnDemand: number;
  savingsVsReserved: number;
  savingsPctVsOnDemand: number;
  description: string;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulative: number;
  onDemandIaasCumulative: number;
  reservedIaasCumulative: number;
  paasCumulative: number;
  saasCumulative: number;
}

export interface BreakEvenAnalysis {
  points: BreakEvenPoint[];
  upfrontCapex: number;
  monthlyOnPremRecurring: number;
  breakEvenMonths: {
    onDemandIaas: number | null;
    reservedIaas: number | null;
    paas: number | null;
    saas: number | null;
  };
  summary: string;
}

export interface ElasticityHourPoint {
  hour: number;
  label: string;
  trafficRps: number;
  requiredInstances: number;
  actualInstances: number;
  fixedInstances: number;
  deficitInstances: number;
  isSlaBreach: boolean;
  serveableRpsAtTarget: number;
  rawCapacityRps: number;
  dynamicHourlyCost: number;
  fixedHourlyCost: number;
}

export interface SlaBreachHour {
  hour: number;
  label: string;
  trafficRps: number;
  requiredInstances: number;
  actualInstances: number;
  deficitInstances: number;
  serveableRpsAtTarget: number;
  shortfallRps: number;
  reason: string;
}

export interface ElasticitySimulationResult {
  tierKey: ElasticityTierKey;
  tierLabel: string;
  capacityRpsPerInstance: number;
  effectiveCapacityRpsPerInstance: number;
  hourlyRatePerInstance: number;
  scaleUpDelayHours: number;
  targetUtilizationPct: number;
  minInstances: number;
  peakRps: number;
  avgRps: number;
  fixedInstances: number;
  totalFixedInstanceHours: number;
  totalRequiredInstanceHours: number;
  totalActualInstanceHours: number;
  dynamicDailyCost: number;
  dynamicMonthlyCost: number;
  idealDynamicMonthlyCost: number;
  fixedDailyCost: number;
  fixedMonthlyCost: number;
  overProvisioningWastePct: number;
  moneySavedDaily: number;
  moneySavedMonthly: number;
  moneySavedPct: number;
  slaBreachCount: number;
  slaCompliancePct: number;
  slaBreachHours: SlaBreachHour[];
  hourly: ElasticityHourPoint[];
}

export interface RuleDefinition {
  id: string;
  category: "service" | "deployment";
  priority: number;
  title: string;
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  rationale: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  headline: string;
  triggeredRules: RuleDefinition[];
  reasons: string[];
  advantages: string[];
  limitations: string[];
  alternatives: {
    option: string;
    whenToChoose: string;
  }[];
  metrics: {
    peakRps: number;
    avgRps: number;
    minRps: number;
    peakToAvgRatio: number;
  };
}

export interface EstimationResult {
  input: WorkloadInput;
  generatedAt: string;
  workloadMetrics: {
    peakRps: number;
    avgRps: number;
    minRps: number;
    peakToAvgRatio: number;
    totalDailyRequests: number;
    onPremiseServersRequired: number;
  };
  recommendation: RecommendationResult;
  costModels: CostModelBreakdown[];
  lowestFeasibleModel: CostModelBreakdown;
  hourlyIaas: HourlyIaasAllocation[];
  hourlyPaas: HourlyPaasAllocation[];
  elasticity: ElasticitySimulationResult;
  elasticityByTier: Record<ElasticityTierKey, ElasticitySimulationResult>;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenAnalysis;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  template: WorkloadTemplateId;
  input: WorkloadInput;
  result: EstimationResult;
  recommendedServiceModel: ServiceModel;
  recommendedDeploymentModel: DeploymentModel;
  lowestCostModel: string;
  lowestMonthlyCost: number;
  slaBreachCount: number;
  createdAt: string;
}
