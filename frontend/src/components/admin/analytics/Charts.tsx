"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/**
 * Shared Recharts wrappers for the split Analytics pages (Revenue/Traffic/
 * Sales/Products/Customers) — same visual language as the original combined
 * Analytics dashboard (gold/forest palette, no axis clutter).
 */

const GOLD = "#B0894F";
const FOREST = "#1F3B2E";

/** Value formats a page can request — a plain string prop, never a function,
 *  since these components render inside Server Component pages and function
 *  props can't cross the server/client boundary. */
type ValueFormat = "number" | "currency";

function formatByType(value: number, format: ValueFormat): string {
  return format === "currency" ? `₹${value.toLocaleString("en-IN")}` : String(value);
}

export function DayTrendChart({
  data,
  color = GOLD,
  valueLabel,
  format = "number",
}: {
  data: { date: string; value: number }[];
  color?: string;
  valueLabel: string;
  format?: ValueFormat;
}) {
  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer>
        <LineChart data={data.map((d) => ({ date: d.date.slice(5), value: d.value }))}>
          <CartesianGrid stroke="#1F3B2E15" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={{ stroke: "#1F3B2E25" }} />
          <YAxis tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} width={60} allowDecimals={false} />
          <Tooltip formatter={(value) => [formatByType(Number(value), format), valueLabel]} />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RankBarChart({
  data,
  color = FOREST,
  format = "number",
}: {
  data: { name: string; value: number }[];
  color?: string;
  format?: ValueFormat;
}) {
  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 40 }}>
          <XAxis type="number" tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: "#26241F" }} tickLine={false} axisLine={false} />
          <Tooltip formatter={(value) => [formatByType(Number(value), format), ""]} />
          <Bar dataKey="value" fill={color} radius={[0, 2, 2, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ColumnBarChart({ data, color = GOLD }: { data: { label: string; value: number }[]; color?: string }) {
  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <BarChart data={data}>
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#26241F" }} tickLine={false} axisLine={{ stroke: "#1F3B2E25" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} width={30} />
          <Tooltip />
          <Bar dataKey="value" fill={color} radius={[2, 2, 0, 0]} barSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
