import type {
  CostModelBreakdown,
  DeploymentModel,
  RecommendationResult,
  RuleDefinition,
  ServiceModel,
  WorkloadInput,
} from "@/types/cloudwise";

/**
 * Single source of truth for CloudWise deterministic recommendation rules.
 * Rendered directly on the "How We Decide" page so docs never drift from code.
 */
export const RECOMMENDATION_RULES: RuleDefinition[] = [
  // Service Model Rules (evaluated top to bottom; first match wins)
  {
    id: "S1",
    category: "service",
    priority: 1,
    title: "OS-Level Control Required",
    condition: "osLevelControl === true",
    outcome: "IaaS",
    rationale:
      "Only Infrastructure as a Service provides root/administrator OS access, custom kernel parameters, background daemons, and custom drivers.",
  },
  {
    id: "S2",
    category: "service",
    priority: 2,
    title: "High-Traffic Campus Residency Workload",
    condition: "dataMustStayOnCampus === true && peakRps >= 120",
    outcome: "IaaS",
    rationale:
      "When data must stay inside campus boundaries under significant peak load (≥ 120 req/s), virtualized Private IaaS gives full residency and VM scaling control.",
  },
  {
    id: "S3",
    category: "service",
    priority: 3,
    title: "Standard Cost-Effective Per-User App",
    condition:
      "!osLevelControl && !dataMustStayOnCampus && (users <= 250 || saasCost <= min(paasCost, onDemandIaasCost) × 1.15)",
    outcome: "SaaS",
    rationale:
      "For standard applications without OS customization or campus restrictions, SaaS minimizes operations overhead and delivers competitive predictable per-user billing.",
  },
  {
    id: "S4",
    category: "service",
    priority: 4,
    title: "Variable / Spiky Traffic Pattern",
    condition: "peakToAvgRatio >= 1.8",
    outcome: "PaaS",
    rationale:
      "Workloads whose peak request rate is ≥ 1.8× their daily average benefit strongly from managed PaaS auto-scaling without paying for idle peak VMs or managing OS patches.",
  },
  {
    id: "S5",
    category: "service",
    priority: 5,
    title: "Balanced Managed Runtime Default",
    condition: "All other workloads without OS-level control",
    outcome: "PaaS",
    rationale:
      "When no hard OS restriction or extreme SaaS cost advantage applies, PaaS offers the cleanest balance of deployment speed, elasticity, and cost efficiency.",
  },

  // Deployment Model Rules (evaluated top to bottom; first match wins)
  {
    id: "D1",
    category: "deployment",
    priority: 1,
    title: "Campus Residency with Burst Demand",
    condition:
      "dataMustStayOnCampus === true && (peakToAvgRatio >= 2.2 || peakRps > 280)",
    outcome: "Hybrid",
    rationale:
      "Sensitive institutional data stays on campus servers (Private cloud), while sudden traffic surges above single-server capacity (280 req/s @ 70% util) or sharp spikes burst safely to Public cloud.",
  },
  {
    id: "D2",
    category: "deployment",
    priority: 2,
    title: "Strict Campus Data Residency",
    condition: "dataMustStayOnCampus === true",
    outcome: "Private",
    rationale:
      "Data cannot leave campus premises and traffic peaks are manageable on dedicated campus hardware, making a dedicated Private cloud the safest fit.",
  },
  {
    id: "D3",
    category: "deployment",
    priority: 3,
    title: "Shared Higher-Education ERP Pattern",
    condition:
      "template === 'college-erp' && !osLevelControl && !dataMustStayOnCampus",
    outcome: "Community",
    rationale:
      "Academic ERP systems without strict single-campus isolation fit well into a Community cloud shared among partner colleges with aligned compliance and exam-calendar cycles.",
  },
  {
    id: "D4",
    category: "deployment",
    priority: 4,
    title: "Elastic Open Workload Default",
    condition: "No campus restriction and not a shared college-ERP template",
    outcome: "Public",
    rationale:
      "With no data residency barrier, Public cloud delivers maximum elasticity, pay-as-you-go billing, zero upfront server CapEx, and managed reliability.",
  },
];

function getRule(id: string): RuleDefinition {
  return RECOMMENDATION_RULES.find((r) => r.id === id)!;
}

/**
 * Deterministic, explainable rule engine recommending both a Service Model
 * (IaaS / PaaS / SaaS) and a Deployment Model (Public / Private / Hybrid / Community).
 */
