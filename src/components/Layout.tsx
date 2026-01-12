import type { FC } from 'hono/jsx';

interface LayoutProps {
  title?: string;
  children: any;
}

/**
 * Base HTML layout with HTMX and CSS
 */
export const Layout: FC<LayoutProps> = ({ title = 'Schedule Blueprint', children }) => {
  return (
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title}</title>
        <link rel="stylesheet" href="/styles/main.css" />
        <script src="https://unpkg.com/htmx.org@1.9.10"></script>
      </head>
      <body>{children}</body>
    </html>
  );
};
