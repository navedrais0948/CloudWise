import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { PROJECT_META, SYSTEM_CONFIG } from "@/config/cloudwise";
import { formatDateTime, formatPct } from "@/lib/format";
import type { EstimationResult } from "@/types/cloudwise";

function inrPlain(n: number): string {
  return `INR ${Math.round(n).toLocaleString("en-IN")}`;
}

/**
 * Generates and downloads a formatted CloudWise PDF report for a scenario.
 */
export function exportScenarioToPdf(result: EstimationResult): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(10, 18, 36);
  doc.rect(0, 0, pageWidth, 34, "F");
  doc.setTextColor(34, 211, 238);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(PROJECT_META.name, 14, 14);
  doc.setTextColor(226, 232, 240);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(PROJECT_META.fullName, 14, 21);
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${PROJECT_META.institution} | ${PROJECT_META.course} | Generated: ${formatDateTime(result.generatedAt)}`,
    14,
    28
  );

  // Scenario Overview
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(`Scenario: ${result.input.name}`, 14, 45);

  autoTable(doc, {
    startY: 49,
    theme: "grid",
    headStyles: { fillColor: [15, 26, 50], textColor: [34, 211, 238] },
    styles: { fontSize: 9 },
    head: [["Parameter", "Value", "Parameter", "Value"]],
    body: [
      [
        "Template",
        result.input.template,
        "Expected Users",
        result.input.users.toLocaleString("en-IN"),
      ],
      [
        "Peak / Avg Traffic",
        `${result.workloadMetrics.peakRps} / ${result.workloadMetrics.avgRps} req/s`,
        "Peak-to-Avg Ratio",
        `${result.workloadMetrics.peakToAvgRatio}x`,
      ],
      [
        "Storage Required",
        `${result.input.storageGb} GB`,
        "Data Transfer Out",
        `${result.input.dataTransferGb} GB/mo`,
      ],
      [
        "OS-Level Control",
        result.input.osLevelControl ? "Required" : "Not Required",
        "Campus Data Only",
        result.input.dataMustStayOnCampus ? "Yes" : "No",
      ],
    ],
  });

  // Recommendation Section
  let cursorY = (doc as unknown as { lastAutoTable: { finalY: number } })
    .lastAutoTable.finalY + 9;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Recommendation: ${result.recommendation.headline}`,
    14,
    cursorY
  );
  cursorY += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  for (const reason of result.recommendation.reasons) {
    const lines = doc.splitTextToSize(`• ${reason}`, pageWidth - 28);
    doc.text(lines, 14, cursorY);
    cursorY += lines.length * 4.5 + 1.5;
  }

  // Monthly Cost Comparison Table
  cursorY += 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("Monthly Cost Comparison (30 days / 720 hours)", 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 4,
    theme: "striped",
    headStyles: { fillColor: [15, 26, 50], textColor: [34, 211, 238] },
    styles: { fontSize: 8.5 },
    head: [["Option", "Compute", "Storage", "Egress", "Total / Month", "Status"]],
    body: result.costModels.map((m) => [
      m.label,
      inrPlain(m.computeCost),
      inrPlain(m.storageCost),
      inrPlain(m.dataTransferCost),
      inrPlain(m.totalMonthlyCost),
      m.isLowestFeasible
        ? "Lowest Feasible"
        : m.feasible
          ? "Feasible"
          : "Not Feasible",
    ]),
  });

  // Mixed Reserved + On-Demand Bonus Plan
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } })
    .lastAutoTable.finalY + 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Bonus: Mixed Reserved + On-Demand Plan", 14, cursorY);
  cursorY += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const mixedLines = doc.splitTextToSize(
    `${result.mixedPlan.description} Total: ${inrPlain(result.mixedPlan.totalMonthlyCost)}/mo (Saves ${inrPlain(result.mixedPlan.savingsVsOnDemand)} vs pure On-demand IaaS).`,
    pageWidth - 28
  );
  doc.text(mixedLines, 14, cursorY);
  cursorY += mixedLines.length * 4.5 + 4;

  // Elasticity Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(
    `Elasticity Simulation (${result.elasticity.tierLabel} | ${SYSTEM_CONFIG.scaleUpDelayHours}-hr Scale-up Delay)`,
    14,
    cursorY
  );

  autoTable(doc, {
    startY: cursorY + 4,
    theme: "grid",
    headStyles: { fillColor: [15, 26, 50], textColor: [34, 211, 238] },
    styles: { fontSize: 8.5 },
    head: [
      [
        "Fixed Peak Instances",
        "Fixed Monthly Cost",
        "Dynamic Monthly Cost",
        "Waste %",
        "Monthly Savings",
        "SLA Breach Hours",
      ],
    ],
    body: [
      [
        String(result.elasticity.fixedInstances),
        inrPlain(result.elasticity.fixedMonthlyCost),
        inrPlain(result.elasticity.dynamicMonthlyCost),
        formatPct(result.elasticity.overProvisioningWastePct),
        inrPlain(result.elasticity.moneySavedMonthly),
        `${result.elasticity.slaBreachCount} / 24 hrs`,
      ],
    ],
  });

  // SLA Breach Hours Detail
  if (result.elasticity.slaBreachHours.length > 0) {
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } })
      .lastAutoTable.finalY + 7;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("SLA Breach Hours (Due to 1-Hour Scale-up Delay)", 14, cursorY);

    autoTable(doc, {
      startY: cursorY + 3,
      theme: "striped",
      headStyles: { fillColor: [127, 29, 29], textColor: [255, 255, 255] },
      styles: { fontSize: 8 },
      head: [["Hour", "Traffic", "Required", "Actual", "Deficit", "Shortfall"]],
      body: result.elasticity.slaBreachHours.map((b) => [
        b.label,
        `${b.trafficRps} req/s`,
        String(b.requiredInstances),
        String(b.actualInstances),
        `${b.deficitInstances} inst`,
        `${b.shortfallRps} req/s`,
      ]),
    });
  }

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated by CloudWise | Target Utilization: ${SYSTEM_CONFIG.targetUtilization * 100}% | Min Instances: ${SYSTEM_CONFIG.minInstances} | ABES Cloud Rate Card`,
    14,
    pageHeight - 8
  );

  const safeFileName = result.input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`cloudwise-${safeFileName || "scenario"}.pdf`);
}
