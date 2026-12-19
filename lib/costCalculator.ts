import {
  ABES_RATE_CARD,
  SYSTEM_CONFIG,
  calculateRequiredInstances,
  type IaaSTier,
} from "@/config/cloudwise";
import { formatHourLabel, formatINR } from "@/lib/format";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostModelBreakdown,
  HourlyIaasAllocation,
  HourlyPaasAllocation,
  MixedPlanResult,
  WorkloadInput,
} from "@/types/cloudwise";

/**
 * Picks the lowest-cost IaaS tier + instance count capable of handling `rps`
 * at the configured target utilization (70%). Ties prefer larger VMs (fewer instances).
 */
export function selectOptimalIaasTier(rps: number): {
  tier: IaaSTier;
  instances: number;
  hourlyCost: number;
  effectiveCapacityRps: number;
} {
  let best: {
    tier: IaaSTier;
    instances: number;
    hourlyCost: number;
    effectiveCapacityRps: number;
  } | null = null;

  for (const tier of ABES_RATE_CARD.iaas) {
    const instances = calculateRequiredInstances(rps, tier.capacityRps);
    const hourlyCost = instances * tier.hourlyRate;
    const effectiveCapacityRps =
      instances * tier.capacityRps * SYSTEM_CONFIG.targetUtilization;

    if (
      !best ||
      hourlyCost < best.hourlyCost ||
      (hourlyCost === best.hourlyCost && instances < best.instances)
    ) {
      best = { tier, instances, hourlyCost, effectiveCapacityRps };
    }
  }

  return best!;
}

/** Computes hourly IaaS allocations for all 24 hours. */
export function calculateHourlyIaas(
  hourlyTrafficRps: number[]
): HourlyIaasAllocation[] {
  return hourlyTrafficRps.map((rps, hour) => {
    const opt = selectOptimalIaasTier(rps);
    const rawCapacity = opt.instances * opt.tier.capacityRps;
    const utilizationPct =
      rawCapacity > 0 ? Math.min(100, (rps / rawCapacity) * 100) : 0;

    return {
      hour,
      label: formatHourLabel(hour),
      rps,
      tierId: opt.tier.id,
      tierName: opt.tier.name,
      instances: opt.instances,
      hourlyCost: opt.hourlyCost,
      effectiveCapacityRps: opt.effectiveCapacityRps,
      utilizationPct: Number(utilizationPct.toFixed(1)),
    };
  });
}

