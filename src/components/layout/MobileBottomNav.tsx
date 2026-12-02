"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PawPrint, Plus, Heart, Users } from "lucide-react";
import { useLanguage } from "@/hooks/useAppSettings";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const leftItems = [
    { href: "/", label: t.navShort.feed, icon: Home },
    { href: "/cats", label: t.navShort.cats, icon: PawPrint },
  ];

  const rightItems = [
    { href: "/favorites", label: t.navShort.favorites, icon: Heart },
    { href: "/family", label: t.navShort.members, icon: Users },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ms-border bg-ms-surface/95 backdrop-blur-md md:hidden">
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center">
        {leftItems.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                active ? "text-ms-forest" : "text-ms-muted hover:text-ms-charcoal"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "stroke-[2.25]" : ""}`} />
              <span>{label}</span>
            </Link>
          );
        })}

        {/* Prominent Center Share Button */}
        <Link
          href="/upload"
          aria-label={t.navShort.share}
          className="flex flex-col items-center justify-center"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ms-forest text-white shadow-sm transition active:scale-95">
            <Plus className="h-5 w-5" />
          </span>
        </Link>

        {rightItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                active ? "text-ms-forest" : "text-ms-muted hover:text-ms-charcoal"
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
