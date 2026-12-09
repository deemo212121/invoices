"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MousePointerClick, Sparkles, X } from "lucide-react";

type Step = {
  target?: string;
  title: string;
  body: string;
  action: "click" | "next";
  href?: string;
  page?: string;
  needsData?: boolean;
};

const STEPS: Step[] = [
  {
    title: "Welcome to your store",
    body: "Take a quick tour of selling, quotes, stock, invoices and settings. You'll click through it yourself.",
    action: "next",
  },

  // ── Point of Sale ──────────────────────────────────────────────
  { target: "nav-pos", title: "Start selling", body: "Every walk-in sale happens here. Click Point of Sale.", action: "click", href: "/pos" },
  { target: "pos-product", page: "/pos", needsData: true, title: "Add a product", body: "Tap a product card to add it to the sale. The search box accepts product name, SKU, or barcode.", action: "click" },
  {
    target: "pos-cart", page: "/pos",
    title: "The current sale",
    body: "Change quantities with − and +, or remove an item. Prices already include VAT if you're VAT-registered.",
    action: "next",
  },
  {
    target: "pos-scan", page: "/pos",
    title: "Scan barcodes with your camera",
    body: "Tap the camera icon to open a full-screen barcode scanner — no hardware needed. Android Chrome reads EAN, Code 128, QR and more. The matched product is added to the cart instantly.",
    action: "next",
  },
  {
    target: "pos-senior", page: "/pos",
    title: "Senior citizen & PWD discount",
    body: "Toggle this on for the 5% discount on basic necessities. The ₱125 weekly limit per ID is tracked automatically.",
    action: "next",
  },
  {
    target: "pos-charge", page: "/pos",
    title: "Charge",
    body: "Charging completes the sale: stock goes down and a numbered Sales Invoice is created. (We won't charge during the tour.)",
    action: "next",
  },
  {
    target: "pos-quote", page: "/pos",
    title: "Save as Quote — for online orders",
    body: "Taking orders on Facebook or Messenger? Fill the cart and tap Save as Quote. Share the order summary with your customer — they confirm, you tap Start sale to convert it to a real invoice.",
    action: "next",
  },

  // ── Products ──────────────────────────────────────────────────
  { target: "nav-products", title: "Your catalog", body: "Click Products to manage everything you sell.", action: "click", href: "/products" },
  {
    target: "products-add", page: "/products",
    title: "Add & edit products",
    body: "Set the name, SKU, barcode, prices, photo, and flags like VAT-exempt or senior-eligible. The barcode field has a camera scan button too.",
    action: "next",
  },
  {
    target: "products-labels", page: "/products",
    title: "Barcode labels",
    body: "Print barcode stickers on A4 sheets or a thermal label printer. Products without a barcode get one generated.",
    action: "next",
  },

  // ── Inventory ─────────────────────────────────────────────────
  { target: "nav-inventory", title: "Stock", body: "Click Inventory.", action: "click", href: "/inventory" },
  {
    target: "inventory-form", page: "/inventory",
    title: "Record stock changes",
    body: "Log deliveries, returns, damaged items and manual counts. Every change is recorded, so stock always adds up.",
    action: "next",
  },

  // ── Invoices ──────────────────────────────────────────────────
  { target: "nav-invoices", title: "Invoices", body: "Click Invoices.", action: "click", href: "/invoices" },
  {
    target: "invoices-list", page: "/invoices", needsData: true,
    title: "Every sale's invoice",
    body: "Every completed sale gets a numbered Sales Invoice. Search by invoice number or customer name.",
    action: "next",
  },
  { target: "invoices-first", page: "/invoices", needsData: true, title: "Open an invoice", body: "Click this invoice to open it.", action: "click" },
  {
    target: "invoice-paper", needsData: true,
    title: "A4 or thermal receipt",
    body: "Print on A4, or as an 80mm / 58mm receipt for Bluetooth thermal printers. Your paper choice is remembered.",
    action: "next",
  },

  // ── Quotes ────────────────────────────────────────────────────
  { target: "nav-quotes", title: "Quotes", body: "Click Quotes to see your saved order confirmations.", action: "click", href: "/quotes" },
  {
    target: "quotes-list", page: "/quotes",
    title: "Order confirmations",
    body: "Open quotes are orders waiting for the customer's go-ahead. Each has a Share button that sends a formatted summary via Messenger or Viber, and a Start sale button that pre-loads the POS cart.",
    action: "next",
  },

  // ── TikTok ────────────────────────────────────────────────────
  {
    target: "nav-tiktok",
    title: "TikTok Shop: coming soon",
    body: "TikTok orders and stock will sync here automatically once TikTok approves the connection.",
    action: "next",
  },

  // ── Settings ──────────────────────────────────────────────────
  { target: "nav-settings", title: "Settings", body: "Click Settings to set up your business.", action: "click", href: "/settings" },
  {
    target: "settings-vat", page: "/settings",
    title: "VAT-registered or Non-VAT",
    body: "Choose how tax appears on invoices. Fill in your TIN, address, phone and email below.",
    action: "next",
  },
  {
    target: "settings-logo", page: "/settings",
    title: "Logo & tagline",
    body: "Upload your shop logo and add a tagline or slogan. Both print on invoices and receipts. Choose top or bottom position.",
    action: "next",
  },
  {
    target: "settings-display", page: "/settings",
    title: "Display options",
    body: "No TIN or VAT registration? Hide the TIN field and the 'not valid for input tax' note from invoices with one toggle each.",
    action: "next",
  },

  // ── Backup ────────────────────────────────────────────────────
  { target: "tab-backup", title: "Backups", body: "Click Backup & Restore.", action: "click", href: "/settings/backup" },
  {
    target: "backup-download", page: "/settings/backup",
    title: "One-click backup",
    body: "Your store lives only in this browser. Download a backup ZIP regularly — it moves your data to another device and protects you if the browser is cleared.",
    action: "next",
  },

  // ── Finish ────────────────────────────────────────────────────
  {
    title: "You're all set! 🎉",
    body: "That's the full tour. You can take it again any time from \"Take the tour\" at the bottom of the sidebar (in the Menu on a phone).",
    action: "next",
  },
];

