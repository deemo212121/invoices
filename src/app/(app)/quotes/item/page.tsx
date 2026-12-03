"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { getQuote } from "@/lib/data";
import { money, dateTime } from "@/lib/format";
import { cancelQuote } from "@/app/actions/quotes";
import { useLive } from "@/db/live";
import { ChevronLeft, Share2, ShoppingCart, XCircle } from "lucide-react";
import { Missing } from "@/components/ui";

const STATUS_LABEL: Record<string, string> = { open: "Open", converted: "Converted", cancelled: "Cancelled" };
const STATUS_STYLE: Record<string, string> = {
  open: "bg-amber-50 text-amber-700 ring-amber-600/15",
  converted: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  cancelled: "bg-zinc-100 text-zinc-500 ring-zinc-500/10",
};

export default function QuoteItemPage() {
  useLive();
  const sp = useSearchParams();
  const router = useRouter();
  const [pending, start] = useTransition();
  const data = getQuote(Number(sp.get("id")));
  if (!data) return <Missing what="quote" back={{ href: "/quotes", label: "Quotes" }} />;
  const { quote: q, items, customer, business: b } = data;
  const fmt = (n: number) => money(n, b.currencySymbol);

  function buildShareText() {
    const lines = [
      `📋 Order Summary — ${q.quoteNumber}`,
      `📅 ${new Date(q.createdAt).toLocaleDateString()}`,
      "",
      ...(q.buyerName ? [`Customer: ${q.buyerName}`] : []),
      ...(q.buyerPhone ? [`Phone: ${q.buyerPhone}`] : []),
      "",
      "Items:",
      ...items.map((i) => `  ${i.name} × ${i.quantity}  ${fmt(i.lineTotal)}`),
      "",
      ...(q.discount > 0 ? [`Subtotal: ${fmt(q.subtotal)}`, `Discount: −${fmt(q.discount)}`] : []),
      `Total: ${fmt(q.total)}`,
      "",
      ...(q.note ? [`Note: ${q.note}`, ""] : []),
      `From: ${b.businessName}`,
    ];
    return lines.join("\n");
  }

  async function share() {
    const text = buildShareText();
    if (navigator.share) {
      try {
        await navigator.share({ title: `Order Summary ${q.quoteNumber}`, text });
      } catch {}
    } else {
      await navigator.clipboard.writeText(text);
      alert("Order summary copied to clipboard!");
    }
  }

  function doCancel() {
    if (!confirm("Cancel this quote?")) return;
    start(async () => {
      await cancelQuote(q.id);
      router.push("/quotes");
    });
  }

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-2">
        <Link href="/quotes" className="mr-auto inline-flex items-center gap-0.5 text-sm text-zinc-500 hover:text-zinc-900">
          <ChevronLeft className="size-4" /> Quotes
        </Link>
        {q.status === "open" && (
          <>
            <button onClick={share} className="btn-secondary">
              <Share2 className="size-4" /> Share
            </button>
            <Link href={`/pos?fromQuote=${q.id}`} className="btn">
              <ShoppingCart className="size-4" /> Start sale
            </Link>
          </>
        )}
      </div>

      <div className="mx-auto max-w-2xl space-y-4">
        <div className="card space-y-4">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-lg font-bold">{q.quoteNumber}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[q.status]}`}>
                  {STATUS_LABEL[q.status]}
                </span>
              </div>
              <div className="mt-1 text-sm text-zinc-500">{dateTime(q.createdAt)}</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-semibold tabular-nums">{fmt(q.total)}</div>
              {q.discount > 0 && <div className="text-xs text-zinc-400">Subtotal {fmt(q.subtotal)} · Discount −{fmt(q.discount)}</div>}
            </div>
          </div>

          {/* Customer */}
          {(customer || q.buyerName || q.buyerPhone) && (
            <div className="text-sm">
              <div className="font-medium">{customer?.name || q.buyerName || "Walk-in"}</div>
              {q.buyerPhone && <div className="text-zinc-500">{q.buyerPhone}</div>}
              {customer?.phone && !q.buyerPhone && <div className="text-zinc-500">{customer.phone}</div>}
            </div>
          )}

          {/* Items */}
          <div className="divide-y divide-zinc-100">
            {items.map((item) => (
              <div key={item.id} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium truncate">{item.name}</div>
                  <div className="text-xs text-zinc-400">{fmt(item.unitPrice)} × {item.quantity}</div>
                </div>
                <div className="shrink-0 font-semibold tabular-nums">{fmt(item.lineTotal)}</div>
              </div>
            ))}
          </div>

          {/* Note */}
          {q.note && (
            <div className="rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
              <span className="font-medium">Note: </span>{q.note}
            </div>
          )}

          {/* Cancel */}
          {q.status === "open" && (
            <div className="border-t border-zinc-100 pt-4">
              <button
                onClick={doCancel}
                disabled={pending}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
              >
                <XCircle className="size-4" /> Cancel quote
              </button>
            </div>
          )}
        </div>

        {/* Converted hint */}
        {q.status === "converted" && (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            This quote was converted to a sale. Find it in <Link href="/invoices" className="underline">Invoices</Link>.
          </div>
        )}
      </div>
    </div>
  );
}
