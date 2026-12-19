import {
  ABES_RATE_CARD,
  SYSTEM_CONFIG,
  calculateRequiredInstances,
} from "@/config/cloudwise";
import { formatHourLabel } from "@/lib/format";
import type {
  ElasticityHourPoint,
  ElasticitySimulationResult,
  ElasticityTierKey,
  SlaBreachHour,
} from "@/types/cloudwise";

interface TierMeta {
  label: string;
  capacityRps: number;
  hourlyRate: number;
}

export function getElasticityTierMeta(tierKey: ElasticityTierKey): TierMeta {
  if (tierKey === "paas") {
    return {
      label: ABES_RATE_CARD.paas.name,
      capacityRps: ABES_RATE_CARD.paas.capacityRps,
      hourlyRate: ABES_RATE_CARD.paas.hourlyRate,
    };
  }
  const found =
    ABES_RATE_CARD.iaas.find((t) => t.id === tierKey) ?? ABES_RATE_CARD.iaas[0];
  return {
    label: found.name,
    capacityRps: found.capacityRps,
    hourlyRate: found.hourlyRate,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Runs a 24-hour elasticity simulation with the exact 1-hour scale-up delay.
 *
 * Delay rule:
 * - Hour 0 starts steady at required[0] (at least MIN_INSTANCES).
 * - For hour h >= 1:
 *   When demand rises, newly requested instances take `scaleUpDelayHours` (1 hr)
 *   to boot, so available capacity at hour h is capped at max(actual[h-1], required[h-1]).
 *   When demand falls, instances scale down immediately to required[h].
 */
export function runElasticitySimulation(
  hourlyTrafficRps: number[],
  tierKey: ElasticityTierKey = "paas"
): ElasticitySimulationResult {
  const meta = getElasticityTierMeta(tierKey);
  const effectiveCapPerInstance =
    meta.capacityRps * SYSTEM_CONFIG.targetUtilization;

  const required: number[] = hourlyTrafficRps.map((rps) =>
    calculateRequiredInstances(rps, meta.capacityRps)
  );
  const fixedInstances = Math.max(...required, SYSTEM_CONFIG.minInstances);

  const actual: number[] = new Array(24).fill(SYSTEM_CONFIG.minInstances);
  for (let h = 0; h < 24; h++) {
    if (h === 0) {
      actual[h] = required[0];
    } else {
      const readyCapacity = Math.max(actual[h - 1], required[h - 1]);
      actual[h] = Math.max(
        SYSTEM_CONFIG.minInstances,
        Math.min(required[h], readyCapacity)
      );
    }
  }

  const slaBreachHours: SlaBreachHour[] = [];
  const hourly: ElasticityHourPoint[] = [];

  for (let h = 0; h < 24; h++) {
    const trafficRps = hourlyTrafficRps[h];
    const req = required[h];
    const act = actual[h];
    const deficit = Math.max(0, req - act);
    const isSlaBreach = deficit > 0;
    const serveableRpsAtTarget = round2(act * effectiveCapPerInstance);
    const rawCapacityRps = act * meta.capacityRps;

    hourly.push({
      hour: h,
      label: formatHourLabel(h),
      trafficRps,
      requiredInstances: req,
      actualInstances: act,
      fixedInstances,
      deficitInstances: deficit,
      isSlaBreach,
      serveableRpsAtTarget,
      rawCapacityRps,
      dynamicHourlyCost: round2(act * meta.hourlyRate),
      fixedHourlyCost: round2(fixedInstances * meta.hourlyRate),
    });

    if (isSlaBreach) {
      slaBreachHours.push({
        hour: h,
        label: formatHourLabel(h),
        trafficRps,
        requiredInstances: req,
        actualInstances: act,
        deficitInstances: deficit,
        serveableRpsAtTarget,
        shortfallRps: round2(Math.max(0, trafficRps - serveableRpsAtTarget)),
        reason: `Traffic rose from ${hourlyTrafficRps[h - 1]} to ${trafficRps} req/s. ${deficit} newly requested instance(s) are still booting due to the ${SYSTEM_CONFIG.scaleUpDelayHours}-hour scale-up delay.`,
      });
    }
  }

  const totalFixedInstanceHours = fixedInstances * SYSTEM_CONFIG.hoursPerDay;
  const totalRequiredInstanceHours = required.reduce((s, v) => s + v, 0);
  const totalActualInstanceHours = actual.reduce((s, v) => s + v, 0);

  const dynamicDailyCost = round2(totalActualInstanceHours * meta.hourlyRate);
  const dynamicMonthlyCost = round2(
    dynamicDailyCost * SYSTEM_CONFIG.billingDaysPerMonth
  );
  const idealDynamicMonthlyCost = round2(
    totalRequiredInstanceHours *
      meta.hourlyRate *
      SYSTEM_CONFIG.billingDaysPerMonth
  );
  const fixedDailyCost = round2(totalFixedInstanceHours * meta.hourlyRate);
  const fixedMonthlyCost = round2(
    fixedDailyCost * SYSTEM_CONFIG.billingDaysPerMonth
  );

  const overProvisioningWastePct =
    totalFixedInstanceHours > 0
      ? round2(
          ((totalFixedInstanceHours - totalRequiredInstanceHours) /
            totalFixedInstanceHours) *
            100
        )
      : 0;

  const moneySavedDaily = round2(fixedDailyCost - dynamicDailyCost);
  const moneySavedMonthly = round2(fixedMonthlyCost - dynamicMonthlyCost);
  const moneySavedPct =
    fixedMonthlyCost > 0
      ? round2((moneySavedMonthly / fixedMonthlyCost) * 100)
      : 0;

  const peakRps = Math.max(...hourlyTrafficRps);
  const avgRps = round2(
    hourlyTrafficRps.reduce((s, v) => s + v, 0) / hourlyTrafficRps.length
  );

  return {
    tierKey,
    tierLabel: meta.label,
    capacityRpsPerInstance: meta.capacityRps,
    effectiveCapacityRpsPerInstance: effectiveCapPerInstance,
    hourlyRatePerInstance: meta.hourlyRate,
    scaleUpDelayHours: SYSTEM_CONFIG.scaleUpDelayHours,
    targetUtilizationPct: SYSTEM_CONFIG.targetUtilization * 100,
    minInstances: SYSTEM_CONFIG.minInstances,
    peakRps,
    avgRps,
    fixedInstances,
    totalFixedInstanceHours,
    totalRequiredInstanceHours,
    totalActualInstanceHours,
    dynamicDailyCost,
    dynamicMonthlyCost,
    idealDynamicMonthlyCost,
    fixedDailyCost,
    fixedMonthlyCost,
    overProvisioningWastePct,
    moneySavedDaily,
    moneySavedMonthly,
    moneySavedPct,
    slaBreachCount: slaBreachHours.length,
    slaCompliancePct: round2(((24 - slaBreachHours.length) / 24) * 100),
    slaBreachHours,
    hourly,
  };
}

/** Pre-computes simulations across all 4 elasticity tiers so users can switch instantaneously. */
export function runAllElasticitySimulations(
  hourlyTrafficRps: number[]
): Record<ElasticityTierKey, ElasticitySimulationResult> {
  return {
    paas: runElasticitySimulation(hourlyTrafficRps, "paas"),
    small: runElasticitySimulation(hourlyTrafficRps, "small"),
    medium: runElasticitySimulation(hourlyTrafficRps, "medium"),
    large: runElasticitySimulation(hourlyTrafficRps, "large"),
  };
}
