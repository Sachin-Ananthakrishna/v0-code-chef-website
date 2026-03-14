import { createClient } from "@/lib/supabase/client"
import type { User } from "@supabase/supabase-js"

/**
 * Validates current user session.
 * Returns the user object if authenticated, null otherwise.
 * Should be used in components that need to verify authentication.
 */
export async function validateUserSession(): Promise<User | null> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.auth.getUser()

    if (error) {
      console.error("[Auth Check] Session validation error:", error.message)
      return null
    }

    return data?.user || null
  } catch (err) {
    console.error("[Auth Check] Unexpected error during validation:", err)
    return null
  }
}

/**
 * Checks if user is authenticated without throwing.
 * Returns boolean for simple auth state checks.
 */
export async function isAuthenticated(): Promise<boolean> {
  const user = await validateUserSession()
  return !!user
}

/**
 * Gets current user's ID if authenticated.
 * Useful for API calls that require user context.
 */
export async function getCurrentUserId(): Promise<string | null> {
  const user = await validateUserSession()
  return user?.id || null
}
