"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from "recharts";

export function DeviceComparisonChart({ data }) {
  const hasData = data?.some((d) => d.mobile > 0 || d.desktop > 0);

  if (!hasData) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-foreground-muted">
        Run audits on mobile and desktop to compare performance.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "var(--foreground-muted)" }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "var(--foreground-muted)" }} />
        <Tooltip
          contentStyle={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="mobile" name="Mobile" fill="#3b5bfd" radius={[6, 6, 0, 0]} />
        <Bar dataKey="desktop" name="Desktop" fill="#7c3aed" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
