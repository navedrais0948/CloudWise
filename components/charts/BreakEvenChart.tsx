"use client";

import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatINR, formatINRCompact } from "@/lib/format";
import type { BreakEvenAnalysis } from "@/types/cloudwise";

interface BreakEvenChartProps {
  analysis: BreakEvenAnalysis;
  height?: number;
}

export function BreakEvenChart({
  analysis,
  height = 320,
}: BreakEvenChartProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={analysis.points}
          margin={{ top: 10, right: 16, left: 6, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1E3158" vertical={false} />
          <XAxis
            dataKey="month"
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: "#1E3158" }}
            tickFormatter={(m) => `M${m}`}
          />
          <YAxis
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatINRCompact(Number(v))}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0A1224",
              borderColor: "#1E3158",
              borderRadius: "12px",
              color: "#E2E8F0",
              fontSize: "12px",
            }}
            labelFormatter={(m) => `Month ${m}`}
            formatter={(value, name) => [formatINR(Number(value)), String(name)]}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="monotone"
            dataKey="onPremiseCumulative"
            name="On-premise (CapEx + Upkeep)"
            stroke="#F59E0B"
            strokeWidth={2.5}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="onDemandIaasCumulative"
            name="On-demand IaaS"
            stroke="#22D3EE"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="reservedIaasCumulative"
            name="Reserved IaaS"
            stroke="#3B82F6"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="paasCumulative"
            name="PaaS"
            stroke="#A855F7"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
