import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Service-role client. Server-side only — bypasses RLS. Used exclusively for
// admin user management and for signing artefact download URLs after an
// RLS-scoped visibility check has already passed.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
