import { SignJWT, jwtVerify } from 'jose'
import type { NextRequest } from 'next/server'

function getSecret() {
  const secret =
    process.env.ADMIN_SECRET ?? 'dev-insecure-default-MUST-change-in-production'
  return new TextEncoder().encode(secret)
}

/** Create a signed 8-hour admin JWT. */
export async function createAdminToken(username: string): Promise<string> {
  return new SignJWT({ username, role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(getSecret())
}

/** Verify a raw token string. Returns true if valid and not expired. */
export async function verifyAdminToken(token: string): Promise<boolean> {
  try {
    await jwtVerify(token, getSecret())
    return true
  } catch {
    return false
  }
}

/**
 * Helper for middleware and API route handlers.
 * Reads the `admin_session` cookie from the incoming request.
 */
export async function verifyAdminRequest(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get('admin_session')?.value
  if (!token) return false
  return verifyAdminToken(token)
}
