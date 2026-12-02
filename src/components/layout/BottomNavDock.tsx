"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PawPrint, Plus, Bookmark, User } from "lucide-react";
import { useLanguage } from "@/hooks/useAppSettings";

export function BottomNavDock() {
  const pathname = usePathname();
  const { lang } = useLanguage();

  const leftItems = [
    { href: "/", label: lang === "th" ? "หน้าแรก" : "Home", icon: Home },
    {
      href: "/cats",
      label: lang === "th" ? "น้องแมว" : "Our Cats",
      icon: PawPrint,
    },
  ];

  const rightItems = [
    {
      href: "/favorites",
      label: lang === "th" ? "ที่บันทึก" : "Saved",
      icon: Bookmark,
    },
    {
      href: "/profile",
      label: lang === "th" ? "โปรไฟล์" : "Profile",
      icon: User,
    },
  ];

  const shareActive = pathname.startsWith("/upload");

  return (
    <nav
      aria-label="Main Navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ms-border bg-ms-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:rounded-2xl md:border md:pb-0 md:shadow-lg"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
        {leftItems.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-medium transition ${
                active
                  ? "text-ms-forest"
                  : "text-ms-muted hover:text-ms-charcoal"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "stroke-[2.25]" : ""}`} />
              <span>{label}</span>
            </Link>
          );
        })}

        {/* Center Prominent Share Button */}
        <Link
          href="/upload"
          className="flex flex-col items-center justify-center gap-0.5"
        >
          <span
            className={`-mt-4 flex h-11 w-11 items-center justify-center rounded-2xl shadow-md transition active:scale-95 ${
              shareActive
                ? "bg-ms-charcoal text-white"
                : "bg-ms-forest text-white hover:opacity-95"
            }`}
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </span>
          <span
            className={`text-[10px] font-semibold ${
              shareActive ? "text-ms-forest" : "text-ms-muted"
            }`}
          >
            {lang === "th" ? "แชร์" : "Share"}
          </span>
        </Link>

        {rightItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-medium transition ${
                active
                  ? "text-ms-forest"
                  : "text-ms-muted hover:text-ms-charcoal"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "stroke-[2.25]" : ""}`} />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
