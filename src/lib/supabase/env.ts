const DEFAULT_SUPABASE_URL = "https://mzvhawzxgzocipgqfwzo.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_8lghPMhzAgmD9eXYKQl61Q_SVOdSzri";

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseEnv();

  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-id") &&
      !anonKey.includes("your-anon-public-key")
  );
}
