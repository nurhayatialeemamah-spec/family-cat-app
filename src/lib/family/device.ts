"use client";

import { createClient } from "@/lib/supabase/client";
import type { DeviceProfile } from "@/types/database";

export const DEVICE_COOKIE_NAME = "myspace_device_id";

export function getOrCreateDeviceId(): string {
  const existing = localStorage.getItem(DEVICE_COOKIE_NAME);
  if (existing) {
    document.cookie = `${DEVICE_COOKIE_NAME}=${existing}; path=/; max-age=31536000; SameSite=Lax`;
    return existing;
  }

  const newId = `dev_${crypto.randomUUID()}`;
  localStorage.setItem(DEVICE_COOKIE_NAME, newId);
  document.cookie = `${DEVICE_COOKIE_NAME}=${newId}; path=/; max-age=31536000; SameSite=Lax`;
  return newId;
}

export async function saveDeviceProfile(
  displayName: string,
  avatarUrl?: string | null
): Promise<DeviceProfile> {
  const deviceId = getOrCreateDeviceId();
  const supabase = createClient();

  const payload: {
    device_id: string;
    display_name: string;
    avatar_url?: string | null;
  } = {
    device_id: deviceId,
    display_name: displayName.trim(),
  };

  if (avatarUrl !== undefined) {
    payload.avatar_url = avatarUrl;
  }

  const { data, error } = await supabase
    .from("device_profiles")
    .upsert(payload, { onConflict: "device_id" })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "บันทึกชื่อไม่สำเร็จ");
  }

  return data as DeviceProfile;
}
