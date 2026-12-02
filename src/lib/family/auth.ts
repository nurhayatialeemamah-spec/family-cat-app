import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { DeviceProfile, FamilyMember, Profile } from "@/types/database";

export const GUEST_USER_ID = "00000000-0000-0000-0000-000000000000";
export const DEVICE_COOKIE_NAME = "myspace_device_id";

export interface FamilyContext {
  isAuthenticated: boolean;
  userId: string;
  actorId: string;
  deviceId: string | null;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  profile: Profile | null;
  deviceProfile: DeviceProfile | null;
  member: FamilyMember | null;
}

export async function getFamilyContext(): Promise<FamilyContext> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value ?? null;

  const [
    {
      data: { user },
    },
    deviceRes,
  ] = await Promise.all([
    supabase.auth.getUser(),
    deviceId
      ? supabase
          .from("device_profiles")
          .select("*")
          .eq("device_id", deviceId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const deviceProfile = (deviceRes.data as DeviceProfile | null) ?? null;

  if (!user) {
    return {
      isAuthenticated: false,
      userId: GUEST_USER_ID,
      actorId: deviceProfile ? deviceProfile.device_id : GUEST_USER_ID,
      deviceId: deviceProfile ? deviceProfile.device_id : deviceId,
      email: "family@mycats.local",
      displayName: deviceProfile?.display_name ?? "ครอบครัว MY SPACE",
      avatarUrl: deviceProfile?.avatar_url ?? null,
      profile: {
        id: GUEST_USER_ID,
        email: "family@mycats.local",
        display_name: deviceProfile?.display_name ?? "ครอบครัว MY SPACE",
        avatar_url: deviceProfile?.avatar_url ?? null,
        created_at: "",
        updated_at: "",
      },
      deviceProfile,
      member: {
        user_id: GUEST_USER_ID,
        role: deviceProfile?.role ?? "owner",
        joined_at: "",
      },
    };
  }

  const [{ data: member }, { data: profile }] = await Promise.all([
    supabase
      .from("family_members")
      .select("user_id, role, joined_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id, email, display_name, avatar_url, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const typedProfile = (profile as Profile | null) ?? null;
  const defaultMember: FamilyMember = {
    user_id: user.id,
    role: "member",
    joined_at: "",
  };

  return {
    isAuthenticated: true,
    userId: user.id,
    actorId: user.id,
    deviceId,
    email: user.email ?? "",
    displayName:
      typedProfile?.display_name ||
      user.email?.split("@")[0] ||
      "สมาชิกครอบครัว",
    avatarUrl: typedProfile?.avatar_url ?? null,
    profile: typedProfile,
    deviceProfile,
    member: (member as FamilyMember | null) ?? defaultMember,
  };
}
