import { Suspense } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { CreatePostForm } from "@/components/posts/CreatePostForm";
import type { Cat } from "@/types/database";

async function UploadContent() {
  const context = await getFamilyContext();

  if (!context.isAuthenticated) {
    return (
      <div className="rounded-3xl border border-dashed border-amber-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <Camera className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-base font-semibold text-zinc-900">
          โพสต์รูปน้องแมว
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          เข้าสู่ระบบเมื่อพร้อมเพื่ออัปโหลดและแชร์รูปน้องแมวให้ครอบครัว
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-600"
        >
          เข้าสู่ระบบ
        </Link>
      </div>
    );
  }

  const supabase = await createClient();

  const { data: cats } = await supabase
    .from("cats")
    .select("*")
    .order("name", { ascending: true });

  return (
    <CreatePostForm
      userId={context.userId}
      initialCats={(cats as Cat[] | null) ?? []}
    />
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={
        <div className="h-80 animate-pulse rounded-2xl border border-amber-100 bg-white" />
      }
    >
      <UploadContent />
    </Suspense>
  );
}