// ── What's New tour ────────────────────────────────────────────
const WHATS_NEW_STEPS: Step[] = [
  {
    title: "Here's what's new ✨",
    body: "A quick look at the latest features added to your store. Tap Next to go through them.",
    action: "next",
  },
  {
    target: "pos-scan", page: "/pos",
    title: "Barcode camera scanning",
    body: "Tap the camera icon in the POS search bar to scan any product's barcode with your phone. No hardware scanner needed — Android Chrome reads EAN, Code 128, QR, and more.",
    action: "next",
  },
  {
    target: "pos-quote", page: "/pos",
    title: "Save as Quote — online orders",
    body: "Taking orders on Facebook or Messenger? Fill the cart and tap Save as Quote. Share the order summary with your customer — when they confirm, tap Start sale to convert it to a real invoice.",
    action: "next",
  },
  { target: "nav-quotes", title: "Quotes list", body: "Click Quotes to see all your saved order confirmations.", action: "click", href: "/quotes" },
  {
    target: "quotes-list", page: "/quotes",
    title: "Open and converted quotes",
    body: "Open quotes are waiting for the customer. Each has a Share button for Messenger/Viber and a Start sale button that pre-loads the POS cart. Completed ones show as Converted.",
    action: "next",
  },
  { target: "nav-reports", title: "Revenue reports", body: "Click Revenue to see your earnings.", action: "click", href: "/reports" },
  {
    target: "reports-period", page: "/reports",
    title: "Filter by period",
    body: "Switch between Today, This week, This month, This year, or All time. The chart, top products, and payment breakdown all update instantly.",
    action: "next",
  },
  {
    target: "reports-stock", page: "/reports",
    title: "Current stock value",
    body: "See how much your unsold inventory is worth — at cost price, at selling price, and the potential profit. Broken down product by product.",
    action: "next",
  },
  {
    title: "You're all caught up! 🎉",
    body: "That's everything new. You can replay this anytime from \"What's New\" in the sidebar.",
    action: "next",
  },
];

const KEY = "guided-tour-v3";
const WHATS_NEW_KEY = "whats-new-v1";

const PAD = 8;
const read = () => { try { return localStorage.getItem(KEY); } catch { return "done"; } };
const write = (v: string) => { try { localStorage.setItem(KEY, v); } catch {} };
const readNew = () => { try { return localStorage.getItem(WHATS_NEW_KEY); } catch { return "done"; } };
const writeNew = (v: string) => { try { localStorage.setItem(WHATS_NEW_KEY, v); } catch {} };

export function hasUnseenWhatsNew(): boolean {
  try { return localStorage.getItem(WHATS_NEW_KEY) !== "done"; } catch { return false; }
}

export function startTour() {
  window.dispatchEvent(new Event("start-tour"));
}

export function startWhatsNew() {
  window.dispatchEvent(new Event("start-whats-new"));
}

type Rect = { top: number; left: number; width: number; height: number };

