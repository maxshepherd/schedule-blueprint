# Developer Reference - Schedule Blueprint

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Project Structure](#project-structure)
5. [Database Schema](#database-schema)
6. [Authentication](#authentication)
7. [Routes & API Endpoints](#routes--api-endpoints)
8. [Components](#components)
9. [Styling System](#styling-system)
10. [HTMX Integration](#htmx-integration)
11. [Client-Side Features](#client-side-features)
12. [Development Workflow](#development-workflow)
13. [Common Tasks](#common-tasks)

---

## Overview

Schedule Blueprint is a full-stack web application for weekly schedule management built with:

- **Bun** runtime
- **Hono** web framework
- **Supabase** backend (PostgreSQL + Auth)
- **HTMX** for dynamic interactions
- **JSX** for templating (Hono/JSX)

The app allows users to create, edit, and manage daily activities with drag-and-drop functionality, inline editing, and automatic time calculations.

---

## Tech Stack

| Technology     | Purpose                                          |
| -------------- | ------------------------------------------------ |
| **Bun**        | Runtime environment (fast JavaScript/TypeScript) |
| **Hono**       | Lightweight web framework for routing and SSR    |
| **Supabase**   | PostgreSQL database + Authentication             |
| **HTMX**       | Dynamic HTML updates without full page reloads   |
| **TypeScript** | Type-safe development                            |
| **Hono/JSX**   | Server-side rendering with JSX                   |
| **CSS**        | Vanilla CSS with CSS variables                   |

---

## Architecture

### High-Level Flow

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ HTTP/HTMX
       ▼
┌─────────────────┐
│   Hono Server   │ ← Session Middleware
│   (src/index.ts)│
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌────────┐ ┌────────┐
│  Auth  │ │Schedule│
│ Routes │ │ Routes │
└───┬────┘ └───┬────┘
    │          │
    └────┬─────┘
         ▼
    ┌─────────┐
    │Supabase │
    │ Client  │
    └────┬────┘
         │
         ▼
    ┌─────────┐
    │PostgreSQL│
    │   RLS   │
    └─────────┘
```

### Request Flow

1. **Session Middleware** (`src/middleware/session.ts`) - Refreshes auth tokens
2. **Auth Middleware** (`src/middleware/auth.ts`) - Validates JWT for protected routes
3. **Route Handlers** - Process requests and interact with Supabase
4. **Components** - Render JSX templates with data
5. **HTMX** - Updates specific page sections without full reload

---

## Project Structure

```
schedule-blueprint/
├── src/
│   ├── index.ts              # App entry point, route mounting
│   ├── components/           # JSX components for rendering
│   │   ├── AuthPage.tsx      # Login/signup page
│   │   ├── Layout.tsx        # Base HTML layout
│   │   ├── ScheduleView.tsx  # Main schedule container
│   │   └── TimeSlotGrid.tsx  # 24-hour grid with activities
│   ├── lib/
│   │   ├── supabase.ts       # Supabase client creation
│   │   └── seed-data.ts      # Example data seeding
│   ├── middleware/
│   │   ├── auth.ts           # JWT validation middleware
│   │   └── session.ts        # Token refresh middleware
│   ├── routes/
│   │   ├── auth.tsx          # Auth endpoints (login/signup/OAuth)
│   │   └── schedule.tsx      # Schedule CRUD operations
│   ├── styles/
│   │   └── main.css          # All application styles
│   └── types/
│       └── index.ts          # TypeScript type definitions
├── .env                      # Environment variables
├── schema.sql                # Database schema
├── package.json
├── tsconfig.json
├── README.md
├── SETUP.md
└── DEVELOPER_REFERENCE.md
```

---

## Database Schema

### Tables

#### `activities`

Reusable activity templates with colors.

| Column        | Type        | Description               |
| ------------- | ----------- | ------------------------- |
| `id`          | UUID        | Primary key               |
| `user_id`     | UUID        | Foreign key to auth.users |
| `description` | TEXT        | Activity name             |
| `color`       | TEXT        | Hex color code            |
| `created_at`  | TIMESTAMPTZ | Creation timestamp        |

#### `activity_slots`

Scheduled instances of activities.

| Column        | Type        | Description               |
| ------------- | ----------- | ------------------------- |
| `id`          | UUID        | Primary key               |
| `activity_id` | UUID        | Foreign key to activities |
| `user_id`     | UUID        | Foreign key to auth.users |
| `day_of_week` | TEXT        | monday-sunday             |
| `start_time`  | TIME        | HH:MM format              |
| `end_time`    | TIME        | HH:MM format              |
| `created_at`  | TIMESTAMPTZ | Creation timestamp        |

### Constraints & Triggers

- **Time Validation**: `end_time > start_time`
- **Overlap Prevention**: Trigger function prevents overlapping slots
- **Unique Index**: Prevents duplicate slots at same time
- **RLS Policies**: Users can only access their own data

---

## Authentication

### Flow

1. **Session Middleware** runs on every request

   - Creates Supabase client with cookie handling
   - Automatically refreshes expired tokens
   - Sets cookies for session persistence

2. **Auth Middleware** (`requireAuth`) protects schedule routes
   - Validates JWT using `getClaims()`
   - Extracts user info from JWT claims
   - Redirects to `/auth` if invalid
   - Stores user in context: `c.set('user', user)`

### Supported Methods

- **Email/Password**: Standard signup/login
- **Google OAuth**: Social login via Supabase
- **GitHub OAuth**: Social login via Supabase

### User Seeding

New users automatically get example activities seeded via `seedUserData()` in `src/lib/seed-data.ts`.

---

## Routes & API Endpoints

### Authentication Routes (`/auth`)

| Method | Path             | Description                        |
| ------ | ---------------- | ---------------------------------- |
| GET    | `/auth`          | Show login page                    |
| POST   | `/auth/signup`   | Create account with email/password |
| POST   | `/auth/login`    | Sign in with email/password        |
| GET    | `/auth/google`   | Initiate Google OAuth              |
| GET    | `/auth/github`   | Initiate GitHub OAuth              |
| GET    | `/auth/callback` | OAuth callback handler             |
| POST   | `/auth/logout`   | Sign out user                      |

### Schedule Routes (`/`)

| Method | Path                  | Description                 | Response               |
| ------ | --------------------- | --------------------------- | ---------------------- |
| GET    | `/`                   | Main schedule page          | Full HTML page         |
| GET    | `/schedule/:day`      | Get activities for day      | Activity blocks (HTMX) |
| GET    | `/slot/new`           | Show add activity form      | Modal form HTML        |
| POST   | `/slot`               | Create new activity         | Success/error message  |
| PATCH  | `/slot/:id`           | Update activity description | Status text            |
| PATCH  | `/slot/:id/move`      | Move activity to new time   | Status text            |
| DELETE | `/slot/:id`           | Delete activity             | Empty response         |
| POST   | `/slot/:id/duplicate` | Copy to other days          | Success message        |

---

## Components

### Layout (`src/components/Layout.tsx`)

Base HTML wrapper with:

- Meta tags
- CSS link
- HTMX script
- Body content slot

**Props:**

- `title?: string` - Page title
- `children: any` - Page content

### AuthPage (`src/components/AuthPage.tsx`)

Login/signup page with:

- Email/password form
- OAuth buttons (Google, GitHub)
- Error display

**Props:**

- `error?: string` - Error message to display

### ScheduleView (`src/components/ScheduleView.tsx`)

Main app container with:

- App header with user info
- Day navigation tabs
- Schedule content area
- Modal container
- Drag-and-drop script

**Props:**

- `user: User` - Current user
- `currentDay: DayOfWeek` - Active day
- `children: any` - Time grid content

### TimeSlotGrid (`src/components/TimeSlotGrid.tsx`)

24-hour schedule grid with:

- Time labels (hourly)
- Activity blocks
- Timeline guide indicator
- Fixed slide-out add button
- Auto-scroll to current time

**Props:**

- `slots: SlotWithActivity[]` - Activities to display
- `day: DayOfWeek` - Current day

---

## Styling System

### CSS Variables

Defined in `:root` for easy theming:

```css
--primary: #3b82f6;
--primary-dark: #2563eb;
--danger: #ef4444;
--gray-*: Various grays
--shadow-*: Shadow levels
--radius: 8px;
--transition: 0.2s ease;
```

### Key Measurements

- **Time Grid**:

  - Each 15-min slot: `40px` height
  - Time labels: `160px` height (4 slots)
  - 96 total rows (24 hours × 4 quarters)

- **Layout**:
  - Max width: `800px`
  - Time column: `60px`
  - Gap: `1rem`

### Responsive Breakpoints

- Mobile: `< 640px`
- Tablet: `640px - 768px`
- Desktop: `> 768px`

---

## HTMX Integration

### Key Attributes Used

- `hx-get` - Load content via GET
- `hx-post` - Submit form via POST
- `hx-patch` - Update via PATCH
- `hx-delete` - Delete via DELETE
- `hx-target` - Where to place response
- `hx-swap` - How to swap content
- `hx-trigger` - When to fire request
- `hx-push-url` - Update browser URL

### Custom Events

- `activityUpdated` - Triggered after slot changes to refresh grid

### Example Pattern

```tsx
<button hx-get="/schedule/monday" hx-target=".activity-container" hx-swap="innerHTML" hx-push-url="/?day=monday">
  Monday
</button>
```

---

## Client-Side Features

### Drag and Drop

Located in `ScheduleView.tsx` script:

1. **Drag Start** - Store dragged element and slot ID
2. **Drop** - Calculate new time from Y position
3. **Update** - Send PATCH to `/slot/:id/move`
4. **Refresh** - Trigger `activityUpdated` event

### Slide-Out Add Form

Located in `TimeSlotGrid.tsx` script:

**Features:**

- Fixed position at bottom-right
- Slides open on click
- Auto-calculates time from viewport middle
- Shows guideline on hover
- Pre-fills start time and end time (+30 mins)
- 15-minute increments enforced

**Functions:**

- `getTimeAtViewportMiddle()` - Calculates current viewing time
- `getEndTime(startTime)` - Adds 30 minutes
- Timeline guide positioning

### Inline Editing

Description fields use `contenteditable`:

```tsx
<div
  contenteditable={true}
  onblur="htmx.ajax('PATCH', '/slot/:id', { values: { description: this.textContent } })"
>
```

---

## Development Workflow

### Setup

1. Clone repository
2. Copy `.env.example` to `.env`
3. Add Supabase credentials
4. Run database migration (schema.sql)
5. Install: `bun install`
6. Start: `bun run dev`

### Development Server

```bash
bun run dev
```

- Runs on `http://localhost:3000`
- Hot reload enabled via `--hot` flag
- Watches all TypeScript/JSX files

### Environment Variables

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SITE_URL=http://localhost:3000
```

---

## Common Tasks

### Adding a New Activity Field

1. **Update Schema** (`schema.sql`):

```sql
ALTER TABLE activities ADD COLUMN new_field TEXT;
```

2. **Update Types** (`src/types/index.ts`):

```typescript
export interface Activity {
  // ... existing fields
  new_field?: string;
}
```

3. **Update Form** (`src/routes/schedule.tsx`):

```tsx
<input name="new_field" />
```

4. **Update Handler**:

```typescript
const newField = body.new_field as string;
// Include in insert/update
```

### Adding a New Route

1. **Create Route Handler** (`src/routes/schedule.tsx`):

```typescript
schedule.get('/my-route', async (c) => {
  const user = c.get('user') as User;
  // Handle request
  return c.html(<MyComponent />);
});
```

2. **Add Component** (`src/components/MyComponent.tsx`):

```tsx
export const MyComponent: FC = () => {
  return <div>My content</div>;
};
```

### Modifying Time Grid

All grid calculations based on:

- 1 hour = 4 rows = 160px
- 15 minutes = 1 row = 40px
- Grid positioning: `grid-row: start / span duration`

**Helper Functions**:

```typescript
function timeToGridRow(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 4 + minute / 15 + 1;
}

function calculateRowSpan(start: string, end: string): number {
  return timeToGridRow(end) - timeToGridRow(start);
}
```

### Adding New Styles

1. Follow existing patterns in `src/styles/main.css`
2. Use CSS variables for colors
3. Group related styles with section comments
4. Maintain responsive breakpoints

### Testing Database Queries

Use Supabase dashboard SQL editor to test queries before implementing in code.

---

## Key Design Decisions

1. **Server-Side Rendering**: Hono/JSX generates HTML on server for fast initial loads
2. **HTMX over SPA**: Reduces JavaScript bundle, simpler state management
3. **Row-Level Security**: Database-level data isolation per user
4. **Cookie-Based Auth**: SSR-friendly authentication with automatic refresh
5. **Grid CSS**: Native CSS Grid for precise time slot positioning
6. **15-Minute Slots**: Balances precision with UI simplicity
7. **Inline Editing**: Reduces modal overhead for quick updates
8. **Drag-and-Drop**: Native browser APIs for better performance

---

## Performance Considerations

- **Lazy Loading**: Only current day's activities loaded
- **Token Refresh**: Automatic via middleware, transparent to routes
- **HTMX Swap**: Only updates changed sections, not full page
- **CSS Grid**: Hardware-accelerated, efficient for large grids
- **Index Optimization**: Database indexes on user_id and day_of_week

---

## Security Notes

- **JWT Validation**: Server-side via `getClaims()`
- **RLS Policies**: Database-level enforcement
- **CSRF**: Cookies use SameSite attribute
- **XSS**: JSX auto-escapes content
- **Overlap Prevention**: Database trigger + API validation

---

## Troubleshooting

### Activities Not Showing

1. Check user is authenticated: `c.get('user')`
2. Verify RLS policies allow read access
3. Check database has activities for user
4. Inspect Network tab for HTMX requests

### Time Alignment Issues

1. Verify `.time-labels`: `repeat(24, 160px)`
2. Verify `.activity-container`: `repeat(96, 40px)`
3. Check padding values match
4. Ensure `timeToGridRow()` calculation is correct

### Auth Errors

1. Verify `.env` has correct Supabase credentials
2. Check Supabase dashboard for auth provider settings
3. Ensure `SITE_URL` matches OAuth redirect configuration
4. Check cookie settings in middleware

---

## Future Enhancement Ideas

- [ ] Weekly view (all days at once)
- [ ] Activity templates/presets
- [ ] Recurring activities
- [ ] Activity categories/tags
- [ ] Export to calendar formats (iCal)
- [ ] Mobile app (React Native)
- [ ] Collaboration (shared schedules)
- [ ] Time tracking/analytics
- [ ] Dark mode
- [ ] Keyboard shortcuts

---

## Resources

- [Hono Documentation](https://hono.dev/)
- [HTMX Documentation](https://htmx.org/docs/)
- [Supabase Documentation](https://supabase.com/docs)
- [Bun Documentation](https://bun.sh/docs)

---

_Last Updated: January 12, 2026_
