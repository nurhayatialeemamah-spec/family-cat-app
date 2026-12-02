import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { CreatePostForm } from "@/components/posts/CreatePostForm";
import type { Cat } from "@/types/database";

async function UploadContent() {
  const context = await getFamilyContext();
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
