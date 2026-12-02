import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET() {
  const configured = isSupabaseConfigured();

  return NextResponse.json({
    ok: true,
    supabaseConfigured: configured,
    supabaseUrl: configured ? process.env.NEXT_PUBLIC_SUPABASE_URL : null,
  });
}
