"use client";

import { useActionState, useEffect, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { saveSettings } from "@/app/actions/settings";
import type { Settings } from "@/db/schema";
import { fileUrl } from "@/lib/files";
import { Field, FormMessage } from "./ui";
import { INVOICE_PAPERS, LABEL_FORMATS } from "@/lib/labels";

export function SettingsForm({ settings: s }: { settings: Settings }) {
  const [state, action, pending] = useActionState(saveSettings, {});
  const [vat, setVat] = useState(s.vatRegistered);
  const [hideTin, setHideTin] = useState(s.hideTin ?? false);
  const [hideNotValidNote, setHideNotValidNote] = useState(s.hideNotValidNote ?? false);
  const [logoPreview, setLogoPreview] = useState<string | null>(() => fileUrl(s.logoPath));
  const [logoRemoved, setLogoRemoved] = useState(false);

  useEffect(
    () => () => void (logoPreview?.startsWith("blob:") && logoPreview !== fileUrl(s.logoPath) && URL.revokeObjectURL(logoPreview)),
    [logoPreview, s.logoPath],
  );

  return (
    <form action={action} className="card space-y-4" encType="multipart/form-data">
      <FormMessage state={state} />
      {logoRemoved && <input type="hidden" name="removeLogo" value="on" />}

      <div className="rounded-xl border border-zinc-200 p-4" data-tour="settings-vat">
        <input type="hidden" name="vatRegistered" value={vat ? "1" : "0"} />
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="font-medium">VAT registration</div>
            <div className="text-sm text-zinc-600">{vat ? "VAT-registered" : "Non-VAT"}</div>
          </div>
          <div className="flex rounded-lg border border-zinc-300 p-0.5" role="radiogroup" aria-label="VAT registration">
            {[
              { on: false, label: "Non-VAT" },
              { on: true, label: "VAT-registered" },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={vat === o.on}
                onClick={() => setVat(o.on)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                  vat === o.on ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm text-zinc-600">
          {vat
            ? "Selling prices already include 12% VAT. Invoices show VATable sales, VAT, VAT-exempt and zero-rated sales, and \"VAT Reg. TIN\". Mark VAT-exempt products on the product page."
            : "No VAT is shown on invoices, which say \"Non-VAT Reg. TIN\". Non-VAT businesses (₱3M or less in yearly sales) pay 3% percentage tax quarterly (BIR Form 2551Q). It is not added to receipts."}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Applies to new sales. Past invoices keep the setting they were issued under.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name *">
          <input name="businessName" required defaultValue={s.businessName} className="input" />
        </Field>
        <Field label="Tagline / slogan">
          <input name="businessTagline" defaultValue={s.businessTagline} placeholder="e.g. Quality you can trust" className="input" />
        </Field>
        <Field label="TIN (with branch code)">
          <input name="taxId" defaultValue={s.taxId} placeholder="123-456-789-00000" className="input" />
        </Field>
        <Field label="Phone">
          <input name="phone" defaultValue={s.phone} className="input" />
        </Field>
        <Field label="Email">
          <input name="email" type="email" defaultValue={s.email} className="input" />
        </Field>
        <Field label="Currency symbol">
          <input name="currencySymbol" defaultValue={s.currencySymbol} className="input" maxLength={4} />
        </Field>
      </div>
      <Field label="Registered address">
        <textarea name="address" rows={2} defaultValue={s.address} className="input" />
      </Field>

      {/* Logo */}
      <div className="rounded-xl border border-zinc-200 p-4 space-y-3" data-tour="settings-logo">
        <div className="font-medium">Logo / photo</div>
        <div className="text-sm text-zinc-500">Shown on invoices. Keep it small — a square or horizontal image works best.</div>
        {/* File input is always in the DOM so it's included in FormData on submit */}
        <input
          type="file"
          name="logo"
          accept="image/*"
          id="logo-file-input"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setLogoRemoved(false);
            setLogoPreview(URL.createObjectURL(f));
          }}
        />
        {(logoPreview && !logoRemoved) ? (
          <div className="flex items-center gap-3">
            <img src={logoPreview} alt="Logo" className="h-16 w-auto rounded border border-zinc-200 object-contain" />
            <label htmlFor="logo-file-input" className="btn-secondary cursor-pointer">
              <ImagePlus className="size-4" /> Change
            </label>
            <button
              type="button"
              onClick={() => { setLogoRemoved(true); setLogoPreview(null); }}
              className="btn-secondary text-red-600 hover:text-red-700"
            >
              <Trash2 className="size-4" /> Remove
            </button>
          </div>
        ) : (
          <label htmlFor="logo-file-input" className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-500 hover:border-zinc-400 hover:bg-zinc-50">
            <ImagePlus className="size-4 shrink-0" />
            <span>Choose image (JPG, PNG, WEBP)</span>
          </label>
        )}
        <Field label="Logo position">
          <select name="logoPosition" defaultValue={s.logoPosition ?? "none"} className="input">
            <option value="none">Don't show logo</option>
            <option value="top">Top of invoice (above business name)</option>
            <option value="bottom">Bottom of invoice (below footer)</option>
          </select>
        </Field>
      </div>

      {/* Display options */}
      <div className="rounded-xl border border-zinc-200 p-4 space-y-3" data-tour="settings-display">
        <div className="font-medium">Display options</div>
        <input type="hidden" name="hideTin" value={hideTin ? "1" : "0"} />
        <input type="hidden" name="hideNotValidNote" value={hideNotValidNote ? "1" : "0"} />
        <label className="flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-zinc-200 ring-inset hover:bg-zinc-50 has-[:checked]:bg-zinc-50 has-[:checked]:ring-zinc-900">
          <input type="checkbox" checked={hideTin} onChange={(e) => setHideTin(e.target.checked)} className="mt-0.5 size-4 accent-zinc-900" />
          <span className="text-sm">
            <span className="font-medium">Hide TIN on invoices</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">Remove the TIN / VAT Reg. TIN line from printed invoices.</span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-zinc-200 ring-inset hover:bg-zinc-50 has-[:checked]:bg-zinc-50 has-[:checked]:ring-zinc-900">
          <input type="checkbox" checked={hideNotValidNote} onChange={(e) => setHideNotValidNote(e.target.checked)} className="mt-0.5 size-4 accent-zinc-900" />
          <span className="text-sm">
            <span className="font-medium">Hide "not valid for input tax" note</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">Removes the disclaimer at the bottom of non-VAT invoices.</span>
          </span>
        </label>
      </div>
      <div className="grid gap-4 rounded-xl border border-zinc-200 p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <div className="font-medium">Printing</div>
          <div className="text-sm text-zinc-500">Defaults; you can also switch on the invoice and label pages.</div>
        </div>
        <Field label="Invoice paper">
          <select name="invoicePaper" defaultValue={s.invoicePaper} className="input">
            {INVOICE_PAPERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id === "a4" ? "A4 page (regular printer)" : `Thermal receipt, ${p.id} roll`}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Barcode label stock">
          <select name="labelFormat" defaultValue={s.labelFormat} className="input">
            {LABEL_FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Invoice footer">
        <input name="invoiceFooter" defaultValue={s.invoiceFooter} className="input" />
      </Field>
      <button className="btn" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
