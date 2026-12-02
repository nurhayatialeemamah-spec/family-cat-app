"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, UserCheck, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateDeviceId, saveDeviceProfile } from "@/lib/family/device";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useLanguage, useToast } from "@/hooks/useAppSettings";

interface DeviceIdentityModalProps {
  needsSetup: boolean;
}

export function DeviceIdentityModal({ needsSetup }: DeviceIdentityModalProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [completed, setCompleted] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!needsSetup || completed) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    setError(null);

    try {
      const deviceId = getOrCreateDeviceId();
      const supabase = createClient();

      // Check if another device already registered this exact name (case-insensitive)
      const { data: existing } = await supabase
        .from("device_profiles")
        .select("device_id, display_name")
        .ilike("display_name", trimmed)
        .neq("device_id", deviceId)
        .limit(1);

      if (existing && existing.length > 0) {
        setError(
          lang === "th"
            ? `ชื่อ "${trimmed}" มีสมาชิกท่านอื่นใช้แล้ว กรุณาตั้งชื่ออื่นเพื่อไม่ให้ซ้ำกัน`
            : `The name "${trimmed}" is already taken. Please choose a unique name.`
        );
        setSaving(false);
        return;
      }

      await saveDeviceProfile(trimmed);
      showToast(
        lang === "th"
          ? `ยินดีต้อนรับ ${trimmed}! พร้อมใช้งานแล้ว`
          : `Welcome ${trimmed}! Ready to use MY SPACE`
      );
      setCompleted(true);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "th"
            ? "บันทึกชื่อไม่สำเร็จ กรุณาลองใหม่"
            : "Failed to save name"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-ms-border bg-ms-surface p-6 shadow-xl">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ms-forest text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-ms-charcoal">
              {lang === "th" ? "ระบุตัวตนก่อนเข้าใช้งาน" : "Identify Yourself"}
            </h2>
            <p className="text-xs text-ms-muted">
              {lang === "th"
                ? "ตั้งชื่อประจำเครื่องนี้ครั้งเดียว เพื่อไม่ให้ชื่อซ้ำกันในครอบครัว"
                : "Set a unique name for this device (no password required)."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <Input
            id="device-display-name"
            label={lang === "th" ? "ชื่อของคุณในบ้าน *" : "Your Unique Name *"}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder={
              lang === "th" ? "เช่น แม่นุช, พ่อต้น, น้องมายด์" : "e.g. Mom, Dad, May"
            }
            required
            autoFocus
            error={error ?? undefined}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={saving}
            disabled={!name.trim()}
            className="w-full"
          >
            <UserCheck className="h-4 w-4" />
            {lang === "th" ? "ยืนยันชื่อและเริ่มใช้งาน" : "Confirm & Enter"}
          </Button>
        </form>

        <div className="mt-4 border-t border-ms-border pt-3 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ms-muted hover:text-ms-forest"
          >
            <LogIn className="h-3.5 w-3.5" />
            {lang === "th"
              ? "หรือเข้าสู่ระบบด้วยบัญชีที่มีอยู่"
              : "Or sign in with an existing account"}
          </Link>
        </div>
      </div>
    </div>
  );
}
