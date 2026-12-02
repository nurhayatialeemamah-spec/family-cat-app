"use client";

import Link from "next/link";
import { Sparkles, User } from "lucide-react";
import type { FamilyContext } from "@/lib/family/auth";
import { useLanguage } from "@/hooks/useAppSettings";
import { BottomNavDock } from "./BottomNavDock";
import { DeviceIdentityModal } from "@/components/auth/DeviceIdentityModal";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";

export function AppShell({
  context,
  children,
}: {
  context: FamilyContext;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const displayName = context.displayName;
  const needsDeviceSetup = !context.isAuthenticated && !context.deviceProfile;
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col bg-ms-bg text-ms-charcoal">
      {/* Top App Header */}
      <header className="sticky top-0 z-30 border-b border-ms-border bg-ms-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-ms-forest text-white">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="block text-base font-bold leading-none tracking-tight text-ms-charcoal">
                {t.brandName}
              </span>
              <span className="hidden text-[10px] text-ms-muted sm:block">
                {t.brandTagline}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <InstallAppButton />

            <Link
              href="/profile"
              title={displayName}
              className="flex items-center gap-2 rounded-full border border-ms-border bg-ms-bg p-0.5 pr-2.5 transition hover:bg-ms-cream/60"
            >
              {context.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={context.avatarUrl}
                  alt={displayName}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-ms-cream text-[11px] font-bold text-ms-forest">
                  {context.deviceProfile ? initials : <User className="h-3.5 w-3.5" />}
                </div>
              )}
              <span className="max-w-[90px] truncate text-xs font-medium text-ms-charcoal">
                {displayName}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Centered Content Area */}
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-28">
        {children}
      </main>

      {/* Bottom Navigation Dock (Mobile & Desktop) */}
      <BottomNavDock />

      {/* First-time Device Identity Modal */}
      <DeviceIdentityModal needsSetup={needsDeviceSetup} />
    </div>
  );
}