/** Computes hourly PaaS allocations for all 24 hours (150 req/s capacity per instance). */
export function calculateHourlyPaas(
  hourlyTrafficRps: number[]
): HourlyPaasAllocation[] {
  return hourlyTrafficRps.map((rps, hour) => {
    const instances = calculateRequiredInstances(
      rps,
      ABES_RATE_CARD.paas.capacityRps
    );
    const hourlyCost = instances * ABES_RATE_CARD.paas.hourlyRate;
    const effectiveCapacityRps =
      instances *
      ABES_RATE_CARD.paas.capacityRps *
      SYSTEM_CONFIG.targetUtilization;
    const rawCapacity = instances * ABES_RATE_CARD.paas.capacityRps;
    const utilizationPct =
      rawCapacity > 0 ? Math.min(100, (rps / rawCapacity) * 100) : 0;

    return {
      hour,
      label: formatHourLabel(hour),
      rps,
      instances,
      hourlyCost,
      effectiveCapacityRps,
      utilizationPct: Number(utilizationPct.toFixed(1)),
    };
  });
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Calculates all five mandatory cost models consistently:
 * 1. On-demand IaaS
 * 2. Reserved IaaS (40% discount × 720 hours)
 * 3. PaaS
 * 4. SaaS
 * 5. On-premise
 */
export function calculateCostModels(input: WorkloadInput): {
  models: CostModelBreakdown[];
  lowestFeasible: CostModelBreakdown;
  hourlyIaas: HourlyIaasAllocation[];
  hourlyPaas: HourlyPaasAllocation[];
  onPremiseServersRequired: number;
} {
  const hourlyIaas = calculateHourlyIaas(input.hourlyTrafficRps);
  const hourlyPaas = calculateHourlyPaas(input.hourlyTrafficRps);

  const peakRps = Math.max(...input.hourlyTrafficRps);
  const storageCost = round2(
    input.storageGb * ABES_RATE_CARD.additionalCharges.storagePerGbMonth
  );
  const dataTransferCost = round2(
    input.dataTransferGb * ABES_RATE_CARD.additionalCharges.dataTransferOutPerGb
  );

  // 1. On-demand IaaS
  const onDemandDailyCompute = hourlyIaas.reduce(
    (sum, h) => sum + h.hourlyCost,
    0
  );
  const onDemandComputeCost = round2(
    onDemandDailyCompute * SYSTEM_CONFIG.billingDaysPerMonth
  );

  // 2. Reserved IaaS (sized for peak so traffic is always served, 40% discount, billed 720 hrs)
  const reservedPeakPlan = selectOptimalIaasTier(peakRps);
  const discountMultiplier = 1 - ABES_RATE_CARD.reservedIaas.discountRate;
  const reservedComputeCost = round2(
    reservedPeakPlan.hourlyCost *
      discountMultiplier *
      ABES_RATE_CARD.reservedIaas.billedHoursPerMonth
  );

  // 3. PaaS
  const paasDailyCompute = hourlyPaas.reduce((sum, h) => sum + h.hourlyCost, 0);
  const paasComputeCost = round2(
    paasDailyCompute * SYSTEM_CONFIG.billingDaysPerMonth
  );

  // 4. SaaS
  const saasComputeCost = round2(
    input.users * ABES_RATE_CARD.saas.monthlyRatePerUser
  );

  // 5. On-premise (equivalent to VM Large = 400 req/s capacity)
  const onPremiseServersRequired = calculateRequiredInstances(
    peakRps,
    ABES_RATE_CARD.onPremise.capacityRps
  );
  const singleServerAmortization =
    ABES_RATE_CARD.onPremise.oneTimeServerCost /
    ABES_RATE_CARD.onPremise.amortizationMonths;
  const totalAmortization = round2(
    singleServerAmortization * onPremiseServersRequired
  );
  const totalPowerAndUpkeep = round2(
    ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep * onPremiseServersRequired
  );
  const onPremiseMonthlyCompute = round2(
    totalAmortization + totalPowerAndUpkeep
  );

  const models: CostModelBreakdown[] = [
    {
      key: "on-demand-iaas",
      label: "On-demand IaaS",
      shortLabel: "On-demand",
      serviceCategory: "IaaS",
      computeCost: onDemandComputeCost,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: round2(
        onDemandComputeCost + storageCost + dataTransferCost
      ),
      feasible: true,
      feasibilityNote: input.dataMustStayOnCampus
        ? "Feasible via Private IaaS (check campus hardware rules)."
        : "Fully feasible with OS-level control and flexible hourly sizing.",
      isLowestFeasible: false,
      details: [
        `Daily compute: ${formatINR(onDemandDailyCompute)} × ${SYSTEM_CONFIG.billingDaysPerMonth} days`,
        "Optimal VM size (Small/Medium/Large) selected automatically per hour",
        `Minimum ${SYSTEM_CONFIG.minInstances} instance always running`,
      ],
      assumptions: [
        "Instant hourly tier right-sizing across VM Small, Medium, and Large.",
        `Storage billed at ₹${ABES_RATE_CARD.additionalCharges.storagePerGbMonth}/GB/month and egress at ₹${ABES_RATE_CARD.additionalCharges.dataTransferOutPerGb}/GB.`,
      ],
    },
    {
      key: "reserved-iaas",
      label: "Reserved IaaS",
      shortLabel: "Reserved",
      serviceCategory: "IaaS",
      computeCost: reservedComputeCost,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: round2(
        reservedComputeCost + storageCost + dataTransferCost
      ),
      feasible: true,
      feasibilityNote: "Feasible with 40% discount; best for steady 24/7 loads.",
      isLowestFeasible: false,
      details: [
        `Peak capacity plan: ${reservedPeakPlan.instances} × ${reservedPeakPlan.tier.name} (₹${reservedPeakPlan.hourlyCost}/hr before discount)`,
        `40% discount applied → ₹${(reservedPeakPlan.hourlyCost * discountMultiplier).toFixed(2)}/hr`,
        `Billed for all ${ABES_RATE_CARD.reservedIaas.billedHoursPerMonth} hours/month`,
      ],
      assumptions: [
        "Sized to handle peak hourly traffic continuously without scaling delays.",
        "Commit discount applies strictly to compute; storage and egress stay at standard rates.",
      ],
    },
    {
      key: "paas",
      label: "PaaS",
      shortLabel: "PaaS",
      serviceCategory: "PaaS",
      computeCost: paasComputeCost,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: round2(
        paasComputeCost + storageCost + dataTransferCost
      ),
      feasible: !input.osLevelControl,
      feasibilityNote: input.osLevelControl
        ? "Not feasible: OS-level root control is required."
        : "Feasible with managed scaling (150 req/s per instance).",
      isLowestFeasible: false,
      details: [
        `Rate: ₹${ABES_RATE_CARD.paas.hourlyRate}/hour per instance (150 req/s capacity)`,
        `Daily compute: ${formatINR(paasDailyCompute)} × ${SYSTEM_CONFIG.billingDaysPerMonth} days`,
        `Scales 1 instance at a time with ${SYSTEM_CONFIG.scaleUpDelayHours}-hr scale-up delay`,
      ],
      assumptions: [
        "Managed platform removes OS patching and VM tuning overhead.",
        "Note: Ideal hourly compute shown here; see Elasticity Simulator for 1-hr delay SLA impact.",
      ],
    },
    {
      key: "saas",
      label: "SaaS",
      shortLabel: "SaaS",
      serviceCategory: "SaaS",
      computeCost: saasComputeCost,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: round2(
        saasComputeCost + storageCost + dataTransferCost
      ),
      feasible: !input.osLevelControl && !input.dataMustStayOnCampus,
      feasibilityNote: input.osLevelControl
        ? "Not feasible: SaaS does not provide OS-level control."
        : input.dataMustStayOnCampus
          ? "Not feasible: data must remain on campus."
          : "Feasible with unlimited traffic capacity and zero server ops.",
      isLowestFeasible: false,
      details: [
        `${input.users.toLocaleString("en-IN")} users × ₹${ABES_RATE_CARD.saas.monthlyRatePerUser}/user/month`,
        "Unlimited request capacity included in subscription",
        "Zero infrastructure provisioning or scale-up delays",
      ],
      assumptions: [
        "Storage and data transfer out are added consistently using ABES rate card for apples-to-apples cloud comparison.",
        "Suitable only when standard off-the-shelf software meets workload requirements.",
      ],
    },
    {
      key: "on-premise",
      label: "On-premise",
      shortLabel: "On-prem",
      serviceCategory: "Private",
      computeCost: onPremiseMonthlyCompute,
      storageCost: 0,
      dataTransferCost: 0,
      totalMonthlyCost: onPremiseMonthlyCompute,
      feasible: true,
      feasibilityNote:
        onPremiseServersRequired > 1
          ? `Feasible with ${onPremiseServersRequired} physical servers to keep peak traffic ≤ 70% utilization.`
          : "Feasible with 1 physical server (equivalent to VM Large: 400 req/s).",
      isLowestFeasible: false,
      details: [
        `${onPremiseServersRequired} server(s) × ₹${ABES_RATE_CARD.onPremise.oneTimeServerCost.toLocaleString("en-IN")} ÷ ${ABES_RATE_CARD.onPremise.amortizationMonths} mo = ${formatINR(totalAmortization, true)}/mo`,
        `Power & upkeep: ${onPremiseServersRequired} × ₹${ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep.toLocaleString("en-IN")} = ${formatINR(totalPowerAndUpkeep)}/mo`,
        `Effective capacity per server: ${ABES_RATE_CARD.onPremise.capacityRps * SYSTEM_CONFIG.targetUtilization} req/s at 70% target`,
      ],
      assumptions: [
        "Basic local disk storage is bundled inside the ₹2,40,000 server hardware cost (₹0 incremental cloud storage fee).",
        "Campus LAN / institutional internet egress is excluded (₹0 metered cloud egress); external ISP/backup fees would raise real cost.",
        "Admin salary, cooling room CapEx, and hardware failure spares are not included in the simplified ABES rate card.",
      ],
    },
  ];

  const feasibleModels = models.filter((m) => m.feasible);
  const lowestFeasible = feasibleModels.reduce((min, m) =>
    m.totalMonthlyCost < min.totalMonthlyCost ? m : min
  );
  lowestFeasible.isLowestFeasible = true;

  return {
    models,
    lowestFeasible,
    hourlyIaas,
    hourlyPaas,
    onPremiseServersRequired,
  };
}

/**
 * BONUS: Optimal Mixed Reserved Base-load + On-demand Peak-load IaaS Plan.
 * Tests candidate reserved base capacities and selects the lowest total cost split.
 */
export function calculateMixedReservedPlan(
  input: WorkloadInput,
  onDemandTotalMonthly: number,
  reservedTotalMonthly: number
): MixedPlanResult {
  const storageCost = round2(
    input.storageGb * ABES_RATE_CARD.additionalCharges.storagePerGbMonth
  );
  const dataTransferCost = round2(
    input.dataTransferGb * ABES_RATE_CARD.additionalCharges.dataTransferOutPerGb
  );
  const discountMultiplier = 1 - ABES_RATE_CARD.reservedIaas.discountRate;

  const uniqueRps = Array.from(new Set(input.hourlyTrafficRps)).sort(
    (a, b) => a - b
  );

  // Build candidate reserved base configurations from each unique traffic level
  const candidates: {
    baseRpsCovered: number;
    tier: IaaSTier;
    instances: number;
  }[] = [];
  const seenKeys = new Set<string>();

  for (const rps of uniqueRps) {
    const opt = selectOptimalIaasTier(rps);
    const key = `${opt.tier.id}:${opt.instances}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      candidates.push({
        baseRpsCovered: opt.effectiveCapacityRps,
        tier: opt.tier,
        instances: opt.instances,
      });
    }
  }

  let best: MixedPlanResult | null = null;

  for (const cand of candidates) {
    const reservedHourly = cand.instances * cand.tier.hourlyRate * discountMultiplier;
    const reservedMonthlyCompute = round2(
      reservedHourly * ABES_RATE_CARD.reservedIaas.billedHoursPerMonth
    );

    let peakDailyOnDemand = 0;
    for (const rps of input.hourlyTrafficRps) {
      const excessRps = rps - cand.baseRpsCovered;
      if (excessRps > 0) {
        // Only spin up extra on-demand capacity for traffic above reserved base
        const burst = selectOptimalIaasTier(excessRps);
        peakDailyOnDemand += burst.hourlyCost;
      }
    }

    const onDemandMonthlyPeakCompute = round2(
      peakDailyOnDemand * SYSTEM_CONFIG.billingDaysPerMonth
    );
    const totalMonthlyCost = round2(
      reservedMonthlyCompute +
        onDemandMonthlyPeakCompute +
        storageCost +
        dataTransferCost
    );

    if (!best || totalMonthlyCost < best.totalMonthlyCost) {
      const savingsVsOnDemand = round2(onDemandTotalMonthly - totalMonthlyCost);
      const savingsVsReserved = round2(reservedTotalMonthly - totalMonthlyCost);
      best = {
        baseRpsCovered: Math.round(cand.baseRpsCovered),
        reservedTierId: cand.tier.id,
        reservedTierName: cand.tier.name,
        reservedInstances: cand.instances,
        reservedMonthlyCompute,
        onDemandMonthlyPeakCompute,
        storageCost,
        dataTransferCost,
        totalMonthlyCost,
        savingsVsOnDemand,
        savingsVsReserved,
        savingsPctVsOnDemand:
          onDemandTotalMonthly > 0
            ? round2((savingsVsOnDemand / onDemandTotalMonthly) * 100)
            : 0,
        description: `Reserve ${cand.instances} × ${cand.tier.name} (covers up to ${Math.round(cand.baseRpsCovered)} req/s 24/7 at 40% off) and burst above that with On-demand VMs.`,
      };
    }
  }

  return best!;
}

/**
 * BONUS: Cumulative Break-even Analysis (Months 0..48) comparing upfront
 * on-premise server CapEx + monthly power/upkeep against recurring cloud options.
 */
export function calculateBreakEvenAnalysis(
  models: CostModelBreakdown[],
  onPremiseServersRequired: number
): BreakEvenAnalysis {
  const byKey = Object.fromEntries(models.map((m) => [m.key, m])) as Record<
    string,
    CostModelBreakdown
  >;

  const upfrontCapex =
    ABES_RATE_CARD.onPremise.oneTimeServerCost * onPremiseServersRequired;
  const monthlyOnPremRecurring =
    ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep * onPremiseServersRequired;

  const onDemandMonthly = byKey["on-demand-iaas"].totalMonthlyCost;
  const reservedMonthly = byKey["reserved-iaas"].totalMonthlyCost;
  const paasMonthly = byKey["paas"].totalMonthlyCost;
  const saasMonthly = byKey["saas"].totalMonthlyCost;

  const months = [0, 3, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48];
  const points: BreakEvenPoint[] = months.map((month) => ({
    month,
    onPremiseCumulative: round2(upfrontCapex + monthlyOnPremRecurring * month),
    onDemandIaasCumulative: round2(onDemandMonthly * month),
    reservedIaasCumulative: round2(reservedMonthly * month),
    paasCumulative: round2(paasMonthly * month),
    saasCumulative: round2(saasMonthly * month),
  }));

  const findBreakEven = (cloudMonthly: number): number | null => {
    const monthlyDiff = cloudMonthly - monthlyOnPremRecurring;
    if (monthlyDiff <= 0) return null; // On-prem never breaks even
    return round2(upfrontCapex / monthlyDiff);
  };

  const beOnDemand = findBreakEven(onDemandMonthly);
  const beReserved = findBreakEven(reservedMonthly);
  const bePaas = findBreakEven(paasMonthly);
  const beSaas = findBreakEven(saasMonthly);

  const summaryParts: string[] = [];
  if (beOnDemand !== null) {
    summaryParts.push(
      `On-premise breaks even with On-demand IaaS at ~${beOnDemand.toFixed(1)} months.`
    );
  } else {
    summaryParts.push(
      "On-premise monthly upkeep exceeds On-demand IaaS, so On-premise never breaks even."
    );
  }
  if (bePaas !== null) {
    summaryParts.push(`Breaks even with PaaS at ~${bePaas.toFixed(1)} months.`);
  }

  return {
    points,
    upfrontCapex,
    monthlyOnPremRecurring,
    breakEvenMonths: {
      onDemandIaas: beOnDemand,
      reservedIaas: beReserved,
      paas: bePaas,
      saas: beSaas,
    },
    summary: summaryParts.join(" "),
  };
}
