import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PawPrint } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { Card } from "@/components/ui/Card";
import { PostCard } from "@/components/feed/PostCard";
import { EmptyState } from "@/components/ui/StateDisplay";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type { Cat } from "@/types/database";

async function CatDetailContent({ catId }: { catId: string }) {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const [{ data: catData }, { posts }, { data: allCats }] = await Promise.all([
    supabase.from("cats").select("*").eq("id", catId).maybeSingle(),
    fetchFamilyPosts(supabase, context.actorId, { page: 0, pageSize: 50 }),
    supabase.from("cats").select("*").order("name", { ascending: true }),
  ]);

  if (!catData) {
    notFound();
  }

  const cat = catData as Cat;
  const catPosts = posts.filter((p) => p.cats.some((c) => c.id === cat.id));

  return (
    <div className="space-y-4">
      <Link
        href="/cats"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ms-muted hover:text-ms-charcoal"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้าน้องแมวของเรา
      </Link>

      <Card>
        <div className="flex items-start gap-4">
          {cat.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cat.avatar_url}
              alt={cat.name}
              className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-ms-sage"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-ms-cream text-ms-forest">
              <PawPrint className="h-8 w-8" />
            </div>
          )}

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ms-charcoal">{cat.name}</h1>
              {cat.nickname && (
                <span className="text-sm text-ms-muted">({cat.nickname})</span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-ms-muted">
              {cat.breed && <span>สายพันธุ์: {cat.breed}</span>}
              {cat.birth_date && <span>วันเกิด: {cat.birth_date}</span>}
              {cat.owner_name && <span>เจ้าของ: {cat.owner_name}</span>}
            </div>
            {cat.bio && (
              <p className="pt-1 text-sm leading-relaxed text-ms-charcoal/90">
                {cat.bio}
              </p>
            )}
          </div>
        </div>
      </Card>

      <h2 className="text-sm font-semibold text-ms-charcoal">
        ช่วงเวลาของ {cat.name} ({catPosts.length})
      </h2>

      {catPosts.length === 0 ? (
        <EmptyState
          icon={<PawPrint className="h-6 w-6" />}
          title={`ยังไม่มีโพสต์ของ ${cat.name}`}
          description="เวลาโพสต์รูป อย่าลืมแท็กชื่อน้องแมวเพื่อรวมไว้ในหน้านี้"
        />
      ) : (
        <div className="space-y-4">
          {catPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={context.userId}
              currentActorId={context.actorId}
              currentDeviceId={context.deviceProfile ? context.deviceId : null}
              isOwner={context.member?.role === "owner"}
              availableCats={(allCats as Cat[] | null) ?? []}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default async function CatDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <CatDetailContent catId={id} />
    </Suspense>
  );
}
