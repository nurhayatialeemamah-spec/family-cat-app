"use client";

import { useState } from "react";
import {
  Users,
  Ticket,
  Copy,
  Check,
  Trash2,
  Shield,
  UserPlus,
  UserMinus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { FamilyInvite, FamilyMember, MemberRole } from "@/types/database";

interface FamilyManagerProps {
  currentUserId: string;
  isOwner: boolean;
  initialMembers: FamilyMember[];
  initialInvites: FamilyInvite[];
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
  isOwner,
  initialMembers,
  initialInvites,
}: FamilyManagerProps) {
  const [members, setMembers] = useState<FamilyMember[]>(initialMembers);
  const [invites, setInvites] = useState<FamilyInvite[]>(initialInvites);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!isOwner) return;

    setCreatingInvite(true);
    setError(null);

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
      setError("สร้างรหัสเชิญไม่สำเร็จ");
      setCreatingInvite(false);
      return;
    }

    setInvites((prev) => [data as FamilyInvite, ...prev]);
    setInviteEmail("");
    setCreatingInvite(false);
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
    }
  }

  async function handleRemoveMember(member: FamilyMember) {
    if (!isOwner || member.user_id === currentUserId) return;
    const name =
      member.profile?.display_name || member.profile?.email || "สมาชิก";
    if (!window.confirm(`ต้องการนำ ${name} ออกจากครอบครัวใช่ไหม?`)) {
      return;
    }

    const supabase = createClient();
    const { error: delError } = await supabase
      .from("family_members")
      .delete()
      .eq("user_id", member.user_id);

    if (!delError) {
      setMembers((prev) => prev.filter((m) => m.user_id !== member.user_id));
    }
  }

  return (
    <div className="space-y-5">
      {/* Members List */}
      <section className="rounded-2xl border border-amber-100 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-amber-500" />
          <h1 className="text-base font-bold text-zinc-900">
            สมาชิกในครอบครัว ({members.length})
          </h1>
        </div>

        <ul className="mt-4 divide-y divide-zinc-100">
          {members.map((member) => {
            const name =
              member.profile?.display_name ||
              member.profile?.email?.split("@")[0] ||
              "สมาชิก";
            const isSelf = member.user_id === currentUserId;

            return (
              <li
                key={member.user_id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-zinc-900">
                      {name} {isSelf && "(คุณ)"}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        member.role === "owner"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {member.role}
                    </span>
                  </div>
                  <p className="truncate text-xs text-zinc-400">
                    {member.profile?.email}
                  </p>
                </div>

                {isOwner && !isSelf && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleRole(member)}
                      title="สลับสิทธิ์ Owner / Member"
                      className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50"
                    >
                      <Shield className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member)}
                      title="นำออกจากครอบครัว"
                      className="rounded-lg border border-red-100 p-1.5 text-red-500 hover:bg-red-50"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Owner Invite Section */}
      {isOwner && (
        <section className="space-y-4 rounded-2xl border border-amber-100 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-bold text-zinc-900">
              เชิญสมาชิกใหม่เข้าครอบครัว
            </h2>
          </div>

          <form onSubmit={handleCreateInvite} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="อีเมลผู้รับเชิญ (ไม่บังคับ)"
                className="sm:col-span-2 rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-sm outline-none focus:border-amber-500 focus:bg-white"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                className="rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-sm outline-none focus:border-amber-500 focus:bg-white"
              >
                <option value="member">Member</option>
                <option value="owner">Owner</option>
              </select>
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={creatingInvite}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-600 disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              {creatingInvite ? "กำลังสร้างรหัสเชิญ..." : "สร้างลิงก์ / รหัสเชิญ"}
            </button>
          </form>

          {invites.length > 0 && (
            <div className="space-y-2 border-t border-zinc-100 pt-3">
              <p className="text-xs font-medium text-zinc-500">
                รายการคำเชิญล่าสุด
              </p>
              <ul className="space-y-2">
                {invites.map((inv) => {
                  const used = Boolean(inv.used_at);
                  const expired = new Date(inv.expires_at) < new Date();
                  return (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-zinc-900">
                            {inv.code}
                          </span>
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                            {inv.role}
                          </span>
                          {used ? (
                            <span className="text-emerald-600">ใช้แล้ว</span>
                          ) : expired ? (
                            <span className="text-red-500">หมดอายุ</span>
                          ) : (
                            <span className="text-amber-600">รอใช้งาน</span>
                          )}
                        </div>
                        {inv.email && (
                          <p className="truncate text-[11px] text-zinc-400">
                            สำหรับ: {inv.email}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {!used && !expired && (
                          <button
                            type="button"
                            onClick={() => handleCopyInvite(inv)}
                            title="คัดลอกลิงก์เชิญ"
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            {copiedId === inv.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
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
                          title="ลบคำเชิญ"
                          className="rounded-lg p-1.5 text-zinc-400 hover:text-red-500"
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
        </section>
      )}
    </div>
  );
}
