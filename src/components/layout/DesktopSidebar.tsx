"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  PlusSquare,
  PawPrint,
  Users,
  Heart,
  User,
  Settings,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/hooks/useAppSettings";

export function DesktopSidebar() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const items = [
    { href: "/", label: t.nav.feed, icon: Home },
    { href: "/upload", label: t.nav.share, icon: PlusSquare },
    { href: "/cats", label: t.nav.cats, icon: PawPrint },
    { href: "/family", label: t.nav.members, icon: Users },
    { href: "/favorites", label: t.nav.favorites, icon: Heart },
    { href: "/profile", label: t.nav.profile, icon: User },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  return (
    <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:border-r md:border-ms-border md:bg-ms-surface">
      <div className="sticky top-0 flex h-screen flex-col justify-between p-5">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ms-forest text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-ms-charcoal">
                {t.brandName}
              </span>
              <span className="block text-[11px] text-ms-muted">
                {t.brandTagline}
              </span>
            </div>
          </Link>

          <nav className="space-y-1">
            {items.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-ms-forest text-white shadow-xs"
                      : "text-ms-charcoal hover:bg-ms-cream/70"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <p className="px-2 text-[11px] text-ms-muted">
          MY SPACE • Private Family
        </p>
      </div>
    </aside>
  );
}
