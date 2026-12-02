"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Settings,
  Sun,
  Moon,
  Languages,
  Bell,
  User,
  Users,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useLanguage, useTheme, useToast } from "@/hooks/useAppSettings";

export function SettingsManager({
  displayName,
  roleLabel,
}: {
  displayName: string;
  roleLabel: string;
}) {
  const { lang, setLang } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("myspace_notify") !== "false";
  });

  function toggleNotifications() {
    const next = !notificationsEnabled;
    setNotificationsEnabled(next);
    localStorage.setItem("myspace_notify", String(next));
    showToast(
      next
        ? lang === "th"
          ? "เปิดการแจ้งเตือนโพสต์ใหม่แล้ว"
          : "Feed notifications enabled"
        : lang === "th"
          ? "ปิดการแจ้งเตือนโพสต์ใหม่แล้ว"
          : "Feed notifications muted",
      "info"
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Settings className="h-5 w-5 text-ms-forest" />
        <h1 className="text-lg font-bold text-ms-charcoal">
          {lang === "th" ? "ตั้งค่า" : "Settings"}
        </h1>
      </div>

      {/* Language & Theme */}
      <Card className="space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ms-charcoal">
            <Languages className="h-4 w-4 text-ms-forest" />
            <span>{lang === "th" ? "ภาษา / Language" : "Language"}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setLang("th");
                showToast("เปลี่ยนเป็นภาษาไทยแล้ว");
              }}
              className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                lang === "th"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              🇹🇭 ภาษาไทย
            </button>
            <button
              type="button"
              onClick={() => {
                setLang("en");
                showToast("Switched to English");
              }}
              className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                lang === "en"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              🇬🇧 English
            </button>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-ms-border pt-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ms-charcoal">
            {theme === "light" ? (
              <Sun className="h-4 w-4 text-ms-forest" />
            ) : (
              <Moon className="h-4 w-4 text-ms-forest" />
            )}
            <span>{lang === "th" ? "ธีมหน้าจอ" : "Appearance"}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                theme === "light"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              <Sun className="h-4 w-4" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                theme === "dark"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              <Moon className="h-4 w-4" />
              Dark Mode
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-ms-border pt-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-ms-forest" />
            <div>
              <p className="text-sm font-semibold text-ms-charcoal">
                {lang === "th" ? "แจ้งเตือนโพสต์ใหม่" : "New Post Alerts"}
              </p>
              <p className="text-xs text-ms-muted">
                {lang === "th"
                  ? "แสดงแถบแจ้งเตือนเมื่อมีคนในบ้านโพสต์รูป"
                  : "Show banner when family shares new moments"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleNotifications}
            aria-label="Toggle notifications"
            className={`relative h-6 w-11 rounded-full transition ${
              notificationsEnabled ? "bg-ms-forest" : "bg-ms-cream"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition ${
                notificationsEnabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </Card>

      {/* Account & Members Links */}
      <Card padded={false} className="divide-y divide-ms-border">
        <Link
          href="/profile"
          className="flex items-center justify-between p-4 transition hover:bg-ms-cream/40"
        >
          <div className="flex items-center gap-3">
            <User className="h-4.5 w-4.5 text-ms-forest" />
            <div>
              <p className="text-sm font-semibold text-ms-charcoal">
                {lang === "th" ? "จัดการโปรไฟล์และบัญชี" : "Profile & Account"}
              </p>
              <p className="text-xs text-ms-muted">
                {displayName} ({roleLabel})
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-ms-muted" />
        </Link>

        <Link
          href="/family"
          className="flex items-center justify-between p-4 transition hover:bg-ms-cream/40"
        >
          <div className="flex items-center gap-3">
            <Users className="h-4.5 w-4.5 text-ms-forest" />
            <div>
              <p className="text-sm font-semibold text-ms-charcoal">
                {lang === "th"
                  ? "สมาชิกและคำเชิญครอบครัว"
                  : "Members & Invitations"}
              </p>
              <p className="text-xs text-ms-muted">
                {lang === "th"
                  ? "ดูสมาชิกจากแต่ละเครื่องและจัดการคำเชิญ"
                  : "View family devices and manage invites"}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-ms-muted" />
        </Link>
      </Card>

      {/* About MY SPACE */}
      <Card>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ms-forest text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ms-charcoal">
              MY SPACE v1.0
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ms-muted">
              {lang === "th"
                ? "พื้นที่ส่วนตัวแสนอบอุ่นสำหรับครอบครัว เพื่อเก็บรูปภาพ วิดีโอสั้น และเรื่องราวน่ารักของน้องแมวในทุกๆ วัน"
                : "A warm, private space for your family to share daily photos, short videos, and beloved cat memories."}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
