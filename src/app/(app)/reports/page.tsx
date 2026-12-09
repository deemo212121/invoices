"use client";

import { useState } from "react";
import { getSettings, revenueStats, topProductsByRevenue, revenueByDay, revenueByMonth, revenueByPaymentMethod, stockValueSummary, stockValueByProduct } from "@/lib/data";
import { money } from "@/lib/format";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { BarList } from "@/components/charts/BarList";
import { useLive } from "@/db/live";
import { Package, TrendingUp } from "lucide-react";
import Link from "next/link";
import { productHref } from "@/lib/links";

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
  const payMethods = revenueByPaymentMethod(from, to);

  // Stock value — always current, not period-filtered
  const sv = stockValueSummary();
  const svProducts = stockValueByProduct();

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
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Revenue & Stock Value</h1>
        <p className="text-sm text-zinc-500">Sales totals, top products, and current inventory worth.</p>
      </div>

      {/* Period selector */}
      <div className="flex flex-wrap gap-2" data-tour="reports-period">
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

      {/* Payment method breakdown */}
      {payMethods.length > 0 && (
        <section className="card">
          <h2 className="mb-4 font-semibold tracking-tight">Sales by payment method</h2>
          <div className="divide-y divide-zinc-100">
            {payMethods.map((m) => (
              <div key={m.method} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium">{m.method}</span>
                <div className="text-right">
                  <div className="font-semibold tabular-nums">{fmt(m.total)}</div>
                  <div className="text-xs text-zinc-400">{m.count} sale{m.count === 1 ? "" : "s"}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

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

      {/* ── Stock Value ── */}
      <div data-tour="reports-stock">
        <h2 className="mb-3 text-base font-semibold tracking-tight">Current Stock Value</h2>
        <p className="mb-4 text-sm text-zinc-500">How much your unsold inventory is worth right now — not affected by the period filter above.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Value at cost"
          value={fmt(sv.totalCost)}
          sub={`${sv.productCount} product${sv.productCount === 1 ? "" : "s"} · ${sv.totalUnits.toLocaleString()} units`}
        />
        <StatCard
          label="Value at selling price"
          value={fmt(sv.totalSell)}
          sub="Potential revenue if sold"
          accent
        />
        <StatCard
          label="Potential profit"
          value={fmt(sv.totalSell - sv.totalCost)}
          sub="Selling price minus cost"
        />
      </div>

      <section className="card overflow-hidden p-0">
        <div className="flex items-center gap-2 border-b border-zinc-100 px-5 py-4">
          <Package className="size-4 text-zinc-400" strokeWidth={1.75} />
          <h2 className="font-semibold tracking-tight">Stock value by product</h2>
        </div>
        {svProducts.length === 0 ? (
          <p className="py-12 text-center text-sm text-zinc-500">No products with stock.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right col-sm">Cost/unit</th>
                  <th className="text-right">Value at cost</th>
                  <th className="text-right col-sm">Sell/unit</th>
                  <th className="text-right">Value at sell</th>
                </tr>
              </thead>
              <tbody>
                {svProducts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={productHref(p.id)} className="hover:underline">
                        {p.name}
                      </Link>
                      <div className="text-xs text-zinc-400 font-mono">{p.sku}</div>
                    </td>
                    <td className="text-right tabular-nums">{p.quantity}</td>
                    <td className="text-right tabular-nums col-sm">{fmt(p.costPrice)}</td>
                    <td className="text-right tabular-nums font-medium">{fmt(p.costValue)}</td>
                    <td className="text-right tabular-nums col-sm">{fmt(p.sellingPrice)}</td>
                    <td className="text-right tabular-nums font-medium text-emerald-700">{fmt(p.sellValue)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-zinc-200 font-semibold">
                  <td colSpan={3}>Total</td>
                  <td className="text-right tabular-nums">{fmt(sv.totalCost)}</td>
                  <td />
                  <td className="text-right tabular-nums text-emerald-700">{fmt(sv.totalSell)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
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
