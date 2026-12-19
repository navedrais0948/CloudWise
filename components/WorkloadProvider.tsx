"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { DEFAULT_WORKLOAD_INPUT, createInputFromTemplate } from "@/lib/templates";
import { runCloudWiseEstimate } from "@/lib/estimator";
import type {
  EstimationResult,
  WorkloadInput,
  WorkloadTemplateId,
} from "@/types/cloudwise";

interface WorkloadContextValue {
  input: WorkloadInput;
  result: EstimationResult;
  isEstimating: boolean;
  apiError: string | null;
  dbStatus: "checking" | "connected" | "not_configured" | "error";
  lastSavedId: string | null;
  setInputDirect: (next: WorkloadInput) => void;
  analyzeWorkload: (next: WorkloadInput) => Promise<EstimationResult | null>;
  applyTemplate: (templateId: WorkloadTemplateId) => Promise<void>;
  setLastSavedId: (id: string | null) => void;
  refreshDbStatus: () => Promise<void>;
}

const SESSION_KEY = "cloudwise_active_workload_v1";

const WorkloadContext = createContext<WorkloadContextValue | null>(null);

export function WorkloadProvider({ children }: { children: React.ReactNode }) {
  const [input, setInput] = useState<WorkloadInput>(DEFAULT_WORKLOAD_INPUT);
  const [result, setResult] = useState<EstimationResult>(() =>
    runCloudWiseEstimate(DEFAULT_WORKLOAD_INPUT)
  );
  const [isEstimating, setIsEstimating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [dbStatus, setDbStatus] = useState<
    "checking" | "connected" | "not_configured" | "error"
  >("checking");
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);

  const refreshDbStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) {
        setDbStatus("error");
        return;
      }
      const data = await res.json();
      if (data.database === "connected") setDbStatus("connected");
      else if (data.database === "not_configured") setDbStatus("not_configured");
      else setDbStatus("error");
    } catch {
      setDbStatus("error");
    }
  }, []);

  const analyzeWorkload = useCallback(
    async (next: WorkloadInput): Promise<EstimationResult | null> => {
      setIsEstimating(true);
      setApiError(null);
      try {
        const res = await fetch("/api/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        const data = await res.json();
        if (!res.ok) {
          setApiError(data.error || "Failed to evaluate workload via API.");
          return null;
        }
        setInput(next);
        setResult(data as EstimationResult);
        try {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota issues
        }
        return data as EstimationResult;
      } catch {
        setApiError("Could not reach /api/estimate. Check that the server is running.");
        return null;
      } finally {
        setIsEstimating(false);
      }
    },
    []
  );

  const applyTemplate = useCallback(
    async (templateId: WorkloadTemplateId) => {
      const next = createInputFromTemplate(templateId);
      setLastSavedId(null);
      await analyzeWorkload(next);
    },
    [analyzeWorkload]
  );

  // Restore active session draft (navigation convenience only; cloud saves use Neon DB)
  useEffect(() => {
    refreshDbStatus();
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as WorkloadInput;
        if (saved && Array.isArray(saved.hourlyTrafficRps) && saved.hourlyTrafficRps.length === 24) {
          setInput(saved);
          setResult(runCloudWiseEstimate(saved));
        }
      }
    } catch {
      // Ignore invalid session cache
    }
  }, [refreshDbStatus]);

  return (
    <WorkloadContext.Provider
      value={{
        input,
        result,
        isEstimating,
        apiError,
        dbStatus,
        lastSavedId,
        setInputDirect: setInput,
        analyzeWorkload,
        applyTemplate,
        setLastSavedId,
        refreshDbStatus,
      }}
    >
      {children}
    </WorkloadContext.Provider>
  );
}

export function useWorkload() {
  const ctx = useContext(WorkloadContext);
  if (!ctx) {
    throw new Error("useWorkload must be used within WorkloadProvider");
  }
  return ctx;
}
