import { createMiddleware } from 'hono/factory';
import { createClient } from '../lib/supabase';
import type { User } from '../types';

/**
 * Authentication middleware - validates JWT and protects routes
 * Redirects to /auth if user is not authenticated
 */
export const requireAuth = createMiddleware(async (c, next) => {
  const supabase = createClient(c);

  // Use getClaims() for server-side validation (validates JWT signature)
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    // If this is an HTMX request, return a redirect header
    if (c.req.header('HX-Request')) {
      c.header('HX-Redirect', '/auth');
      return c.text('Unauthorized', 401);
    }
    // Otherwise, redirect normally
    return c.redirect('/auth');
  }

  // Store user in context for use in route handlers
  const user: User = {
    sub: data.claims.sub,
    email: data.claims.email,
    user_metadata: data.claims.user_metadata as any,
  };

  c.set('user', user);

  await next();
});

/**
 * Optional auth middleware - sets user in context if authenticated, but doesn't block
 */
export const optionalAuth = createMiddleware(async (c, next) => {
  const supabase = createClient(c);

  const { data } = await supabase.auth.getClaims();

  if (data?.claims?.sub) {
    const user: User = {
      sub: data.claims.sub,
      email: data.claims.email,
      user_metadata: data.claims.user_metadata as any,
    };
    c.set('user', user);
  }

  await next();
});
