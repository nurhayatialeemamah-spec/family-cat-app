export type MemberRole = "owner" | "member";

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  user_id: string;
  role: MemberRole;
  joined_at: string;
  profile?: Profile;
}

export interface FamilyInvite {
  id: string;
  code: string;
  email: string | null;
  role: MemberRole;
  created_by: string;
  used_by: string | null;
  used_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface Cat {
  id: string;
  name: string;
  nickname: string | null;
  breed: string | null;
  birth_date: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_by: string;
  created_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  caption: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostPhoto {
  id: string;
  post_id: string;
  storage_path: string;
  public_url: string;
  display_order: number;
  created_at: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export interface PostWithRelations extends Post {
  author: Profile;
  photos: PostPhoto[];
  cats: Cat[];
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  favorited_by_me: boolean;
}