export function runRecommendationEngine(
  input: WorkloadInput,
  costModels: CostModelBreakdown[]
): RecommendationResult {
  const peakRps = Math.max(...input.hourlyTrafficRps);
  const minRps = Math.min(...input.hourlyTrafficRps);
  const avgRps =
    input.hourlyTrafficRps.reduce((sum, v) => sum + v, 0) /
    input.hourlyTrafficRps.length;
  const peakToAvgRatio = avgRps > 0 ? Number((peakRps / avgRps).toFixed(2)) : 1;

  const costByKey = Object.fromEntries(costModels.map((m) => [m.key, m])) as Record<
    string,
    CostModelBreakdown
  >;

  const saasCost = costByKey["saas"].totalMonthlyCost;
  const paasCost = costByKey["paas"].totalMonthlyCost;
  const onDemandIaasCost = costByKey["on-demand-iaas"].totalMonthlyCost;
  const reservedIaasCost = costByKey["reserved-iaas"].totalMonthlyCost;

  // --- Evaluate Service Model ---
  let serviceRule: RuleDefinition;
  let serviceReason: string;

  if (input.osLevelControl) {
    serviceRule = getRule("S1");
    serviceReason =
      "You enabled OS-level control, which immediately rules out PaaS and SaaS because only IaaS grants root access, custom kernels, and OS-level packages.";
  } else if (input.dataMustStayOnCampus && peakRps >= 120) {
    serviceRule = getRule("S2");
    serviceReason = `Data must remain on campus and peak traffic reaches ${peakRps} req/s (≥ 120 req/s threshold), favoring virtualized Private IaaS VMs.`;
  } else if (
    !input.dataMustStayOnCampus &&
    (input.users <= 250 ||
      saasCost <= Math.min(paasCost, onDemandIaasCost) * 1.15)
  ) {
    serviceRule = getRule("S3");
    serviceReason =
      input.users <= 250
        ? `With only ${input.users.toLocaleString("en-IN")} expected users and no OS/campus restriction, SaaS delivers turnkey operations at low per-user cost.`
        : `SaaS monthly cost (₹${Math.round(saasCost).toLocaleString("en-IN")}) is within 15% of the lowest self-managed cloud option while eliminating server ops.`;
  } else if (peakToAvgRatio >= 1.8) {
    serviceRule = getRule("S4");
    serviceReason = `Your peak-to-average traffic ratio is ${peakToAvgRatio}× (≥ 1.8× threshold). PaaS auto-scales one instance at a time for spikes without OS management.`;
  } else {
    serviceRule = getRule("S5");
    serviceReason = `Without OS-level restrictions and with a steady peak-to-average ratio (${peakToAvgRatio}×), PaaS provides a fast, managed runtime with predictable scaling.`;
  }

  const serviceModel = serviceRule.outcome as ServiceModel;

  // --- Evaluate Deployment Model ---
  let deploymentRule: RuleDefinition;
  let deploymentReason: string;

  if (input.dataMustStayOnCampus && (peakToAvgRatio >= 2.2 || peakRps > 280)) {
    deploymentRule = getRule("D1");
    deploymentReason = `Campus residency is required, yet traffic has a high peak (${peakRps} req/s) or volatility (${peakToAvgRatio}×). Hybrid keeps core data on campus while bursting stateless load to Public cloud.`;
  } else if (input.dataMustStayOnCampus) {
    deploymentRule = getRule("D2");
    deploymentReason = `Campus residency is required and peak load (${peakRps} req/s) fits within a single on-campus server boundary (280 req/s @ 70% utilization), making Private cloud ideal.`;
  } else if (input.template === "college-erp") {
    deploymentRule = getRule("D3");
    deploymentReason =
      "College ERP workloads share common academic workflows and seasonal exam peaks, making a shared higher-education Community cloud a strong architectural match.";
  } else {
    deploymentRule = getRule("D4");
    deploymentReason =
      "No campus residency barrier was specified, so Public cloud maximizes elasticity, speed of provisioning, and pay-as-you-go savings.";
  }

  const deploymentModel = deploymentRule.outcome as DeploymentModel;

  // --- Build rich advantages, limitations, and alternatives ---
  const serviceDetails = getServiceDetails(serviceModel);
  const deploymentDetails = getDeploymentDetails(deploymentModel);

  const reasons = [serviceReason, deploymentReason];
  if (reservedIaasCost < onDemandIaasCost && peakToAvgRatio < 1.5) {
    reasons.push(
      `Because traffic is relatively steady (${peakToAvgRatio}× ratio), Reserved IaaS offers 40% lower compute rate than On-demand.`
    );
  }

  const alternatives: { option: string; whenToChoose: string }[] = [];
  if (serviceModel !== "IaaS") {
    alternatives.push({
      option: "IaaS (On-demand or Reserved)",
      whenToChoose:
        "Choose if you later need custom OS tuning, legacy runtime support, or want to use a Reserved + On-demand hybrid split for steady base load.",
    });
  }
  if (serviceModel !== "PaaS" && !input.osLevelControl) {
    alternatives.push({
      option: "PaaS (Managed Instances)",
      whenToChoose:
        "Choose if you want faster deployments without patching operating systems while retaining custom application code.",
    });
  }
  if (serviceModel !== "SaaS" && !input.osLevelControl && !input.dataMustStayOnCampus) {
    alternatives.push({
      option: "SaaS (Per-user Subscription)",
      whenToChoose:
        "Choose if a ready-made vendor product satisfies your workflow and user count stays small enough to beat compute billing.",
    });
  }
  if (deploymentModel !== "Public" && !input.dataMustStayOnCampus) {
    alternatives.push({
      option: "Public Cloud",
      whenToChoose:
        "Choose for immediate setup with zero institutional coordination or hardware procurement.",
    });
  } else if (deploymentModel === "Private") {
    alternatives.push({
      option: "Hybrid Cloud",
      whenToChoose:
        "Choose if future exam/admission traffic exceeds 280 req/s and you want cloud bursting without buying a second physical server.",
    });
  }

  return {
    serviceModel,
    deploymentModel,
    headline: `${serviceModel} on ${deploymentModel} Cloud`,
    triggeredRules: [serviceRule, deploymentRule],
    reasons,
    advantages: [...serviceDetails.advantages, ...deploymentDetails.advantages],
    limitations: [
      ...serviceDetails.limitations,
      ...deploymentDetails.limitations,
    ],
    alternatives,
    metrics: {
      peakRps,
      avgRps: Number(avgRps.toFixed(1)),
      minRps,
      peakToAvgRatio,
    },
  };
}

