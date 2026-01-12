import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { Context } from 'hono';
import type { Database } from '../types';

/**
 * Creates a Supabase client with cookie-based session management for server-side rendering.
 * Handles automatic token refresh and cookie synchronization.
 */
export function createClient(c: Context) {
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => {
        const cookieHeader = c.req.header('cookie');
        if (!cookieHeader) return [];

        return cookieHeader.split(';').map((cookie) => {
          const [name, ...rest] = cookie.trim().split('=');
          const value = rest.join('=');
          return { name, value };
        });
      },
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value, options }) => {
          c.header('Set-Cookie', serializeCookie(name, value, options), { append: true });
        });
      },
    },
  });
}

/**
 * Serializes a cookie with proper security options
 */
function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const parts = [`${name}=${encodeURIComponent(value)}`];

  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${options.maxAge}`);
  }

  if (options.domain) {
    parts.push(`Domain=${options.domain}`);
  }

  if (options.path) {
    parts.push(`Path=${options.path}`);
  }

  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }

  if (options.httpOnly) {
    parts.push('HttpOnly');
  }

  if (options.secure) {
    parts.push('Secure');
  }

  if (options.sameSite) {
    parts.push(`SameSite=${options.sameSite}`);
  }

  return parts.join('; ');
}
