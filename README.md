# Schedule Blueprint

A beautiful minimal flat-design schedule app for planning your weekly activities. Built with Hono, HTMX, Supabase, and vanilla CSS.

## Features

- 🔐 **Multiple Authentication Methods** - Email/password, Google OAuth, or GitHub OAuth
- 📅 **Weekly Schedule View** - Navigate between days of the week
- ⏰ **24-Hour Time Grid** - Scrollable view with 15-minute intervals
- ✏️ **Inline Editing** - Edit activity descriptions directly
- 🎨 **Color-Coded Activities** - Visual distinction for different activity types
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 🔄 **Drag & Drop** - Reposition activities by dragging to new time slots
- 📋 **Duplicate Activities** - Copy activities to other days
- 🚫 **Overlap Prevention** - Prevents scheduling conflicts
- 🌱 **Example Schedule** - New users get a sample schedule to start

## Tech Stack

- **Runtime:** Bun
- **Framework:** Hono (lightweight web framework)
- **Database:** Supabase (PostgreSQL with Row Level Security)
- **Auth:** Supabase Auth (Email/Password + OAuth)
- **Frontend:** HTMX + vanilla CSS
- **Templating:** JSX (Hono JSX)

## Setup

### 1. Prerequisites

- [Bun](https://bun.sh/) installed
- [Supabase account](https://supabase.com/)

### 2. Install Dependencies

```bash
bun install
```

### 3. Set Up Supabase

#### Create a new Supabase project

1. Go to [supabase.com](https://supabase.com/)
2. Create a new project
3. Wait for the database to initialize

#### Run the database migration

1. Copy the contents of `schema.sql`
2. In your Supabase dashboard, go to SQL Editor
3. Paste and execute the SQL

#### Configure OAuth providers

**Email/Password** (enabled by default - no setup required!)

**Google OAuth (Optional):**

1. Go to Authentication > Providers > Google
2. Enable Google provider
3. Add your Google OAuth credentials (create at [Google Cloud Console](https://console.cloud.google.com/))
4. Add authorized redirect URI: `https://your-project.supabase.co/auth/v1/callback`

**GitHub OAuth (Optional):**

1. Go to Authentication > Providers > GitHub
2. Enable GitHub provider
3. Add your GitHub OAuth app credentials (create at [GitHub Settings](https://github.com/settings/developers))
4. Add authorized redirect URI: `https://your-project.supabase.co/auth/v1/callback`

#### Configure session settings

1. Go to Authentication > Settings
2. Set "JWT Expiry Limit" to 604800 seconds (7 days) for longer sessions
3. Enable "Refresh Token Rotation"

### 4. Environment Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Update `.env` with your Supabase credentials:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SITE_URL=http://localhost:3000
```

Find these values in your Supabase dashboard under Settings > API.

### 5. Run the App

```bash
bun run --hot src/index.ts
```

The app will be available at `http://localhost:3000`

## Project Structure

```
schedule-blueprint/
├── src/
│   ├── components/        # JSX components
│   │   ├── AuthPage.tsx   # Authentication page (email + OAuth)
│   │   ├── Layout.tsx     # Base HTML layout
│   │   ├── ScheduleView.tsx
│   │   └── TimeSlotGrid.tsx
│   ├── lib/               # Utilities
│   │   ├── seed-data.ts   # Example schedule for new users
│   │   └── supabase.ts    # Supabase client factory
│   ├── middleware/        # Hono middleware
│   │   ├── auth.ts        # Authentication protection
│   │   └── session.ts     # Token refresh
│   ├── routes/            # Route handlers
│   │   ├── auth.tsx       # Auth flows (email + OAuth)
│   │   └── schedule.tsx   # Schedule CRUD operations
│   ├── styles/            # CSS
│   │   └── main.css       # Minimal flat design
│   ├── types/             # TypeScript types
│   │   └── index.ts       # Database & app types
│   └── index.ts           # Main app entry point
├── schema.sql             # Database schema
└── README.md
```

## Usage

### Authentication

1. **Email/Password**: Enter your email and password, then click "Sign In" or "Create Account"
2. **OAuth**: Click "Continue with Google" or "Continue with GitHub"
3. New users automatically get an example Monday schedule

### Managing Activities

- **View schedule:** Click day tabs to switch between days
- **Edit activity:** Click on activity description and type
- **Move activity:** Drag activity blocks to new time slots
- **Delete activity:** Hover over activity and click the ✕ button
- **Duplicate activity:** Hover over activity and click the ⎘ button to copy to all other days

### Navigation

- The schedule auto-scrolls to the current time on page load
- Scroll vertically to see the full 24-hour day
- Day tabs are sticky for easy navigation

## Development

### Hot Reload

The dev server runs with hot reload enabled:

```bash
bun run --hot src/index.ts
```

### Code Style

- Clean, minimal code following TypeScript best practices
- Functional components with clear separation of concerns
- Type-safe with comprehensive TypeScript types
- Row Level Security for data protection

## Security Notes

- All database access is protected with Row Level Security (RLS)
- OAuth tokens are stored in HTTP-only cookies
- JWT validation happens server-side using `getClaims()`
- User data is isolated - users can only access their own activities

## License

MIT
