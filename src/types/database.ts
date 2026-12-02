// Database types will be expanded in Phase 2 once the Supabase schema is created.
export type MemberRole = "owner" | "member";

export interface FamilyProfile {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  role: MemberRole;
  created_at: string;
}
