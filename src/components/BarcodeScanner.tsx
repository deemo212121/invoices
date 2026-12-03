"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";

type Props = { onScan: (value: string) => void; onClose: () => void };

declare class BarcodeDetector {
  constructor(opts?: { formats?: string[] });
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
  static getSupportedFormats(): Promise<string[]>;
}

export function BarcodeScanner({ onScan, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let done = false;

    async function start() {
      if (!("BarcodeDetector" in window)) {
        setError("Barcode scanning requires Chrome on Android. Use a Bluetooth barcode scanner instead.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!videoRef.current || done) { stream.getTracks().forEach((t) => t.stop()); return; }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setReady(true);
        const detector = new BarcodeDetector({ formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e", "qr_code"] });
        async function detect() {
          if (done) return;
          if (videoRef.current && videoRef.current.readyState >= 2) {
            try {
              const hits = await detector.detect(videoRef.current);
              if (hits.length) {
                navigator.vibrate?.(60);
                onScan(hits[0].rawValue);
                return;
              }
            } catch {}
          }
          raf = requestAnimationFrame(detect);
        }
        detect();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not access camera.");
      }
    }
    start();
    return () => {
      done = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm font-medium text-white">Point camera at a barcode</span>
        <button onClick={onClose} className="grid size-9 place-items-center rounded-lg text-white hover:bg-white/10">
          <X className="size-5" />
        </button>
      </div>

      {error ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <Camera className="size-12 text-white/30" strokeWidth={1.25} />
          <p className="text-sm text-white/70">{error}</p>
          <button onClick={onClose} className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20">
            Close
          </button>
        </div>
      ) : (
        <div className="relative flex-1">
          <video ref={videoRef} className="size-full object-cover" playsInline muted />
          {ready && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-48 w-72">
                {/* corner marks */}
                {[["top-0 left-0", "border-t-2 border-l-2"], ["top-0 right-0", "border-t-2 border-r-2"], ["bottom-0 left-0", "border-b-2 border-l-2"], ["bottom-0 right-0", "border-b-2 border-r-2"]].map(([pos, border]) => (
                  <div key={pos} className={`absolute ${pos} h-8 w-8 ${border} border-white/80 rounded-sm`} />
                ))}
                {/* scan line */}
                <div className="absolute inset-x-4 top-1/2 h-px bg-amber-400/70 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
              </div>
            </div>
          )}
          {!ready && !error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-sm text-white/50">Starting camera…</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
