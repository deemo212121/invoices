"use client";

import Link from "next/link";
import { useLive } from "@/db/live";
import { listQuotes } from "@/lib/data";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/data";
import { ClipboardList, Plus } from "lucide-react";

const STATUS_LABEL: Record<string, string> = { open: "Open", converted: "Converted", cancelled: "Cancelled" };
const STATUS_STYLE: Record<string, string> = {
  open: "bg-amber-50 text-amber-700 ring-amber-600/15",
  converted: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  cancelled: "bg-zinc-100 text-zinc-500 ring-zinc-500/10",
};

export default function QuotesPage() {
  useLive();
  const { currencySymbol } = getSettings();
  const fmt = (n: number) => money(n, currencySymbol);
  const all = listQuotes();
  const open = all.filter((q) => q.status === "open");
  const others = all.filter((q) => q.status !== "open");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Quotes</h1>
          <p className="text-sm text-zinc-500">Order summaries to send to customers before confirming a sale.</p>
        </div>
        <Link href="/pos" className="btn">
          <Plus className="size-4" /> New quote
        </Link>
      </div>

      {all.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-16 text-center" data-tour="quotes-list">
          <ClipboardList className="size-10 text-zinc-300" strokeWidth={1.25} />
          <p className="font-medium">No quotes yet</p>
          <p className="text-sm text-zinc-500">
            In the Point of Sale, fill your cart then tap <strong>Save as Quote</strong> instead of charging.
          </p>
          <Link href="/pos" className="btn mt-2">Go to POS</Link>
        </div>
      ) : (
        <div className="space-y-6" data-tour="quotes-list">
          {open.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-zinc-500 uppercase tracking-wide">Open ({open.length})</h2>
              <QuoteList rows={open} fmt={fmt} />
            </section>
          )}
          {others.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-zinc-500 uppercase tracking-wide">History</h2>
              <QuoteList rows={others} fmt={fmt} />
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function QuoteList({ rows, fmt }: { rows: ReturnType<typeof listQuotes>; fmt: (n: number) => string }) {
  return (
    <div className="card divide-y divide-zinc-100 p-0 overflow-hidden">
      {rows.map((q) => (
        <Link
          key={q.id}
          href={`/quotes/item?id=${q.id}`}
          className="flex items-center gap-4 px-5 py-4 hover:bg-zinc-50 transition"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm font-semibold">{q.quoteNumber}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${STATUS_STYLE[q.status]}`}>
                {STATUS_LABEL[q.status]}
              </span>
            </div>
            <div className="mt-0.5 text-sm text-zinc-500 truncate">
              {q.customerName || q.buyerName || "Walk-in"} · {q.itemCount} item{q.itemCount === 1 ? "" : "s"}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-semibold tabular-nums">{fmt(q.total)}</div>
            <div className="text-xs text-zinc-400">{new Date(q.createdAt).toLocaleDateString()}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
