// Cloudflare Pages Function: GET /stats returns live numbers for the games in index.html.
// Browsers may not read Roblox's API from another site, so this asks for them. Answers are kept for 60 seconds.
// { "PLACE_ID": { "playing": 0, "visits": 0, "likes": 0 } }
async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res.json();
}

export async function onRequestGet({ request, env, waitUntil }) {
  const key = new URL('/stats', request.url).href;
  const cached = await caches.default.match(key);
  if (cached) return cached;
  try {
    const html = await (await env.ASSETS.fetch(new URL('/', request.url))).text();
    const places = [...html.matchAll(/data-place="(\d+)"/g)].map(m => m[1]);
    const ids = await Promise.all(places.map(async place =>
      (await getJson(`https://apis.roblox.com/universes/v1/places/${place}/universe`)).universeId));
    const [games, votes] = await Promise.all([
      getJson(`https://games.roblox.com/v1/games?universeIds=${ids.join(',')}`),
      getJson(`https://games.roblox.com/v1/games/votes?universeIds=${ids.join(',')}`),
    ]);
    const stats = {};
    places.forEach((place, i) => {
      const game = games.data.find(g => g.id === ids[i]);
      const vote = votes.data.find(v => v.id === ids[i]);
      if (game && vote) stats[place] = { playing: game.playing, visits: game.visits, likes: vote.upVotes };
    });
    const response = Response.json(stats, { headers: { 'Cache-Control': 'public, max-age=60' } });
    waitUntil(caches.default.put(key, response.clone()));
    return response;
  } catch (error) {
    return Response.json({ error: error.message }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