function getServiceDetails(model: ServiceModel) {
  switch (model) {
    case "IaaS":
      return {
        advantages: [
          "Full OS, kernel, networking, and custom software control.",
          "Granular choice of VM Small, Medium, or Large plus 40% Reserved discount option.",
        ],
        limitations: [
          "Team must manage OS patching, security updates, and scaling policies.",
          "Higher engineering effort than PaaS or SaaS.",
        ],
      };
    case "PaaS":
      return {
        advantages: [
          "Zero OS patching or VM management; focus strictly on application code.",
          "Cost-effective instance-by-instance scaling for variable daily workloads.",
        ],
        limitations: [
          "No root/OS-level access for low-level system dependencies.",
          "Subject to the 1-hour scale-up delay during sudden traffic surges.",
        ],
      };
    case "SaaS":
      return {
        advantages: [
          "Turnkey deployment with unlimited request capacity and zero ops burden.",
          "Predictable monthly cost directly tied to active user count.",
        ],
        limitations: [
          "No OS or infrastructure control; limited customization.",
          "Becomes expensive rapidly as user count grows into the thousands.",
        ],
      };
  }
}

function getDeploymentDetails(model: DeploymentModel) {
  switch (model) {
    case "Public":
      return {
        advantages: [
          "Zero upfront hardware CapEx and instant elastic capacity.",
        ],
        limitations: [
          "Data resides off-campus on shared multi-tenant cloud infrastructure.",
        ],
      };
    case "Private":
      return {
        advantages: [
          "Complete physical data residency, campus governance, and network isolation.",
        ],
        limitations: [
          "Upfront server investment (₹2,40,000/server) and manual hardware upkeep.",
        ],
      };
    case "Hybrid":
      return {
        advantages: [
          "Keeps sensitive records on campus while absorbing sudden peak bursts in Public cloud.",
        ],
        limitations: [
          "Higher architectural complexity for secure VPN/sync between campus and cloud.",
        ],
      };
    case "Community":
      return {
        advantages: [
          "Cost sharing and academic compliance tailored for peer institutions.",
        ],
        limitations: [
          "Requires multi-institution governance and standardized ERP workflows.",
        ],
      };
  }
}
