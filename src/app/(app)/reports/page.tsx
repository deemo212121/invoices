"use client";

import { useState } from "react";
import { getSettings, revenueStats, topProductsByRevenue, revenueByDay, revenueByMonth } from "@/lib/data";
import { money } from "@/lib/format";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { BarList } from "@/components/charts/BarList";
import { useLive } from "@/db/live";
import { TrendingUp } from "lucide-react";

type Period = "today" | "week" | "month" | "year" | "all";

const PERIODS: { key: Period; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
];

function getRange(period: Period): { from?: string; to?: string } {
  const now = new Date();
  if (period === "today") {
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (period === "week") {
    const start = new Date(now);
    const dow = start.getDay();
    start.setDate(start.getDate() - (dow === 0 ? 6 : dow - 1)); // Monday
    start.setHours(0, 0, 0, 0);
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (period === "year") {
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  return {}; // all time — no filter
}

function useMonthLabel() {
  return (monthStr: string) => {
    const [y, m] = monthStr.split("-");
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-PH", { month: "short", year: "2-digit" });
  };
}

export default function ReportsPage() {
  useLive();
  const [period, setPeriod] = useState<Period>("month");
  const s = getSettings();
  const fmt = (n: number) => money(n, s.currencySymbol);
  const monthLabel = useMonthLabel();

  const { from, to } = getRange(period);
  const stats = revenueStats(from, to);
  const avg = stats.count > 0 ? stats.total / stats.count : 0;
  const top = topProductsByRevenue(from, to, 10);

  // Chart data: daily for today/week/month, monthly for year/all
  const useDailyChart = period === "today" || period === "week" || period === "month";
  const chartData = useDailyChart
    ? (from && to
        ? revenueByDay(from, to).map((d) => ({
            key: d.day,
            label: new Date(`${d.day}T00:00:00`).toLocaleDateString("en-PH", {
              month: "short",
              day: "numeric",
              ...(period === "today" ? {} : {}),
            }),
            value: d.total,
            detail: `${d.orders} sale${d.orders === 1 ? "" : "s"}`,
          }))
        : [])
    : revenueByMonth(from, to).map((d) => ({
        key: d.month,
        label: monthLabel(d.month),
        value: d.total,
        detail: `${d.orders} sale${d.orders === 1 ? "" : "s"}`,
      }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Revenue</h1>
          <p className="text-sm text-zinc-500">Sales totals and top products for the selected period.</p>
        </div>
      </div>

      {/* Period selector */}
      <div className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              period === p.key
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total revenue" value={fmt(stats.total)} sub={`${stats.count} sale${stats.count === 1 ? "" : "s"}`} accent />
        <StatCard label="Number of sales" value={String(stats.count)} sub="transactions" />
        <StatCard label="Average sale" value={fmt(avg)} sub="per transaction" />
      </div>

      {/* Chart */}
      <section className="card">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="size-4 text-zinc-400" strokeWidth={1.75} />
          <h2 className="font-semibold tracking-tight">
            {useDailyChart ? "Daily revenue" : "Monthly revenue"}
          </h2>
        </div>
        {chartData.length === 0 || chartData.every((d) => d.value === 0) ? (
          <p className="py-12 text-center text-sm text-zinc-500">No sales in this period yet.</p>
        ) : (
          <ColumnChart
            ariaLabel="Revenue chart"
            currency={s.currencySymbol}
            data={chartData}
          />
        )}
      </section>

      {/* Top products */}
      <section className="card">
        <h2 className="mb-4 font-semibold tracking-tight">Top products by revenue</h2>
        <BarList
          rows={top.map((p) => ({
            key: p.name,
            label: p.name,
            value: p.revenue,
            sub: `${p.unitsSold} unit${p.unitsSold === 1 ? "" : "s"} sold`,
          }))}
          format={fmt}
          empty="No sales data for this period."
        />
      </section>
    </div>
  );
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className="card">
      <div className="text-sm font-medium text-zinc-500">{label}</div>
      <div className={`mt-3 text-3xl font-semibold tracking-tight tabular-nums ${accent ? "text-zinc-900" : ""}`}>
        {value}
      </div>
      <div className="mt-1 text-xs text-zinc-500">{sub}</div>
    </div>
  );
}
