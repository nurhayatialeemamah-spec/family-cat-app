import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { CreatePostForm } from "@/components/posts/CreatePostForm";
import { FeedSkeleton } from "@/components/ui/Skeleton";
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
      deviceId={context.deviceId}
      hasDeviceProfile={Boolean(context.deviceProfile)}
      initialCats={(cats as Cat[] | null) ?? []}
    />
  );
}

export default function UploadPage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <UploadContent />
    </Suspense>
  );
}
