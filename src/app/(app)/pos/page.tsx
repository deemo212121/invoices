"use client";

import { useSearchParams } from "next/navigation";
import { getQuote, getSettings, listCustomers, listProducts } from "@/lib/data";
import { Pos } from "@/components/Pos";
import { useLive } from "@/db/live";

export default function PosPage() {
  useLive();
  const sp = useSearchParams();
  const s = getSettings();
  const products = listProducts().map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    category: p.category,
    price: p.sellingPrice,
    quantity: p.quantity,
    minStock: p.minStock,
    imagePath: p.imagePath,
    vatExempt: p.vatExempt,
    seniorEligible: p.seniorEligible,
  }));
  const customers = listCustomers().map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    address: c.address,
    tin: c.tin,
  }));

  // Load a saved quote into the cart if ?fromQuote=ID is present.
  const fromQuoteId = sp.get("fromQuote");
  let initialCart: Record<number, number> | undefined;
  let initialBuyerName: string | undefined;
  let initialBuyerPhone: string | undefined;
  if (fromQuoteId) {
    const qData = getQuote(Number(fromQuoteId));
    if (qData) {
      initialCart = Object.fromEntries(qData.items.map((i) => [i.productId, i.quantity]));
      initialBuyerName = qData.quote.buyerName || qData.customer?.name;
      initialBuyerPhone = qData.quote.buyerPhone || qData.customer?.phone;
    }
  }

  return (
    <Pos
      products={products}
      customers={customers}
      currency={s.currencySymbol}
      vatRegistered={s.vatRegistered}
      initialCart={initialCart}
      initialBuyerName={initialBuyerName}
      initialBuyerPhone={initialBuyerPhone}
      fromQuoteId={fromQuoteId ? Number(fromQuoteId) : undefined}
    />
  );
}
