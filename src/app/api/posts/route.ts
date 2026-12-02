import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { DEVICE_COOKIE_NAME, GUEST_USER_ID } from "@/lib/family/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pageParam = Number.parseInt(searchParams.get("page") ?? "0", 10);
  const limitParam = Number.parseInt(searchParams.get("limit") ?? "10", 10);

  const page = Number.isNaN(pageParam) || pageParam < 0 ? 0 : pageParam;
  const pageSize =
    Number.isNaN(limitParam) || limitParam < 1 || limitParam > 30
      ? 10
      : limitParam;

  const supabase = await createClient();
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const actorId = user?.id ?? deviceId ?? GUEST_USER_ID;

  try {
    const result = await fetchFamilyPosts(supabase, actorId, {
      page,
      pageSize,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load posts";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
