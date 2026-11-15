import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import type { FormState } from "@/lib/form-state";
import { INVOICE_PAPERS, LABEL_FORMATS } from "@/lib/labels";
import { deleteFile, putFile, shrinkImage } from "@/lib/files";

const LOGO_POSITIONS = ["none", "top", "bottom"] as const;

async function saveLogo(file: File): Promise<string> {
  if (file.type && !file.type.startsWith("image/")) throw new Error("Choose a photo (JPG, PNG, WEBP or GIF).");
  if (file.size > 15 * 1024 * 1024) throw new Error("Logo must be 15 MB or smaller");
  const { data, type, ext } = await shrinkImage(file, 400);
  const name = `logo-${crypto.randomUUID()}${ext}`;
  putFile({ name, type, data });
  return name;
}

export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  if (!get("businessName")) return { error: "Business name is required" };

  const current = db.select().from(settings).where(eq(settings.id, 1)).get();
  let newLogoPath: string | undefined;

  try {
    const logoFile = fd.get("logo");
    if (logoFile instanceof File && logoFile.size > 0) {
      newLogoPath = await saveLogo(logoFile);
    }

    const removeLogo = fd.get("removeLogo") === "on";
    const logoPath = removeLogo ? null : newLogoPath !== undefined ? newLogoPath : undefined;

    db.update(settings)
      .set({
        businessName: get("businessName"),
        businessTagline: get("businessTagline"),
        address: get("address"),
        phone: get("phone"),
        email: get("email"),
        taxId: get("taxId"),
        vatRegistered: get("vatRegistered") === "1",
        currencySymbol: get("currencySymbol") || "₱",
        invoiceFooter: get("invoiceFooter"),
        hideTin: get("hideTin") === "1",
        hideNotValidNote: get("hideNotValidNote") === "1",
        ...(LOGO_POSITIONS.includes(get("logoPosition") as (typeof LOGO_POSITIONS)[number])
          ? { logoPosition: get("logoPosition") }
          : {}),
        ...(logoPath !== undefined ? { logoPath } : {}),
        ...(INVOICE_PAPERS.some((p) => p.id === get("invoicePaper")) ? { invoicePaper: get("invoicePaper") } : {}),
        ...(LABEL_FORMATS.some((f) => f.id === get("labelFormat")) ? { labelFormat: get("labelFormat") } : {}),
      })
      .where(eq(settings.id, 1))
      .run();

    if (removeLogo && current?.logoPath) deleteFile(current.logoPath);
    if (newLogoPath && current?.logoPath && !removeLogo) deleteFile(current.logoPath);
  } catch (e) {
    if (newLogoPath) deleteFile(newLogoPath);
    return { error: e instanceof Error ? e.message : String(e) };
  }

  return { ok: "Settings saved" };
}

/** Remembers the chosen invoice paper / label stock (used as the default next time). */
export async function savePrintPreference(key: "invoicePaper" | "labelFormat", value: string) {
  const allowed = key === "invoicePaper" ? INVOICE_PAPERS.map((p) => p.id as string) : LABEL_FORMATS.map((f) => f.id);
  if (!allowed.includes(value)) throw new Error("Unknown option");
  db.update(settings).set({ [key]: value }).where(eq(settings.id, 1)).run();
}
