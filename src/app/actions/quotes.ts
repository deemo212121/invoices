import { desc, eq, inArray, like } from "drizzle-orm";
import { db } from "@/db";
import { products, quoteItems, quotes } from "@/db/schema";
import { round2 } from "@/lib/format";

export type SaveQuoteInput = {
  items: { productId: number; quantity: number }[];
  customerId: number | null;
  buyerName: string;
  buyerPhone: string;
  note: string;
  discountAmount: number;
};

function nextQuoteNumber() {
  const prefix = `Q-${new Date().getFullYear()}-`;
  const last = db
    .select({ n: quotes.quoteNumber })
    .from(quotes)
    .where(like(quotes.quoteNumber, `${prefix}%`))
    .orderBy(desc(quotes.quoteNumber))
    .limit(1)
    .get();
  const seq = last ? Number(last.n.slice(prefix.length)) + 1 : 1;
  return prefix + String(seq).padStart(6, "0");
}

export async function saveQuote(
  input: SaveQuoteInput,
): Promise<{ ok: true; quoteId: number; quoteNumber: string } | { ok: false; error: string }> {
  try {
    const lines = input.items.filter((i) => i.quantity > 0);
    if (!lines.length) throw new Error("Cart is empty");

    const rows = db
      .select()
      .from(products)
      .where(inArray(products.id, lines.map((l) => l.productId)))
      .all();
    const byId = new Map(rows.map((r) => [r.id, r]));

    const priced = lines.map((l) => {
      const p = byId.get(l.productId);
      if (!p || p.archived) throw new Error("A product is no longer available");
      return { p, quantity: l.quantity, lineTotal: round2(p.sellingPrice * l.quantity) };
    });

    const subtotal = round2(priced.reduce((s, l) => s + l.lineTotal, 0));
    const discount = Math.min(round2(input.discountAmount), subtotal);
    const total = round2(subtotal - discount);

    const result = db.transaction((tx) => {
      const q = tx
        .insert(quotes)
        .values({
          quoteNumber: nextQuoteNumber(),
          customerId: input.customerId,
          buyerName: input.buyerName.trim(),
          buyerPhone: input.buyerPhone.trim(),
          note: input.note.trim(),
          subtotal,
          discount,
          total,
        })
        .returning({ id: quotes.id, quoteNumber: quotes.quoteNumber })
        .get();

      for (const { p, quantity, lineTotal } of priced) {
        tx.insert(quoteItems)
          .values({ quoteId: q.id, productId: p.id, name: p.name, sku: p.sku, quantity, unitPrice: p.sellingPrice, lineTotal })
          .run();
      }
      return q;
    });

    return { ok: true, quoteId: result.id, quoteNumber: result.quoteNumber };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function cancelQuote(id: number) {
  db.update(quotes).set({ status: "cancelled" }).where(eq(quotes.id, id)).run();
}

export async function markQuoteConverted(id: number) {
  db.update(quotes).set({ status: "converted" }).where(eq(quotes.id, id)).run();
}
