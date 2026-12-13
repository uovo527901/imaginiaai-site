import type { Config, Context } from '@netlify/edge-functions';

export default async function homeTheme(request: Request, context: Context) {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
  }

  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return new Response(null, { status: 403, headers });
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') {
    return new Response(null, { status: 415, headers });
  }

  const theme = await request.json().catch(() => null);
  if (theme !== 'dark' && theme !== 'light') return new Response(null, { status: 400, headers });

  context.cookies.set({
    name: 'toast_home_theme',
    value: theme,
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'Lax',
    httpOnly: false,
    secure: url.protocol === 'https:',
  });
  return new Response(null, { status: 204, headers });
}

export const config: Config = { path: '/api/home-theme' };
