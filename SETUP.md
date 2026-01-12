# Schedule Blueprint - Setup Guide

## Quick Start

Follow these steps to get your Schedule Blueprint app running:

### 1. Configure Environment Variables

Update your `.env` file with real Supabase credentials:

```bash
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_ANON_KEY
SITE_URL=http://localhost:3000
```

Get these values from your Supabase dashboard:

- Go to **Settings** → **API**
- Copy **Project URL** → `SUPABASE_URL`
- Copy **anon public** key → `SUPABASE_ANON_KEY`

### 2. Set Up Database

1. Open your Supabase project dashboard
2. Go to **SQL Editor**
3. Click **New Query**
4. Copy and paste the entire contents of `schema.sql`
5. Click **Run** to execute the migration

This creates:

- `activities` table (reusable activity templates)
- `activity_slots` table (scheduled instances)
- Row Level Security policies (users can only see their own data)
- Overlap prevention (no conflicting time slots)

### 3. Configure OAuth Providers

The app supports multiple authentication methods:

- **Email/Password** (enabled by default)
- **Google OAuth** (optional)
- **GitHub OAuth** (optional)

#### Email/Password Setup

Email/password authentication works out of the box! Just make sure in your Supabase dashboard:

1. Go to **Authentication** → **Providers**
2. Find **Email** and ensure it's enabled
3. (Optional) Disable "Confirm email" if you want users to sign in immediately without email verification

#### Google OAuth Setup (Optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure consent screen if prompted
6. Application type: **Web application**
7. Add authorized redirect URI: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
8. Copy **Client ID** and **Client Secret**
9. In Supabase dashboard:
   - Go to **Authentication** → **Providers**
   - Find **Google** and enable it
   - Paste Client ID and Client Secret
   - Save

#### GitHub OAuth Setup (Optional)

1. Go to [GitHub Settings → Developer settings](https://github.com/settings/developers)
2. Click **New OAuth App**
3. Fill in:
   - Application name: `Schedule Blueprint`
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
4. Click **Register application**
5. Copy **Client ID**
6. Generate a new **Client Secret** and copy it
7. In Supabase dashboard:
   - Go to **Authentication** → **Providers**
   - Find **GitHub** and enable it
   - Paste Client ID and Client Secret
   - Save

### 4. Configure Session Settings (Optional but Recommended)

For longer-lived sessions with OAuth:

1. In Supabase dashboard, go to **Authentication** → **Settings**
2. Under **Session**, configure:
   - **JWT Expiry Limit**: `604800` (7 days)
   - Enable **Refresh Token Rotation**
   - Enable **Reuse Interval**: `10` seconds
3. Click **Save**

### 5. Run the Application

```bash
bun run --hot src/index.ts
```

Visit `http://localhost:3000` in your browser.

## Testing the App

1. **Sign in**:
   - Enter your email and password, then click "Sign In" to log in
   - Or click "Create Account" to sign up with a new account
   - Or use "Continue with Google" or "Continue with GitHub" for OAuth
2. **View example schedule**: New users automatically get a sample Monday schedule
3. **Navigate days**: Click day tabs at the top
4. **Edit activity**: Click on any activity description and type to edit
5. **Move activity**: Drag an activity block to a new time slot
6. **Delete activity**: Hover over an activity and click the ✕ button
7. **Duplicate activity**: Hover over an activity and click the ⎘ button

## Troubleshooting

### "Invalid credentials" error

- Double-check your `.env` file has the correct Supabase URL and anon key
- Make sure there are no trailing spaces in the environment variables
- For email/password login, verify the credentials are correct

### Email confirmation

- By default, Supabase requires email confirmation for new signups
- To disable this, go to **Authentication** → **Providers** → **Email** and turn off "Confirm email"
- Check your email inbox (and spam folder) for the confirmation link

### OAuth redirect error

- Verify the redirect URI in Google/GitHub matches exactly: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
- Make sure OAuth providers are enabled in Supabase dashboard

### Database errors

- Ensure you ran the entire `schema.sql` migration
- Check Supabase logs in **Database** → **Logs**

### Styling issues

- Make sure the CSS file is being served: check browser network tab for `/styles/main.css`
- Clear browser cache and hard refresh (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)

### TypeScript errors in IDE

- The `.ts` route files contain JSX which may show false-positive errors in some IDEs
- The app will run correctly with `bun run --hot src/index.ts`
- JSX is properly configured in `tsconfig.json`

## Next Steps

### Customization Ideas

1. **Add more activity colors**: Edit `src/lib/seed-data.ts` to add more color options
2. **Customize time range**: Modify the time grid in `src/components/TimeSlotGrid.tsx`
3. **Add activity categories**: Extend the `activities` table with a category column
4. **Weekly view**: Create a new component showing all 7 days side-by-side
5. **Export schedule**: Add functionality to export schedule as PDF or calendar format

### Production Deployment

When deploying to production:

1. Update `SITE_URL` in `.env` to your production domain
2. Update OAuth redirect URIs in Google/GitHub to use production domain
3. Add production callback URL in Supabase:
   - Go to **Authentication** → **URL Configuration**
   - Add your production URL to **Redirect URLs**
4. Consider using environment variables for different environments

## Support

For issues or questions:

- Check the Supabase documentation: https://supabase.com/docs
- Review Hono documentation: https://hono.dev
- Check HTMX documentation: https://htmx.org

Enjoy planning your schedule! 📅✨
