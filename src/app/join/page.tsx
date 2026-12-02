"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Cat, Ticket, LogOut, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function JoinFamilyPage() {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("accept_family_invite", {
      invite_code: inviteCode.trim(),
    });

    if (rpcError) {
      setError("รหัสเชิญไม่ถูกต้อง หรือหมดอายุแล้ว");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-amber-50 to-white px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border border-amber-100 bg-white p-6 shadow-xl shadow-amber-900/5 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Cat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-zinc-900">
              เข้าร่วมครอบครัว MY CATS
            </h1>
            <p className="text-xs text-zinc-500">
              กรอกรหัสเชิญที่ได้รับจากเจ้าของบ้านเพื่อเข้าดูรูปน้องแมว
            </p>
          </div>
        </div>

        <form onSubmit={handleJoin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="invite"
              className="mb-1.5 block text-sm font-medium text-zinc-700"
            >
              รหัสเชิญ (Invite Code)
            </label>
            <div className="relative">
              <Ticket className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="invite"
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="เช่น CAT-123456"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 py-2.5 pr-4 pl-10 text-sm text-zinc-900 uppercase outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-amber-500/25 transition hover:bg-amber-600 disabled:opacity-60"
          >
            {loading ? "กำลังตรวจสอบ..." : "ยืนยันเข้าร่วม"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-50"
        >
          <LogOut className="h-4 w-4" />
          ออกจากระบบ
        </button>
      </div>
    </div>
  );
}
