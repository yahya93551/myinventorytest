//lib/supabase.ts
import { createLazySupabaseClient } from "@/lib/lazySupabaseClient";

export const supabase = createLazySupabaseClient({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  errorMessage:
    "Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
});
