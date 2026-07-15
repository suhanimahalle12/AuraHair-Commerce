"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function DashboardTrend({ data }: { data: { date: string; revenue: number }[] }) {
  return (
    <div style={{ width: "100%", height: 240 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid stroke="#1F3B2E15" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={{ stroke: "#1F3B2E25" }} />
          <YAxis tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} width={70} />
          <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Revenue"]} />
          <Line type="monotone" dataKey="revenue" stroke="#B0894F" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
