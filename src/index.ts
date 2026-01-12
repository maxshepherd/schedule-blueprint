import { Hono } from 'hono';
import { serveStatic } from 'hono/bun';
import { sessionMiddleware } from './middleware/session';
import authRoutes from './routes/auth.tsx';
import scheduleRoutes from './routes/schedule.tsx';

const app = new Hono();

// Apply session middleware globally for cookie-based auth
app.use('*', sessionMiddleware);

// Serve static files (CSS)
app.use('/styles/*', serveStatic({ root: './src' }));

// Mount routes
app.route('/auth', authRoutes);
app.route('/', scheduleRoutes);

export default app;
