import { createClient } from '@supabase/supabase-js'

/**
 * Supabase client that uses the service role key.
 * Bypasses RLS — only call this from server-side API routes.
 * NEVER expose this client or its key to the browser.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
