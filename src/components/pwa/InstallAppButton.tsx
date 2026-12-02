"use client";

import { useEffect, useState } from "react";
import { Download, Share, X, Smartphone } from "lucide-react";
import { useLanguage } from "@/hooks/useAppSettings";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppButton() {
  const { lang } = useLanguage();
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone ===
          true;
      setIsStandalone(standalone);
    });

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (isStandalone) return null;

  async function handleClick() {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1 rounded-xl bg-ms-forest px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">
          {lang === "th" ? "เพิ่มลงหน้าจอ" : "Install App"}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-ms-border bg-ms-surface p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-ms-forest" />
                <h3 className="text-sm font-bold text-ms-charcoal">
                  {lang === "th"
                    ? "เพิ่ม MY SPACE ลงหน้าจอมือถือ"
                    : "Add MY SPACE to Home Screen"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1 text-ms-muted hover:bg-ms-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-ms-charcoal">
              <div className="rounded-xl bg-ms-bg p-3">
                <p className="font-semibold text-ms-forest">
                  Android (Chrome)
                </p>
                <p className="mt-0.5 text-ms-muted">
                  กดปุ่มจุด 3 จุด (⋮) มุมขวาบน แล้วเลือก{" "}
                  <span className="font-semibold text-ms-charcoal">
                    &ldquo;เพิ่มไปยังหน้าจอหลัก / Install app&rdquo;
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-ms-bg p-3">
                <p className="font-semibold text-ms-forest">
                  iPhone / iPad (Safari)
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-1 text-ms-muted">
                  กดปุ่ม <Share className="inline h-3.5 w-3.5 text-ms-charcoal" />{" "}
                  Share ด้านล่าง แล้วเลือก{" "}
                  <span className="font-semibold text-ms-charcoal">
                    &ldquo;เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)&rdquo;
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
