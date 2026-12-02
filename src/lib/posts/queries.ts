import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Cat,
  PostPhoto,
  PostWithRelations,
  Profile,
} from "@/types/database";

export interface FetchFeedResult {
  posts: PostWithRelations[];
  hasMore: boolean;
}

interface RawPostRow {
  id: string;
  author_id: string;
  caption: string | null;
  created_at: string;
  updated_at: string;
  author: Profile | Profile[] | null;
  photos: PostPhoto[] | null;
  post_cats: Array<{ cat: Cat | Cat[] | null }> | null;
  post_likes: Array<{ user_id: string }> | null;
  post_comments: Array<{ id: string }> | null;
  post_favorites: Array<{ user_id: string }> | null;
}

export async function fetchFamilyPosts(
  supabase: SupabaseClient,
  currentUserId: string,
  { page = 0, pageSize = 10 }: { page?: number; pageSize?: number } = {}
): Promise<FetchFeedResult> {
  const from = page * pageSize;
  // Fetch one extra row to determine whether another page exists.
  const to = from + pageSize;

  const { data, error } = await supabase
    .from("posts")
    .select(
      `
      id,
      author_id,
      caption,
      created_at,
      updated_at,
      author:profiles!posts_author_id_fkey (
        id,
        email,
        display_name,
        avatar_url,
        created_at,
        updated_at
      ),
      photos:post_photos (
        id,
        post_id,
        storage_path,
        public_url,
        display_order,
        created_at
      ),
      post_cats (
        cat:cats (
          id,
          name,
          nickname,
          breed,
          birth_date,
          bio,
          avatar_url,
          created_by,
          created_at
        )
      ),
      post_likes ( user_id ),
      post_comments ( id ),
      post_favorites ( user_id )
    `
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as unknown as RawPostRow[];
  const hasMore = rows.length > pageSize;
  const sliced = hasMore ? rows.slice(0, pageSize) : rows;

  const posts: PostWithRelations[] = sliced.map((row) => {
    const authorRecord = Array.isArray(row.author)
      ? row.author[0]
      : row.author;

    const fallbackAuthor: Profile = {
      id: row.author_id,
      email: "",
      display_name: "สมาชิกครอบครัว",
      avatar_url: null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };

    const photos = [...(row.photos ?? [])].sort(
      (a, b) => a.display_order - b.display_order
    );

    const cats: Cat[] = (row.post_cats ?? [])
      .map((entry) => (Array.isArray(entry.cat) ? entry.cat[0] : entry.cat))
      .filter((c): c is Cat => Boolean(c));

    const likes = row.post_likes ?? [];
    const comments = row.post_comments ?? [];
    const favorites = row.post_favorites ?? [];

    return {
      id: row.id,
      author_id: row.author_id,
      caption: row.caption,
      created_at: row.created_at,
      updated_at: row.updated_at,
      author: authorRecord ?? fallbackAuthor,
      photos,
      cats,
      likes_count: likes.length,
      comments_count: comments.length,
      liked_by_me: likes.some((l) => l.user_id === currentUserId),
      favorited_by_me: favorites.some((f) => f.user_id === currentUserId),
    };
  });

  return { posts, hasMore };
}