export function GuidedTour() {
  const router = useRouter();
  const pathname = usePathname();
  const [mode, setMode] = useState<"tour" | "whats-new">("tour");
  const [step, setStep] = useState<number | null>(null);
  const [tracked, setTracked] = useState<{ step: number; rect: Rect | null; missing: boolean }>({
    step: -1,
    rect: null,
    missing: false,
  });
  const card = useRef<HTMLDivElement>(null);
  const [cardSize, setCardSize] = useState({ w: 340, h: 180 });

  const steps = mode === "whats-new" ? WHATS_NEW_STEPS : STEPS;

  useEffect(() => {
    const t = setTimeout(() => {
      const saved = read();
      if (saved === null) { setMode("tour"); setStep(0); }
      else if (saved !== "done" && Number.isInteger(Number(saved))) { setMode("tour"); setStep(Number(saved)); }
    }, 300);
    const restart = () => { setMode("tour"); setStep(0); };
    const whatsNew = () => {
      writeNew("done");
      window.dispatchEvent(new Event("whats-new-seen"));
      setMode("whats-new");
      setStep(0);
    };
    window.addEventListener("start-tour", restart);
    window.addEventListener("start-whats-new", whatsNew);
    return () => {
      clearTimeout(t);
      window.removeEventListener("start-tour", restart);
      window.removeEventListener("start-whats-new", whatsNew);
    };
  }, []);

  const finish = useCallback(() => {
    if (mode === "tour") write("done"); else writeNew("done");
    setStep(null);
  }, [mode]);

  const next = useCallback(() => {
    setStep((s) => {
      if (s === null) return s;
      const len = mode === "whats-new" ? WHATS_NEW_STEPS.length : STEPS.length;
      if (s + 1 >= len) {
        if (mode === "tour") write("done"); else writeNew("done");
        return null;
      }
      if (mode === "tour") write(String(s + 1));
      return s + 1;
    });
  }, [mode]);

  const current = step !== null ? steps[step] : null;

  useEffect(() => {
    if (!current?.target || step === null) return;
    let scrolled = false;
    const started = Date.now();
    const measure = () => {
      const all = [...document.querySelectorAll<HTMLElement>(`[data-tour="${current.target}"]`)];
      const el = all.find((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().width > 0);
      window.dispatchEvent(new CustomEvent("tour:reveal", { detail: current.target }));
      if (!el) {
        if (current.needsData && Date.now() - started > 1000) { next(); return; }
        setTracked({ step, rect: null, missing: all.length > 0 || Date.now() - started > 2000 });
        return;
      }
      if (!scrolled) {
        scrolled = true;
        const r = el.getBoundingClientRect();
        const tall = r.height > window.innerHeight * 0.7;
        if (tall ? r.top < 0 || r.top > window.innerHeight * 0.5 : r.top < 0 || r.bottom > window.innerHeight) {
          el.scrollIntoView({ block: tall ? "start" : "center", behavior: "smooth" });
        }
      }
      const r = el.getBoundingClientRect();
      setTracked((prev) =>
        prev.step === step &&
        prev.rect &&
        Math.abs(prev.rect.top - r.top) < 0.5 &&
        Math.abs(prev.rect.left - r.left) < 0.5 &&
        prev.rect.width === r.width &&
        prev.rect.height === r.height
          ? prev
          : { step, rect: { top: r.top, left: r.left, width: r.width, height: r.height }, missing: false },
      );
    };
    measure();
    const t = setInterval(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearInterval(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [current, step, next]);

  useEffect(() => {
    if (current?.page && pathname !== current.page) router.push(current.page);
  }, [current, pathname, router]);

  useEffect(() => {
    if (!current || current.action !== "click" || !current.target) return;
    const onClick = (e: MouseEvent) => {
      const hit = [...document.querySelectorAll(`[data-tour="${current.target}"]`)].some(
        (el) => e.target instanceof Node && el.contains(e.target),
      );
      if (hit) setTimeout(next, 0);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [current, next]);

  useLayoutEffect(() => {
    if (card.current) setCardSize({ w: card.current.offsetWidth, h: card.current.offsetHeight });
  }, [step, tracked]);

  if (!current || step === null) return null;
  const live = tracked.step === step && !!current.target;
  const rect = live ? tracked.rect : null;
  const missing = live && tracked.missing;
  const waiting = !!current.target && !rect && !missing;
  const goThere = missing && current.action === "click" && current.href;

  const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const hole = rect
    ? (() => {
        const top = Math.max(4, rect.top - PAD);
        const bottom = Math.min(vh - 4, rect.top + rect.height + PAD);
        const left = Math.max(4, rect.left - PAD);
        const right = Math.min(vw - 4, rect.left + rect.width + PAD);
        return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
      })()
    : null;

  const cardW = Math.min(340, vw - 32);
  let cardStyle: React.CSSProperties;
  if (vw < 640) {
    const low = hole && hole.top > vh - (hole.top + hole.height);
    cardStyle = low ? { top: 16, left: 16 } : { top: vh - cardSize.h - 16, left: 16 };
  } else if (!hole) {
    cardStyle = { top: vh / 2 - cardSize.h / 2, left: vw / 2 - cardSize.w / 2 };
  } else {
    const gap = 14;
    let top: number;
    let left: number;
    if (hole.left + hole.width < 280 && hole.width < 260) {
      left = hole.left + hole.width + gap;
      top = hole.top + hole.height / 2 - cardSize.h / 2;
    } else if (hole.top + hole.height + gap + cardSize.h < vh - 16) {
      top = hole.top + hole.height + gap;
      left = hole.left + hole.width / 2 - cardSize.w / 2;
    } else if (hole.top - gap - cardSize.h > 16) {
      top = hole.top - gap - cardSize.h;
      left = hole.left + hole.width / 2 - cardSize.w / 2;
    } else {
      top = vh - cardSize.h - 24;
      left = hole.left - cardSize.w - gap > 16 ? hole.left - cardSize.w - gap : vw - cardSize.w - 24;
    }
    cardStyle = {
      top: Math.min(Math.max(16, top), vh - cardSize.h - 16),
      left: Math.min(Math.max(16, left), vw - cardSize.w - 16),
    };
  }

  const shade = "fixed bg-zinc-950/65 transition-all duration-200";
  const isWhatsNew = mode === "whats-new";
  const total = steps.length - 2;

  return (
    <div className="print:hidden" role="dialog" aria-modal="true" aria-label={isWhatsNew ? "What's new" : "Guided tour"}>
      {hole ? (
        <>
          <div className={shade} style={{ top: 0, left: 0, right: 0, height: Math.max(0, hole.top), zIndex: 60 }} />
          <div className={shade} style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0, zIndex: 60 }} />
          <div className={shade} style={{ top: hole.top, left: 0, width: Math.max(0, hole.left), height: hole.height, zIndex: 60 }} />
          <div className={shade} style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height, zIndex: 60 }} />
          <div
            className={`fixed rounded-xl ring-2 shadow-[0_0_0_6px_rgba(252,211,77,0.25),0_0_32px_rgba(252,211,77,0.35)] transition-all duration-200 ${
              isWhatsNew ? "ring-sky-400 shadow-[0_0_0_6px_rgba(56,189,248,0.2),0_0_32px_rgba(56,189,248,0.3)]" : "ring-amber-300"
            } ${current.action === "click" ? "pointer-events-none animate-pulse" : ""}`}
            style={{ ...hole, zIndex: 61 }}
          />
        </>
      ) : (
        <div className="fixed inset-0 bg-zinc-950/65 backdrop-blur-[2px]" style={{ zIndex: 60 }} />
      )}

      <div
        ref={card}
        className={`fixed rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-zinc-900/10 transition-all duration-200 ${
          waiting ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
        style={{ ...cardStyle, width: cardW, zIndex: 62 }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className={`flex items-center gap-2 text-xs font-medium ${isWhatsNew ? "text-sky-600" : "text-amber-600"}`}>
            <Sparkles className="size-3.5" />
            {step === 0 || step === steps.length - 1
              ? (isWhatsNew ? "What's new" : "Guided tour")
              : `${isWhatsNew ? "New" : "Step"} ${step} of ${total}`}
          </div>
          <button onClick={finish} className="-m-1 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <h3 className="mt-2 text-base font-semibold tracking-tight text-zinc-900">{current.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600">
          {goThere
            ? current.body.replace(/^Click [^.]*\.\s*/, "") || "It's in the menu. Tap \"Take me there\" to open it."
            : missing
              ? current.action === "next"
                ? current.body
                : "This part isn't on screen right now. You can skip ahead."
              : current.body}
        </p>

        {step > 0 && step < steps.length - 1 && (
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-zinc-100">
            <div
              className={`h-full rounded-full transition-all ${isWhatsNew ? "bg-sky-400" : "bg-amber-400"}`}
              style={{ width: `${(step / total) * 100}%` }}
            />
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          {step === 0 ? (
            <button onClick={finish} className="text-sm text-zinc-500 hover:text-zinc-900">Skip</button>
          ) : step < steps.length - 1 ? (
            <button onClick={finish} className="text-sm text-zinc-500 hover:text-zinc-900">Skip</button>
          ) : (
            <span />
          )}
          {goThere ? (
            <button onClick={() => { router.push(current.href!); next(); }} className="btn h-9">
              Take me there
            </button>
          ) : current.action === "click" && !missing ? (
            <span className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${isWhatsNew ? "bg-sky-50 text-sky-800" : "bg-amber-50 text-amber-800"}`}>
              <MousePointerClick className="size-4" /> Click the highlighted item
            </span>
          ) : (
            <button onClick={next} className="btn h-9">
              {step === 0 ? "Let's go" : step === steps.length - 1 ? "Done" : "Next"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
