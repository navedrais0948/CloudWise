import type { WorkloadInput, WorkloadTemplateId } from "@/types/cloudwise";

export interface WorkloadTemplate {
  id: WorkloadTemplateId;
  label: string;
  shortDesc: string;
  patternNote: string;
  defaultUsers: number;
  defaultStorageGb: number;
  defaultDataTransferGb: number;
  defaultOsLevelControl: boolean;
  defaultDataMustStayOnCampus: boolean;
  hourlyTrafficRps: number[];
}

export const WORKLOAD_TEMPLATES: Record<WorkloadTemplateId, WorkloadTemplate> = {
  "college-erp": {
    id: "college-erp",
    label: "College ERP",
    shortDesc: "Academic portal, attendance & exam results with strong daytime peaks.",
    patternNote:
      "Quiet overnight (5–15 req/s), morning ramp at 08:00 (80 req/s), registration/class peak 10:00–13:00 (145–190 req/s), afternoon peak 14:00–16:00 (140–165 req/s), sharp evening drop.",
    defaultUsers: 2500,
    defaultStorageGb: 250,
    defaultDataTransferGb: 400,
    defaultOsLevelControl: false,
    defaultDataMustStayOnCampus: true,
    hourlyTrafficRps: [
      10, 8, 6, 5, 5, 8, 18, 42, 85, 130, 165, 190, 145, 95, 155, 165, 120, 75,
      50, 38, 28, 22, 16, 12,
    ],
  },
  "food-delivery": {
    id: "food-delivery",
    label: "Food Delivery",
    shortDesc: "Consumer ordering app with sharp lunch and dinner surges.",
    patternNote:
      "Low overnight (8–20 req/s), breakfast bump 08:00–09:00 (75–95 req/s), sharp lunch surge 12:00–14:00 (220–260 req/s), afternoon lull (70–90 req/s), heavy dinner peak 19:00–22:00 (250–320 req/s).",
    defaultUsers: 8000,
    defaultStorageGb: 500,
    defaultDataTransferGb: 1200,
    defaultOsLevelControl: false,
    defaultDataMustStayOnCampus: false,
    hourlyTrafficRps: [
      25, 15, 10, 8, 8, 12, 22, 48, 75, 95, 110, 165, 240, 260, 135, 80, 70, 95,
      180, 275, 320, 250, 130, 60,
    ],
  },
  "e-commerce": {
    id: "e-commerce",
    label: "E-commerce",
    shortDesc: "Online storefront with high baseline traffic and evening flash sales.",
    patternNote:
      "Moderate overnight baseline (40–65 req/s), steady daytime browsing (140–230 req/s), flash-sale evening peak 20:00–22:00 (360–420 req/s).",
    defaultUsers: 15000,
    defaultStorageGb: 1000,
    defaultDataTransferGb: 2500,
    defaultOsLevelControl: true,
    defaultDataMustStayOnCampus: false,
    hourlyTrafficRps: [
      65, 52, 45, 40, 42, 55, 80, 115, 145, 175, 195, 215, 230, 220, 205, 210,
      235, 265, 310, 360, 420, 380, 220, 110,
    ],
  },
  custom: {
    id: "custom",
    label: "Custom Workload",
    shortDesc: "Start from a clean baseline and customize every hour manually.",
    patternNote:
      "Balanced starter curve (30–110 req/s). Edit any of the 24 hourly fields to model your own application.",
    defaultUsers: 1000,
    defaultStorageGb: 100,
    defaultDataTransferGb: 200,
    defaultOsLevelControl: false,
    defaultDataMustStayOnCampus: false,
    hourlyTrafficRps: [
      30, 30, 30, 30, 35, 40, 50, 65, 80, 95, 105, 110, 105, 95, 100, 105, 95,
      85, 75, 65, 55, 45, 40, 35,
    ],
  },
};

export const WORKLOAD_TEMPLATE_LIST: WorkloadTemplate[] = [
  WORKLOAD_TEMPLATES["college-erp"],
  WORKLOAD_TEMPLATES["food-delivery"],
  WORKLOAD_TEMPLATES["e-commerce"],
  WORKLOAD_TEMPLATES["custom"],
];

export function createInputFromTemplate(
  templateId: WorkloadTemplateId,
  customName?: string
): WorkloadInput {
  const t = WORKLOAD_TEMPLATES[templateId];
  return {
    name: customName ?? (templateId === "custom" ? "My Custom App" : `${t.label} Platform`),
    users: t.defaultUsers,
    template: templateId,
    hourlyTrafficRps: [...t.hourlyTrafficRps],
    storageGb: t.defaultStorageGb,
    dataTransferGb: t.defaultDataTransferGb,
    osLevelControl: t.defaultOsLevelControl,
    dataMustStayOnCampus: t.defaultDataMustStayOnCampus,
  };
}

export const DEFAULT_WORKLOAD_INPUT: WorkloadInput =
  createInputFromTemplate("college-erp", "ABES College ERP Portal");
