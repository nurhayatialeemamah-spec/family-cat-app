"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Users,
  Ticket,
  Copy,
  Check,
  Trash2,
  Shield,
  UserPlus,
  UserMinus,
  Smartphone,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  DeviceProfile,
  FamilyInvite,
  FamilyMember,
  MemberRole,
} from "@/types/database";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/Modal";
import { useLanguage, useToast } from "@/hooks/useAppSettings";

interface FamilyManagerProps {
  currentUserId: string;
  currentDeviceId: string | null;
  isOwner: boolean;
  initialMembers: FamilyMember[];
  initialDeviceMembers: DeviceProfile[];
  initialInvites: FamilyInvite[];
  postCountsByAuthor: Record<string, number>;
  postCountsByDevice: Record<string, number>;
}

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CAT-${suffix}`;
}

export function FamilyManager({
  currentUserId,
  currentDeviceId,
  isOwner,
  initialMembers,
  initialDeviceMembers,
  initialInvites,
  postCountsByAuthor,
  postCountsByDevice,
}: FamilyManagerProps) {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [members, setMembers] = useState<FamilyMember[]>(initialMembers);
  const [deviceMembers, setDeviceMembers] =
    useState<DeviceProfile[]>(initialDeviceMembers);
  const [invites, setInvites] = useState<FamilyInvite[]>(initialInvites);
  const [removeTarget, setRemoveTarget] = useState<FamilyMember | null>(null);
  const [removeDeviceTarget, setRemoveDeviceTarget] =
    useState<DeviceProfile | null>(null);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCreateInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!isOwner) return;

    setCreatingInvite(true);
    const supabase = createClient();
    const code = generateInviteCode();

    const { data, error: insertError } = await supabase
      .from("family_invites")
      .insert({
        code,
        email: inviteEmail.trim() || null,
        role: inviteRole,
        created_by: currentUserId,
      })
      .select("*")
      .single();

    if (insertError || !data) {
      showToast(
        lang === "th" ? "สร้างรหัสเชิญไม่สำเร็จ" : "Failed to create invite",
        "error"
      );
      setCreatingInvite(false);
      return;
    }

    setInvites((prev) => [data as FamilyInvite, ...prev]);
    setInviteEmail("");
    setCreatingInvite(false);
    showToast(lang === "th" ? "สร้างลิงก์เชิญเรียบร้อย" : "Invite created");
  }

  async function handleDeleteInvite(id: string) {
    const supabase = createClient();
    const { error: delError } = await supabase
      .from("family_invites")
      .delete()
      .eq("id", id);

    if (!delError) {
      setInvites((prev) => prev.filter((inv) => inv.id !== id));
    }
  }

  async function handleCopyInvite(inv: FamilyInvite) {
    const url = `${window.location.origin}/register?invite=${inv.code}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(inv.id);
    showToast(lang === "th" ? "คัดลอกลิงก์เชิญแล้ว" : "Invite link copied");
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleToggleRole(member: FamilyMember) {
    if (!isOwner || member.user_id === currentUserId) return;
    const nextRole: MemberRole = member.role === "owner" ? "member" : "owner";

    const supabase = createClient();
    const { error: updError } = await supabase
      .from("family_members")
      .update({ role: nextRole })
      .eq("user_id", member.user_id);

    if (!updError) {
      setMembers((prev) =>
        prev.map((m) =>
          m.user_id === member.user_id ? { ...m, role: nextRole } : m
        )
      );
      showToast(
        lang === "th" ? "เปลี่ยนสิทธิ์สมาชิกแล้ว" : "Member role updated"
      );
    }
  }

  async function handleConfirmRemoveMember() {
    if (!removeTarget || !isOwner || removeTarget.user_id === currentUserId)
      return;

    const supabase = createClient();
    const { error: delError } = await supabase
      .from("family_members")
      .delete()
      .eq("user_id", removeTarget.user_id);

    if (!delError) {
      setMembers((prev) =>
        prev.filter((m) => m.user_id !== removeTarget.user_id)
      );
      showToast(lang === "th" ? "นำบัญชีออกแล้ว" : "Account removed");
    } else {
      showToast(
        lang === "th" ? "ลบบัญชีไม่สำเร็จ" : "Failed to remove account",
        "error"
      );
    }
    setRemoveTarget(null);
  }

  async function handleConfirmRemoveDevice() {
    if (!removeDeviceTarget) return;

    const supabase = createClient();
    const { error: delError } = await supabase
      .from("device_profiles")
      .delete()
      .eq("device_id", removeDeviceTarget.device_id);

    if (!delError) {
      setDeviceMembers((prev) =>
        prev.filter((d) => d.device_id !== removeDeviceTarget.device_id)
      );
      showToast(
        lang === "th"
          ? `ลบชื่อ "${removeDeviceTarget.display_name}" ออกแล้ว`
          : `Removed "${removeDeviceTarget.display_name}"`
      );
    } else {
      showToast(
        lang === "th" ? "ลบข้อมูลเครื่องไม่สำเร็จ" : "Failed to remove device",
        "error"
      );
    }
    setRemoveDeviceTarget(null);
  }

  return (
    <div className="space-y-5">
      {/* Device Members (Phones in Family) */}
      {deviceMembers.length > 0 && (
        <Card>
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-ms-forest" />
            <h1 className="text-base font-bold text-ms-charcoal">
              {lang === "th"
                ? `สมาชิกจากมือถือในบ้าน (${deviceMembers.length})`
                : `Family Devices (${deviceMembers.length})`}
            </h1>
          </div>

          <ul className="mt-4 divide-y divide-ms-border">
            {deviceMembers.map((dev) => {
              const count = postCountsByDevice[dev.device_id] ?? 0;
              const isCurrent = dev.device_id === currentDeviceId;
              const initials = dev.display_name.slice(0, 2).toUpperCase();

              return (
                <li
                  key={dev.device_id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Link
                    href={`/family/${encodeURIComponent(dev.device_id)}`}
                    className="group flex min-w-0 flex-1 items-center gap-3"
                  >
                    {dev.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={dev.avatar_url}
                        alt={dev.display_name}
                        className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-ms-sage"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ms-cream text-xs font-bold text-ms-forest">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-ms-charcoal group-hover:text-ms-forest">
                          {dev.display_name}{" "}
                          {isCurrent &&
                            (lang === "th" ? "(เครื่องนี้)" : "(This device)")}
                        </p>
                        <span className="rounded-full bg-ms-cream px-2 py-0.5 text-[10px] font-semibold uppercase text-ms-forest">
                          {dev.role}
                        </span>
                      </div>
                      <p className="inline-flex items-center gap-1 text-xs text-ms-muted">
                        <span>
                          {lang === "th"
                            ? `${count} โพสต์ • แตะเพื่อดูโพสต์`
                            : `${count} posts • Tap to view`}
                        </span>
                        <ChevronRight className="h-3 w-3" />
                      </p>
                    </div>
                  </Link>

                  {isOwner && !isCurrent && (
                    <button
                      type="button"
                      onClick={() => setRemoveDeviceTarget(dev)}
                      title={lang === "th" ? "ลบบัญชีเครื่องนี้" : "Delete device"}
                      className="shrink-0 rounded-lg border border-red-200 p-1.5 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* Account Members List */}
      <Card>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-ms-forest" />
          <h2 className="text-base font-bold text-ms-charcoal">
            {lang === "th"
              ? `สมาชิกบัญชีครอบครัว (${members.length})`
              : `Family Accounts (${members.length})`}
          </h2>
        </div>

        <ul className="mt-4 divide-y divide-ms-border">
          {members.map((member) => {
            const name =
              member.profile?.display_name ||
              member.profile?.email?.split("@")[0] ||
              "สมาชิก";
            const isSelf = member.user_id === currentUserId;
            const postCount = postCountsByAuthor[member.user_id] ?? 0;

            return (
              <li
                key={member.user_id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Link
                  href={`/family/${encodeURIComponent(member.user_id)}`}
                  className="group flex min-w-0 flex-1 items-center gap-3"
                >
                  {member.profile?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.profile.avatar_url}
                      alt={name}
                      className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-ms-border"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ms-cream text-xs font-bold text-ms-forest">
                      {name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-ms-charcoal group-hover:text-ms-forest">
                        {name} {isSelf && (lang === "th" ? "(คุณ)" : "(You)")}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          member.role === "owner"
                            ? "bg-ms-forest text-white"
                            : "bg-ms-cream text-ms-muted"
                        }`}
                      >
                        {member.role}
                      </span>
                    </div>
                    <p className="inline-flex items-center gap-1 truncate text-xs text-ms-muted">
                      <span>
                        {member.profile?.email} •{" "}
                        {lang === "th"
                          ? `${postCount} โพสต์`
                          : `${postCount} posts`}
                      </span>
                      <ChevronRight className="h-3 w-3" />
                    </p>
                  </div>
                </Link>

                {isOwner && !isSelf && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleRole(member)}
                      title="สลับสิทธิ์ Owner / Member"
                      className="rounded-lg border border-ms-border p-1.5 text-ms-muted hover:bg-ms-cream hover:text-ms-charcoal"
                    >
                      <Shield className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(member)}
                      title="นำออกจากครอบครัว"
                      className="rounded-lg border border-red-200 p-1.5 text-red-500 hover:bg-red-50"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Owner Invite Section */}
      {isOwner && (
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-ms-forest" />
            <h2 className="text-base font-bold text-ms-charcoal">
              {lang === "th" ? "เชิญสมาชิกใหม่เข้าครอบครัว" : "Invite Family Member"}
            </h2>
          </div>

          <form onSubmit={handleCreateInvite} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder={
                  lang === "th"
                    ? "อีเมลผู้รับเชิญ (ไม่บังคับ)"
                    : "Email (optional)"
                }
                className="sm:col-span-2 rounded-xl border border-ms-border bg-ms-bg px-3 py-2 text-sm text-ms-charcoal outline-none focus:border-ms-forest focus:bg-ms-surface"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                className="rounded-xl border border-ms-border bg-ms-bg px-3 py-2 text-sm text-ms-charcoal outline-none focus:border-ms-forest focus:bg-ms-surface"
              >
                <option value="member">Member</option>
                <option value="owner">Owner</option>
              </select>
            </div>

            <Button type="submit" loading={creatingInvite} className="w-full">
              <Ticket className="h-4 w-4" />
              {lang === "th"
                ? "สร้างลิงก์ / รหัสเชิญ"
                : "Generate Invite Link"}
            </Button>
          </form>

          {invites.length > 0 && (
            <div className="space-y-2 border-t border-ms-border pt-3">
              <p className="text-xs font-medium text-ms-muted">
                {lang === "th" ? "รายการคำเชิญล่าสุด" : "Recent Invites"}
              </p>
              <ul className="space-y-2">
                {invites.map((inv) => {
                  const used = Boolean(inv.used_at);
                  const expired = new Date(inv.expires_at) < new Date();
                  return (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-ms-border bg-ms-bg px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-ms-charcoal">
                            {inv.code}
                          </span>
                          <span className="rounded bg-ms-cream px-1.5 py-0.5 text-[10px] font-medium text-ms-forest">
                            {inv.role}
                          </span>
                          {used ? (
                            <span className="text-ms-forest">ใช้แล้ว</span>
                          ) : expired ? (
                            <span className="text-red-500">หมดอายุ</span>
                          ) : (
                            <span className="text-ms-muted">รอใช้งาน</span>
                          )}
                        </div>
                        {inv.email && (
                          <p className="truncate text-[11px] text-ms-muted">
                            {inv.email}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {!used && !expired && (
                          <button
                            type="button"
                            onClick={() => handleCopyInvite(inv)}
                            className="inline-flex items-center gap-1 rounded-lg border border-ms-border bg-ms-surface px-2.5 py-1 text-[11px] font-medium text-ms-charcoal hover:bg-ms-cream"
                          >
                            {copiedId === inv.id ? (
                              <>
                                <Check className="h-3 w-3 text-ms-forest" />
                                คัดลอกแล้ว
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                คัดลอกลิงก์
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteInvite(inv.id)}
                          aria-label="ลบคำเชิญ"
                          className="rounded-lg p-1.5 text-ms-muted hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>
      )}

      <ConfirmModal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemoveMember}
        title={lang === "th" ? "ลบบัญชีสมาชิกที่เกิน" : "Remove Account"}
        description={
          lang === "th"
            ? `ต้องการนำบัญชี ${removeTarget?.profile?.display_name || removeTarget?.profile?.email || "สมาชิก"} ออกจากครอบครัวใช่ไหม?`
            : "Remove this account from the family?"
        }
      />

      <ConfirmModal
        open={Boolean(removeDeviceTarget)}
        onClose={() => setRemoveDeviceTarget(null)}
        onConfirm={handleConfirmRemoveDevice}
        title={lang === "th" ? "ลบชื่อสมาชิกเครื่องที่เกิน" : "Remove Device"}
        description={
          lang === "th"
            ? `ต้องการลบ "${removeDeviceTarget?.display_name ?? ""}" ออกจากรายชื่อสมาชิกใช่ไหม? (โพสต์เดิมจะยังคงอยู่)`
            : `Remove "${removeDeviceTarget?.display_name ?? ""}" from the family list?`
        }
      />
    </div>
  );
}
