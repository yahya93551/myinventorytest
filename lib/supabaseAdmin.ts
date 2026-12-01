import { createLazySupabaseClient } from "@/lib/lazySupabaseClient";

export const supabaseAdmin = createLazySupabaseClient({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  key: process.env.SUPABASE_SERVICE_ROLE_KEY,
  errorMessage:
    "Missing Supabase admin environment variables. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
  auth: { persistSession: false },
});