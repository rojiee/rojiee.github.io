// Cloudflare Pages Function: GET /avatar is the current Roblox profile picture, so a new outfit shows within minutes.
// Answers are kept for 5 minutes. While Roblox is still drawing the picture, or fails, the saved one is served.
const USER = 3152386641;

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res;
}

export async function onRequestGet({ request, env, waitUntil }) {
  const key = new URL('/avatar', request.url).href;
  const cached = await caches.default.match(key);
  if (cached) return cached;
  try {
    const { data } = await (await get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${USER}&size=180x180&format=Webp`)).json();
    if (data?.[0]?.state !== 'Completed') throw new Error('picture not ready');
    const picture = await (await get(data[0].imageUrl)).arrayBuffer();
    const response = new Response(picture, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=300' } });
    waitUntil(caches.default.put(key, response.clone()));
    return response;
  } catch {
    const saved = await env.ASSETS.fetch(new URL('/assets/avatar.webp', request.url));
    return new Response(saved.body, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=30' } });
  }
}
