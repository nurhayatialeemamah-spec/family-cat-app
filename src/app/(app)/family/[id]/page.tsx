import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Camera, User } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { Card } from "@/components/ui/Card";
import { PostCard } from "@/components/feed/PostCard";
import { EmptyState } from "@/components/ui/StateDisplay";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type { Cat, DeviceProfile, Profile } from "@/types/database";

async function MemberPostsContent({ memberId }: { memberId: string }) {
  const decodedId = decodeURIComponent(memberId);
  const isDevice = decodedId.startsWith("dev_");

  const context = await getFamilyContext();
  const supabase = await createClient();

  const [identityRes, { posts }, { data: allCats }] = await Promise.all([
    isDevice
      ? supabase
          .from("device_profiles")
          .select("*")
          .eq("device_id", decodedId)
          .maybeSingle()
      : supabase
          .from("profiles")
          .select("*")
          .eq("id", decodedId)
          .maybeSingle(),
    fetchFamilyPosts(supabase, context.actorId, { page: 0, pageSize: 50 }),
    supabase.from("cats").select("*").order("name", { ascending: true }),
  ]);

  if (!identityRes.data) {
    notFound();
  }

  const deviceProfile = isDevice ? (identityRes.data as DeviceProfile) : null;
  const accountProfile = !isDevice ? (identityRes.data as Profile) : null;

  const displayName =
    deviceProfile?.display_name ||
    accountProfile?.display_name ||
    accountProfile?.email?.split("@")[0] ||
    "สมาชิกครอบครัว";
  const avatarUrl =
    deviceProfile?.avatar_url || accountProfile?.avatar_url || null;

  const memberPosts = posts.filter((p) =>
    isDevice ? p.device_id === decodedId : p.author_id === decodedId
  );

  return (
    <div className="space-y-4">
      <Link
        href="/family"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ms-muted hover:text-ms-charcoal"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับไปหน้าสมาชิก
      </Link>

      <Card>
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-ms-sage"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ms-cream text-ms-forest">
              <User className="h-7 w-7" />
            </div>
          )}

          <div>
            <h1 className="text-lg font-bold text-ms-charcoal">{displayName}</h1>
            <p className="text-xs text-ms-muted">
              {isDevice ? "สมาชิกจากมือถือ" : accountProfile?.email}
            </p>
            <p className="mt-1 text-xs font-medium text-ms-forest">
              โพสต์ทั้งหมด {memberPosts.length} รายการ
            </p>
          </div>
        </div>
      </Card>

      {memberPosts.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-6 w-6" />}
          title={`${displayName} ยังไม่ได้โพสต์รูปภาพ`}
          description="เมื่อสมาชิกท่านนี้แชร์ช่วงเวลาใหม่ โพสต์จะแสดงที่นี่"
        />
      ) : (
        <div className="space-y-4">
          {memberPosts.map((post) => (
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

export default async function MemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <MemberPostsContent memberId={id} />
    </Suspense>
  );
}
