/*
 * Cloudflare Pages Function: forwards /api/* on the game's own address to the API on Render, because
 * some mobile networks block onrender.com. The game uses it when VITE_API_URL is /api.
 */

const API = 'https://tamga-api.onrender.com';

/** Only what the API reads; cookies and Cloudflare's own headers stay here. */
const FORWARDED = ['accept', 'authorization', 'content-type', 'origin', 'access-control-request-method', 'access-control-request-headers'];

export async function onRequest({ request }: { request: Request }): Promise<Response> {
  const url = new URL(request.url);
  const headers = new Headers();
  for (const name of FORWARDED) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  // The API's rate limits are per address: pass on the player's, not Cloudflare's.
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers.set('x-forwarded-for', ip);

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  try {
    // Joined as text, so a path such as //example.com can't change the host.
    return await fetch(`${API}${url.pathname.slice('/api'.length) || '/'}${url.search}`, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    });
  } catch {
    return Response.json({ error: 'api_unreachable', message: 'The API could not be reached.' }, { status: 502 });
  }
}
