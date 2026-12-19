"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type {
  NameType,
  Payload,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";
import { formatINR, formatINRCompact } from "@/lib/format";
import type { CostModelBreakdown } from "@/types/cloudwise";

interface CostComparisonChartProps {
  models: CostModelBreakdown[];
  height?: number;
}

interface CostComparisonDatum {
  name: string;
  fullName: string;
  Compute: number;
  Storage: number;
  "Data Transfer": number;
  total: number;
  feasible: boolean;
}

export function CostComparisonChart({
  models,
  height = 320,
}: CostComparisonChartProps) {
  const data: CostComparisonDatum[] = models.map((m) => ({
    name: m.shortLabel,
    fullName: m.label,
    Compute: Math.round(m.computeCost),
    Storage: Math.round(m.storageCost),
    "Data Transfer": Math.round(m.dataTransferCost),
    total: Math.round(m.totalMonthlyCost),
    feasible: m.feasible,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E3158" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#94A3B8"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: "#1E3158" }}
          />
          <YAxis
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatINRCompact(Number(v))}
          />
          <Tooltip<ValueType, NameType>
            cursor={{ fill: "rgba(34, 211, 238, 0.06)" }}
            contentStyle={{
              backgroundColor: "#0A1224",
              borderColor: "#1E3158",
              borderRadius: "12px",
              color: "#E2E8F0",
              fontSize: "12px",
            }}
            formatter={(value, name) => [formatINR(Number(value)), String(name)]}
            labelFormatter={(
              label: React.ReactNode,
              payload: Array<Payload<ValueType, NameType>>
            ) => {
              const entry = payload?.[0]?.payload as
                | CostComparisonDatum
                | undefined;
              return entry?.fullName ?? label;
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            iconType="circle"
          />
          <Bar dataKey="Compute" stackId="a" fill="#06B6D4" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="a" fill="#3B82F6" radius={[0, 0, 0, 0]} />
          <Bar
            dataKey="Data Transfer"
            stackId="a"
            fill="#6366F1"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
