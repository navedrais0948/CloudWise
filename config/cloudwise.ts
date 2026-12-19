/**
 * Central Configuration & ABES Cloud Rate Card for CloudWise.
 * Every calculation across the frontend, API routes, elasticity simulator,
 * and documentation page reads from this single source of truth.
 */

export const PROJECT_META = {
  name: "CloudWise",
  fullName: "CloudWise – Cloud Service Model and Cost Advisor",
  problemNumber: 2,
  course: "Fundamental Cloud Computing (25VA302)",
  institution: "ABES Engineering College",
  currency: "INR",
  currencySymbol: "₹",
} as const;

export const SYSTEM_CONFIG = {
  /** Target CPU/traffic utilization headroom (70%). */
  targetUtilization: 0.7,
  /** Never allow fewer than 1 running instance at any hour. */
  minInstances: 1,
  /** Time (in hours) before newly requested instances become active. */
  scaleUpDelayHours: 1,
  /** Standard billing month length in days. */
  billingDaysPerMonth: 30,
  /** Hours in one day. */
  hoursPerDay: 24,
  /** Standard billing month length in hours (30 * 24 = 720). */
  billingHoursPerMonth: 720,
} as const;

export type IaaSTierId = "small" | "medium" | "large";

export interface IaaSTier {
  id: IaaSTierId;
  name: string;
  vcpu: number;
  ramGb: number;
  capacityRps: number;
  hourlyRate: number;
}

/**
 * ABES Cloud Rate Card — exact fictional INR prices specified by the problem statement.
 * Do not modify these numbers unless the official rate card changes.
 */
export const ABES_RATE_CARD = {
  iaas: [
    {
      id: "small",
      name: "VM Small",
      vcpu: 2,
      ramGb: 4,
      capacityRps: 100,
      hourlyRate: 4,
    },
    {
      id: "medium",
      name: "VM Medium",
      vcpu: 4,
      ramGb: 8,
      capacityRps: 200,
      hourlyRate: 8,
    },
    {
      id: "large",
      name: "VM Large",
      vcpu: 8,
      ramGb: 16,
      capacityRps: 400,
      hourlyRate: 16,
    },
  ] as readonly IaaSTier[],

  reservedIaas: {
    /** 40% discount on the hourly compute rate, billed for all 720 hours/month. */
    discountRate: 0.4,
    billedHoursPerMonth: SYSTEM_CONFIG.billingHoursPerMonth,
  },

  paas: {
    name: "PaaS Instance",
    hourlyRate: 6,
    capacityRps: 150,
  },

  saas: {
    name: "SaaS Subscription",
    monthlyRatePerUser: 150,
  },

  onPremise: {
    name: "On-Premise Server",
    oneTimeServerCost: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeep: 3000,
    /** Equivalent to VM Large capacity. */
    capacityRps: 400,
  },

  additionalCharges: {
    storagePerGbMonth: 2,
    dataTransferOutPerGb: 5,
  },
} as const;

export const EFFECTIVE_CAPACITY = {
  small: ABES_RATE_CARD.iaas[0].capacityRps * SYSTEM_CONFIG.targetUtilization, // 70 req/s
  medium: ABES_RATE_CARD.iaas[1].capacityRps * SYSTEM_CONFIG.targetUtilization, // 140 req/s
  large: ABES_RATE_CARD.iaas[2].capacityRps * SYSTEM_CONFIG.targetUtilization, // 280 req/s
  paas: ABES_RATE_CARD.paas.capacityRps * SYSTEM_CONFIG.targetUtilization, // 105 req/s
  onPremise:
    ABES_RATE_CARD.onPremise.capacityRps * SYSTEM_CONFIG.targetUtilization, // 280 req/s
} as const;

/**
 * Helper implementing the core CloudWise instance sizing formula:
 * instances = max(minInstances, ceil(rps / (capacity * targetUtilization)))
 */
export function calculateRequiredInstances(
  requestsPerSecond: number,
  instanceCapacityRps: number
): number {
  if (requestsPerSecond <= 0) {
    return SYSTEM_CONFIG.minInstances;
  }
  const effectiveCapacity = instanceCapacityRps * SYSTEM_CONFIG.targetUtilization;
  return Math.max(
    SYSTEM_CONFIG.minInstances,
    Math.ceil(requestsPerSecond / effectiveCapacity)
  );
}
