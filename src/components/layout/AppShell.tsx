"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, LogIn, Settings, Sparkles, User } from "lucide-react";
import type { FamilyContext } from "@/lib/family/auth";
import { useLanguage } from "@/hooks/useAppSettings";
import { DesktopSidebar } from "./DesktopSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { LogoutButton } from "./LogoutButton";
import { DeviceIdentityModal } from "@/components/auth/DeviceIdentityModal";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function AppShell({
  context,
  children,
}: {
  context: FamilyContext;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  async function handleInstallClick() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  const displayName = context.displayName;
  const needsDeviceSetup = !context.isAuthenticated && !context.deviceProfile;

  return (
    <div className="flex min-h-screen bg-ms-bg text-ms-charcoal">
      {/* Desktop Left Sidebar */}
      <DesktopSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Mobile Brand + Utility Actions) */}
        <header className="sticky top-0 z-30 border-b border-ms-border bg-ms-surface/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 md:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-ms-forest text-white">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <span className="text-base font-bold tracking-tight text-ms-charcoal">
                {t.brandName}
              </span>
            </Link>

            <div className="hidden text-sm font-medium text-ms-muted md:block">
              {t.brandTagline}
            </div>

            <div className="flex items-center gap-2">
              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex items-center gap-1 rounded-xl bg-ms-forest px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t.actions.installApp}</span>
                </button>
              )}

              <Link
                href="/profile"
                aria-label={t.nav.profile}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-ms-border bg-ms-bg text-ms-charcoal transition hover:bg-ms-cream md:hidden"
              >
                <User className="h-4 w-4" />
              </Link>

              <Link
                href="/settings"
                aria-label={t.nav.settings}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-ms-border bg-ms-bg text-ms-charcoal transition hover:bg-ms-cream md:hidden"
              >
                <Settings className="h-4 w-4" />
              </Link>

              {context.isAuthenticated ? (
                <>
                  <span className="hidden max-w-[120px] truncate text-xs font-medium text-ms-charcoal sm:inline">
                    {displayName}
                  </span>
                  <LogoutButton />
                </>
              ) : (
                <>
                  {context.deviceProfile && (
                    <Link
                      href="/profile"
                      className="hidden max-w-[120px] truncate rounded-xl bg-ms-cream/70 px-2.5 py-1 text-xs font-medium text-ms-charcoal sm:inline-block"
                    >
                      {displayName}
                    </Link>
                  )}
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-ms-border bg-ms-cream/70 px-3 py-1.5 text-xs font-semibold text-ms-charcoal transition hover:bg-ms-cream"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>{t.actions.signIn}</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Centered Main Content */}
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />

      {/* First-time Phone Identity Modal */}
      <DeviceIdentityModal needsSetup={needsDeviceSetup} />
    </div>
  );
}
