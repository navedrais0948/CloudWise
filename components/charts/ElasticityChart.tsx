"use client";

import React from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type { ElasticitySimulationResult } from "@/types/cloudwise";

interface ElasticityChartProps {
  simulation: ElasticitySimulationResult;
  height?: number;
}

export function ElasticityChart({
  simulation,
  height = 360,
}: ElasticityChartProps) {
  const data = simulation.hourly.map((h) => ({
    label: h.label,
    Traffic: h.trafficRps,
    Required: h.requiredInstances,
    Actual: h.actualInstances,
    Fixed: h.fixedInstances,
    isBreach: h.isSlaBreach,
    deficit: h.deficitInstances,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 16, left: -4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E3158" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            interval={1}
            axisLine={{ stroke: "#1E3158" }}
          />
          <YAxis
            yAxisId="left"
            stroke="#22D3EE"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            label={{
              value: "Instances",
              angle: -90,
              position: "insideLeft",
              fill: "#94A3B8",
              fontSize: 11,
            }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            label={{
              value: "req/s",
              angle: 90,
              position: "insideRight",
              fill: "#64748B",
              fontSize: 11,
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0A1224",
              borderColor: "#1E3158",
              borderRadius: "12px",
              color: "#E2E8F0",
              fontSize: "12px",
            }}
            formatter={(value, name) => {
              const v = Number(value);
              if (name === "Traffic") return [`${v} req/s`, "Traffic Demand"];
              if (name === "Required") return [`${v} inst`, "Required Instances"];
              if (name === "Actual") return [`${v} inst`, "Actual (1-hr delay)"];
              if (name === "Fixed") return [`${v} inst`, "Fixed Peak Provision"];
              return [v, String(name)];
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar
            yAxisId="right"
            dataKey="Traffic"
            fill="rgba(59, 130, 246, 0.22)"
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="left"
            type="stepAfter"
            dataKey="Fixed"
            stroke="#F59E0B"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />
          <Line
            yAxisId="left"
            type="stepAfter"
            dataKey="Required"
            stroke="#22D3EE"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "#22D3EE" }}
          />
          <Line
            yAxisId="left"
            type="stepAfter"
            dataKey="Actual"
            stroke="#F43F5E"
            strokeWidth={2.5}
            dot={(props) => {
              const { cx, cy, payload, index } = props;
              if (cx == null || cy == null) return <g key={`empty-${index ?? 0}`} />;
              return (
                <circle
                  key={`dot-${payload.label}`}
                  cx={cx}
                  cy={cy}
                  r={payload.isBreach ? 5.5 : 3}
                  fill={payload.isBreach ? "#F43F5E" : "#10B981"}
                  stroke="#050B18"
                  strokeWidth={1.5}
                />
              );
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
