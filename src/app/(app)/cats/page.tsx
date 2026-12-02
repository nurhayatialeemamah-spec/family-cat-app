import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { CatsManager } from "@/components/cats/CatsManager";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type { Cat } from "@/types/database";

async function CatsContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const [{ data: cats }, { data: postCatRows }] = await Promise.all([
    supabase.from("cats").select("*").order("name", { ascending: true }),
    supabase.from("post_cats").select("cat_id"),
  ]);

  const postCountsByCat: Record<string, number> = {};
  for (const row of postCatRows ?? []) {
    const id = row.cat_id as string;
    postCountsByCat[id] = (postCountsByCat[id] ?? 0) + 1;
  }

  return (
    <CatsManager
      currentUserId={context.userId}
      currentDeviceId={context.deviceProfile ? context.deviceId : null}
      currentDisplayName={context.displayName}
      isOwner={context.member?.role === "owner"}
      initialCats={(cats as Cat[] | null) ?? []}
      postCountsByCat={postCountsByCat}
    />
  );
}

export default function CatsPage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <CatsContent />
    </Suspense>
  );
}
