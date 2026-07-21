"use client";

import { CartesianGrid, Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function DashboardTrend({ data }: { data: { date: string; revenue: number }[] }) {
  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#B0894F" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#B0894F" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1F3B2E08" vertical={false} />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 10, fill: "#26241F70", fontFamily: "Manrope" }} 
            tickLine={false} 
            axisLine={{ stroke: "#1F3B2E12" }} 
          />
          <YAxis 
            tick={{ fontSize: 10, fill: "#26241F70", fontFamily: "Manrope" }} 
            tickLine={false} 
            axisLine={false} 
            width={60} 
            tickFormatter={(value) => `₹${value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}`}
          />
          <Tooltip 
            contentStyle={{
              background: "#16281F",
              border: "1px solid #B0894F",
              borderRadius: "4px",
              fontFamily: "Manrope",
              fontSize: "12px",
              color: "#F6F1E7"
            }}
            formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Revenue"]} 
          />
          <Area 
            type="monotone" 
            dataKey="revenue" 
            stroke="#B0894F" 
            strokeWidth={2} 
            fillOpacity={1} 
            fill="url(#revenueGlow)" 
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
