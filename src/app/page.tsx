import { Cat, CheckCircle2, AlertCircle } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function Home() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-amber-50/40 px-4 py-12 text-zinc-900">
      <main className="w-full max-w-xl rounded-2xl border border-amber-200/80 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Cat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">MY CATS</h1>
            <p className="text-sm text-zinc-500">
              Family Cat Photo App — Phase 1 Setup
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="flex items-start gap-3">
            {supabaseReady ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            )}
            <div className="text-sm">
              <p className="font-medium text-zinc-900">
                {supabaseReady
                  ? "เชื่อมต่อค่า Environment ของ Supabase เรียบร้อยแล้ว"
                  : "รอใส่ค่า NEXT_PUBLIC_SUPABASE_ANON_KEY ใน .env.local"}
              </p>
              <p className="mt-1 text-zinc-600">
                {supabaseReady
                  ? "พร้อมสำหรับ Phase 2: สร้างตารางฐานข้อมูล, Storage Bucket และ RLS Policies"
                  : "คัดลอก Publishable / Anon Key จากหน้า Project Settings > API ใน Supabase มาใส่ใน .env.local แล้วรีสตาร์ทเซิร์ฟเวอร์"}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
