import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { CatsManager } from "@/components/cats/CatsManager";
import type { Cat } from "@/types/database";

async function CatsContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const { data: cats } = await supabase
    .from("cats")
    .select("*")
    .order("name", { ascending: true });

  return (
    <CatsManager
      currentUserId={context.userId}
      isOwner={context.member?.role === "owner"}
      initialCats={(cats as Cat[] | null) ?? []}
    />
  );
}

export default function CatsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-amber-100 bg-white" />
      }
    >
      <CatsContent />
    </Suspense>
  );
}
