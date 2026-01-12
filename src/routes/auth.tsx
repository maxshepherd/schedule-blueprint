import { Hono } from 'hono';
import { createClient } from '../lib/supabase';
import { seedUserData, userHasData } from '../lib/seed-data';
import { AuthPage } from '../components/AuthPage';
import type { TypedSupabaseClient } from '../types';

const auth = new Hono();

/**
 * Show login page
 */
auth.get('/', (c) => {
  const error = c.req.query('error');
  return c.html(<AuthPage error={error} />);
});

/**
 * Email/password signup
 */
auth.post('/signup', async (c) => {
  const body = await c.req.parseBody();
  const email = body.email as string;
  const password = body.password as string;

  if (!email || !password) {
    return c.redirect('/auth?error=Email and password are required');
  }

  const supabase = createClient(c);
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return c.redirect(`/auth?error=${encodeURIComponent(error.message)}`);
  }

  // If email confirmation is disabled, user is logged in immediately
  if (data.user && data.session) {
    const hasData = await userHasData(supabase as TypedSupabaseClient, data.user.id);
    if (!hasData) {
      await seedUserData(supabase as TypedSupabaseClient, data.user.id);
    }
    return c.redirect('/');
  }

  // Otherwise, show message about email confirmation
  return c.redirect('/auth?error=Please check your email to confirm your account');
});

/**
 * Email/password login
 */
auth.post('/login', async (c) => {
  const body = await c.req.parseBody();
  const email = body.email as string;
  const password = body.password as string;

  if (!email || !password) {
    return c.redirect('/auth?error=Email and password are required');
  }

  const supabase = createClient(c);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return c.redirect(`/auth?error=${encodeURIComponent(error.message)}`);
  }

  if (data.user) {
    const hasData = await userHasData(supabase as TypedSupabaseClient, data.user.id);
    if (!hasData) {
      await seedUserData(supabase as TypedSupabaseClient, data.user.id);
    }
  }

  return c.redirect('/');
});

/**
 * Initiate Google OAuth flow
 */
auth.get('/google', async (c) => {
  const supabase = createClient(c);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${process.env.SITE_URL}/auth/callback`,
    },
  });

  if (error) {
    return c.text('Authentication error', 500);
  }

  return c.redirect(data.url);
});

/**
 * Initiate GitHub OAuth flow
 */
auth.get('/github', async (c) => {
  const supabase = createClient(c);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: {
      redirectTo: `${process.env.SITE_URL}/auth/callback`,
    },
  });

  if (error) {
    return c.text('Authentication error', 500);
  }

  return c.redirect(data.url);
});

/**
 * OAuth callback handler
 * Exchanges code for session and seeds new users with example data
 */
auth.get('/callback', async (c) => {
  const code = c.req.query('code');

  if (!code) {
    return c.redirect('/auth');
  }

  const supabase = createClient(c);

  // Exchange code for session
  const {
    data: { user },
    error,
  } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !user) {
    console.error('Error exchanging code:', error);
    return c.redirect('/auth');
  }

  // Check if this is a new user and seed data if needed
  const hasData = await userHasData(supabase as TypedSupabaseClient, user.id);

  if (!hasData) {
    await seedUserData(supabase as TypedSupabaseClient, user.id);
  }

  return c.redirect('/');
});

/**
 * Logout endpoint
 */
auth.post('/logout', async (c) => {
  const supabase = createClient(c);
  await supabase.auth.signOut();
  return c.redirect('/auth');
});

export default auth;
