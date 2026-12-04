"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

export function ScoreTrendChart({ data }) {
  if (!data || data.length < 2) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-foreground-muted">
        Run more audits to see your score trend over time.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="date" tick={{ fontSize: 12, fill: "var(--foreground-muted)" }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "var(--foreground-muted)" }} />
        <Tooltip
          contentStyle={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            fontSize: 12,
          }}
        />
        <Line type="monotone" dataKey="overall" name="Overall" stroke="#3b5bfd" strokeWidth={2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="technical" name="Technical SEO" stroke="#7c3aed" strokeWidth={2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="performance" name="Performance" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
