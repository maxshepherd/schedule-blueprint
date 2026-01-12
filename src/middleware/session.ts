import { createMiddleware } from 'hono/factory';
import { createClient } from '../lib/supabase';

/**
 * Session middleware - refreshes auth tokens automatically on every request
 * Must be applied globally before any route handlers
 */
export const sessionMiddleware = createMiddleware(async (c, next) => {
  const supabase = createClient(c);

  // Getting the session automatically refreshes expired tokens
  await supabase.auth.getSession();

  // Store the client in context for use in route handlers
  c.set('supabase', supabase);

  await next();
});
