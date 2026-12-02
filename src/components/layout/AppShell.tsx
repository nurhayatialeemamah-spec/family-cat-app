"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cat,
  Home,
  PlusSquare,
  Heart,
  Users,
  PawPrint,
  LogIn,
  Download,
} from "lucide-react";
import type { FamilyContext } from "@/lib/family/auth";
import { LogoutButton } from "./LogoutButton";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const NAV_ITEMS = [
  { href: "/", label: "ฟีด", icon: Home },
  { href: "/cats", label: "น้องแมว", icon: PawPrint },
  { href: "/upload", label: "โพสต์", icon: PlusSquare },
  { href: "/favorites", label: "ถูกใจ", icon: Heart },
  { href: "/family", label: "ครอบครัว", icon: Users },
];

export function AppShell({
  context,
  children,
}: {
  context: FamilyContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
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

  const displayName =
    context.profile?.display_name ||
    context.email.split("@")[0] ||
    "ผู้เยี่ยมชม";

  return (
    <div className="flex min-h-screen flex-col bg-amber-50/30 text-zinc-900">
      {/* Top App Header */}
      <header className="sticky top-0 z-30 border-b border-amber-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white">
              <Cat className="h-4.5 w-4.5" />
            </div>
            <span className="text-base font-bold tracking-tight text-zinc-900">
              MY CATS
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-600"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ติดตั้งแอป</span>
              </button>
            )}

            {context.isAuthenticated ? (
              <>
                <div className="flex items-center gap-1.5 text-right">
                  <span className="max-w-[100px] truncate text-xs font-medium text-zinc-700">
                    {displayName}
                  </span>
                  {context.member && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                      {context.member.role}
                    </span>
                  )}
                </div>
                <LogoutButton />
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>เข้าสู่ระบบ</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Mobile-First Content */}
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-24">
        {children}
      </main>

      {/* Bottom App Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-amber-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                  active
                    ? "text-amber-600"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.25]" : ""}`} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
