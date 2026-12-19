"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatHourLabel } from "@/lib/format";

interface TrafficPreviewChartProps {
  hourlyTrafficRps: number[];
  height?: number;
}

export function TrafficPreviewChart({
  hourlyTrafficRps,
  height = 240,
}: TrafficPreviewChartProps) {
  const data = hourlyTrafficRps.map((rps, hour) => ({
    hour: formatHourLabel(hour),
    rps,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
          <defs>
            <linearGradient id="trafficGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E3158" vertical={false} />
          <XAxis
            dataKey="hour"
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            interval={2}
            axisLine={{ stroke: "#1E3158" }}
          />
          <YAxis
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            unit=" "
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0A1224",
              borderColor: "#1E3158",
              borderRadius: "12px",
              color: "#E2E8F0",
              fontSize: "12px",
            }}
            formatter={(value) => [`${Number(value)} req/s`, "Traffic"]}
          />
          <Area
            type="monotone"
            dataKey="rps"
            stroke="#22D3EE"
            strokeWidth={2.5}
            fill="url(#trafficGrad)"
            activeDot={{ r: 5, fill: "#22D3EE" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
