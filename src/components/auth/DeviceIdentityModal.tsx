"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, UserCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { saveDeviceProfile } from "@/lib/family/device";
import { useLanguage, useToast } from "@/hooks/useAppSettings";

interface DeviceIdentityModalProps {
  needsSetup: boolean;
}

export function DeviceIdentityModal({ needsSetup }: DeviceIdentityModalProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [dismissed, setDismissed] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = needsSetup && !dismissed;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    setError(null);
    try {
      await saveDeviceProfile(trimmed);
      showToast(
        lang === "th"
          ? `ยินดีต้อนรับ ${trimmed}! พร้อมแชร์รูปแล้ว`
          : `Welcome ${trimmed}! Ready to share moments`
      );
      setDismissed(true);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "บันทึกชื่อไม่สำเร็จ กรุณาลองใหม่"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => setDismissed(true)}
      title={lang === "th" ? "ยินดีต้อนรับสู่ MY SPACE" : "Welcome to MY SPACE"}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl bg-ms-bg p-3 text-xs text-ms-muted">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-ms-forest" />
          <p>
            {lang === "th"
              ? "ตั้งชื่อเล่นของคุณสำหรับมือถือเครื่องนี้ เพื่อแสดงชื่อเวลาโพสต์รูป คอมเมนต์ และระบุเจ้าของแมว (ไม่ต้องสมัครหรือรหัสผ่าน)"
              : "Set your name for this device so family members know who posted photos or comments (no password needed)."}
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <Input
            id="device-display-name"
            label={lang === "th" ? "ชื่อของคุณในบ้าน" : "Your Name"}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              lang === "th" ? "เช่น แม่นุช, พ่อต้น, น้องมายด์" : "e.g. Mom, Dad, May"
            }
            required
            error={error ?? undefined}
          />

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDismissed(true)}
            >
              {lang === "th" ? "ดูฟีดก่อน" : "Browse first"}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={saving}
              disabled={!name.trim()}
            >
              <UserCheck className="h-4 w-4" />
              {lang === "th" ? "บันทึกชื่อ" : "Save Name"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
