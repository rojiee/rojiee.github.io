// Updates index.html from Roblox: game names, max players, visits, likes, pictures, preview videos and the profile picture.
// A new public game on the profile gets its own card; its text comes from its Roblox description.
// Delete the <!--hook--> or <!--about--> marks around a text to write that text by hand.
// Cards are ordered by visits, most first.
// A game takes part when its <article> has data-place="PLACE_ID".
// data-thumb="2" makes the second picture on the Roblox page the main one (default: first).
// Run: node scripts/update-games.mjs            (add --dry-run to change nothing)
import { readFile, writeFile, readdir, rm, mkdtemp, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const MAX_PICTURES = 4;
const VIDEO_SECONDS = 30; // how much of a preview video is kept
const USER = 3152386641;
const SKIP = []; // place ids, in quotes, of public games that must not get a card
const root = new URL('../', import.meta.url);
const page = new URL('index.html', root);
const dryRun = process.argv.includes('--dry-run');

const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const plain = s => s.replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]/gu, '').replace(/[ \t]+/g, ' ').trim();
const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res;
}
const getJson = async url => (await get(url)).json();

async function savePictures(place, pictures) {
  const files = await Promise.all(pictures.map(async p => Buffer.from(await (await get(p.imageUrl)).arrayBuffer())));
  const names = files.map((_, i) => `game-${place}${i ? `-${i + 1}` : ''}.webp`);
  await Promise.all(files.map((data, i) => writeFile(new URL(`assets/${names[i]}`, root), data)));
  for (const file of await readdir(new URL('assets/', root))) {
    if (/^game-(\d+)[-.]/.exec(file)?.[1] === place && !names.includes(file)) await rm(new URL(`assets/${file}`, root));
  }
}

// The preview video from the game's Roblox page, made small and silent: assets/video-PLACE.mp4.
// data-video on the <article> holds its Roblox id, so it is made again only when the video changes.
async function savePreview(place, video) {
  const folder = await mkdtemp(join(tmpdir(), 'preview-'));
  try {
    const source = join(folder, 'source');
    const small = join(folder, 'small.mp4');
    const answer = await fetch(`https://assetdelivery.roblox.com/v1/asset/?id=${video}`, { signal: AbortSignal.timeout(60000) });
    if (!answer.ok) throw new Error(`${answer.status} for the video`);
    await writeFile(source, Buffer.from(await answer.arrayBuffer()));
    const convert = () => run(process.env.FFMPEG ?? 'ffmpeg', ['-v', 'error', '-y', '-t', String(VIDEO_SECONDS), '-i', source, '-an',
      '-vf', "scale='min(854,iw)':-2,fps=30", '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', small]);
    try {
      await convert();
    } catch (error) {
      if (error.code !== 'ENOENT' || !process.env.GITHUB_ACTIONS) throw error;
      await run('sudo', ['apt-get', 'update', '-qq']);
      await run('sudo', ['apt-get', 'install', '-y', '-qq', '--no-install-recommends', 'ffmpeg']);
      await convert();
    }
    if (!(await stat(small)).size) throw new Error('empty video');
    await writeFile(new URL(`assets/video-${place}.mp4`, root), await readFile(small));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function preview(card, place, universeId) {
  const { data } = await getJson(`https://games.roblox.com/v2/games/${universeId}/media`);
  const video = data.find(item => item.assetType === 'GamePreviewVideo' && item.approved && /^\d+$/.test(item.videoId))?.videoId;
  const current = card.match(/ data-video="(\d+)"/)?.[1];
  if (String(video) === String(current)) return card;
  const bare = card.replace(/ data-video="\d+"/, '');
  if (!video) {
    if (!dryRun) await rm(new URL(`assets/video-${place}.mp4`, root), { force: true });
    return bare;
  }
  if (!dryRun) await savePreview(place, video);
  console.log(`${place}: new preview video`);
  return bare.replace(/ data-place="\d+"/, all => `${all} data-video="${video}"`);
}

function gallery(place, name, count) {
  if (count < 2) return '';
  const links = Array.from({ length: count }, (_, i) => {
    const file = `assets/game-${place}${i ? `-${i + 1}` : ''}.webp`;
    return `<a href="${file}"${i ? '' : ' aria-current="true"'}><img src="${file}" loading="lazy" alt="${name}, picture ${i + 1}"></a>`;
  });
  return `\n<div class="shots">\n${links.join('\n')}\n</div>\n`;
}

// Opening sentence for the card, the rest for "About this game".
function describe(description) {
  const text = description.split(/\r?\n/).map(plain).join('\n').trim();
  const first = text.split('\n')[0];
  let hook = /^.*?[.!?](?=\s|$)/.exec(first)?.[0] ?? first;
  let rest = text.slice(hook.length).trim() || hook;
  if (hook.length > 140) {
    rest = text;
    hook = hook.slice(0, 140).replace(/\s+\S*$/, '') + '…';
  }
  const about = rest.split(/\n{2,}/).map(part => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`).join('\n');
  return { hook: escapeHtml(hook), about };
}

function newCard({ name, rootPlace }) {
  const title = escapeHtml(plain(name));
  const slug = plain(name).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'game';
  const link = `https://www.roblox.com/games/${rootPlace.id}/${encodeURIComponent(slug)}`;
  return `<article class="game" id="${slug.toLowerCase()}" data-place="${rootPlace.id}">
<a class="cover" href="${link}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img class="lead" src="assets/game-${rootPlace.id}.webp" width="768" height="432" alt=""></a>
<div class="info">
<h2>${title}</h2>
<p class="facts"><!--genre--><!--/genre--><span>Up to <span data-players="">1</span> players</span></p>
<p class="hook"><!--hook--><!--/hook--></p>
<dl class="stats">
<div><dt>Playing now</dt><dd data-stat="playing">–</dd></div>
<div><dt>Visits</dt><dd data-stat="visits">0</dd></div>
<div><dt>Likes</dt><dd data-stat="likes">0</dd></div>
</dl>
<a class="play" href="${link}" target="_blank" rel="noopener" aria-label="Play ${title}">Play</a>
<details>
<summary>About this game</summary>
<!--about--><!--/about-->
<!--shots--><!--/shots-->
</details>
</div>
</article>`;
}

// Public games on the profile that have no card yet, newest first.
async function findNew(html) {
  const { data } = await getJson(`https://games.roblox.com/v2/users/${USER}/games?accessFilter=Public&limit=50&sortOrder=Desc`);
  return data.filter(({ name, rootPlace }) => rootPlace && !SKIP.includes(String(rootPlace.id))
    && !html.includes(`data-place="${rootPlace.id}"`)
    && !/'s Place( Number: \d+)?$|^\[ Content Deleted \]$/i.test(name)) // starter places and moderated names
    .sort((a, b) => b.created.localeCompare(a.created));
}

// Returns the changes for one game; nothing is applied if a request fails.
async function check(card, place) {
  const { universeId } = await getJson(`https://apis.roblox.com/universes/v1/places/${place}/universe`);
  if (!universeId) throw new Error('no such place');
  const [games, votes, thumbs] = await Promise.all([
    getJson(`https://games.roblox.com/v1/games?universeIds=${universeId}`),
    getJson(`https://games.roblox.com/v1/games/votes?universeIds=${universeId}`),
    getJson(`https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${universeId}&countPerUniverse=10&defaults=true&size=768x432&format=Webp`),
  ]);

  const oldName = card.match(/<h2>(.*?)<\/h2>/)[1];
  let name = oldName;
  let updated = card;
  // Restricted games come back with id 0 and placeholder text: keep what the page says.
  const game = games.data?.[0];
  if (game?.id === universeId) {
    name = escapeHtml(plain(game.name)) || oldName;
    updated = updated.replace(/(<span data-players="">)\d+(<\/span>)/, (all, a, b) => a + game.maxPlayers + b);
    for (const [stat, value] of [['visits', game.visits], ['likes', votes.data?.[0]?.upVotes]]) {
      if (value === undefined) continue;
      updated = updated.replace(new RegExp(`(<dd data-stat="${stat}">)[^<]*`), (all, a) => a + short.format(value));
    }
    const { hook, about } = describe(game.description ?? '');
    const genre = game.genre_l2 || game.genre_l1;
    for (const [mark, text] of [['hook', hook], ['about', about], ['genre', genre ? `<span>${escapeHtml(genre)}</span>` : '']]) {
      updated = updated.replace(new RegExp(`(<!--${mark}-->)[\\s\\S]*?(<!--/${mark}-->)`), (all, a, b) => a + text + b);
    }
  } else {
    console.log(`${place}: details hidden by Roblox, keeping current text`);
  }

  const all = thumbs.data?.[0]?.thumbnails ?? [];
  const pictured = all.length > 0 && all.every(t => t.state === 'Completed');
  if (pictured) {
    const wanted = Number(card.match(/data-thumb="(\d+)"/)?.[1] ?? 1) - 1;
    const lead = all[wanted] ?? all[0];
    const pictures = [lead, ...all.filter(t => t !== lead)].slice(0, MAX_PICTURES);
    if (!dryRun) await savePictures(place, pictures);
    updated = updated.replace(/<!--shots-->[\s\S]*?<!--\/shots-->/, () => `<!--shots-->${gallery(place, oldName, pictures.length)}<!--/shots-->`);
  } else {
    console.log(`${place}: pictures not ready, keeping current ones`);
  }
  updated = await preview(updated, place, universeId).catch(error => (console.log(`${place}: video skipped, ${error.message}`), updated));
  return { card, updated, oldName, name, complete: pictured && game?.id === universeId, visits: game?.id === universeId ? game.visits : undefined };
}

// The profile picture beside the name at the top of the page.
async function saveAvatar() {
  const { data } = await getJson(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${USER}&size=180x180&format=Webp`);
  if (data?.[0]?.state !== 'Completed') return console.log('avatar: not ready, keeping current one');
  const picture = Buffer.from(await (await get(data[0].imageUrl)).arrayBuffer());
  if (!dryRun) await writeFile(new URL('assets/avatar.webp', root), picture);
}

const before = await readFile(page, 'utf8');
const fresh = await findNew(before).catch(error => (console.log(`new games: skipped, ${error.message}`), []));
const start = before.replace('<div class="catalog">\n', all => all + fresh.map(game => newCard(game) + '\n\n').join(''));
const isNew = place => fresh.some(game => String(game.rootPlace.id) === place);
const cards = [...start.matchAll(/<article [^>]*data-place="(\d+)"[^>]*>[\s\S]*?<\/article>/g)];
await saveAvatar().catch(error => console.log(`avatar: skipped, ${error.message}`));
const results = await Promise.allSettled(cards.map(([card, place]) => check(card, place)));

let html = start;
for (const [i, result] of results.entries()) {
  const [card, place] = cards[i];
  // A new game waits for the next run unless its details and pictures are all ready.
  if (isNew(place) && !result.value?.complete) {
    console.log(`${place}: new, not ready yet`);
    html = html.replace(card + '\n\n', '');
    continue;
  }
  if (isNew(place)) console.log(`new game: ${result.value.name}`);
  if (result.status === 'rejected') console.log(`${place}: skipped, ${result.reason.message}`);
  else html = html.replace(result.value.card, () => result.value.updated);
}
// Totals above the catalogue. Total visits changes only when every game answered.
const total = (stat, value) => { html = html.replace(new RegExp(`(<dd data-total="${stat}">)[^<]*`), (all, a) => a + short.format(value)); };
const visits = results.map(r => r.value?.visits);
if (visits.length && visits.every(Number.isFinite)) total('visits', visits.reduce((a, b) => a + b));
total('games', (html.match(/data-place="/g) ?? []).length);
// Names also appear in links and picture descriptions, so they are changed across the whole page.
for (const { value } of results) {
  if (value && value.name !== value.oldName) {
    console.log(`name: ${value.oldName} -> ${value.name}`);
    html = html.replaceAll(value.oldName, () => value.name);
  }
}
// Most visited first. Left as it is unless the visits of every game are known; equal games keep their order.
const visitsOf = new Map(cards.map(([, place], i) => [place, results[i].value?.visits]));
const article = /<article [^>]*data-place="(\d+)"[^>]*>[\s\S]*?<\/article>/g;
const shown = [...html.matchAll(article)];
if (shown.every(([, place]) => Number.isFinite(visitsOf.get(place)))) {
  shown.sort((a, b) => visitsOf.get(b[1]) - visitsOf.get(a[1]));
  html = html.replace(article, () => shown.shift()[0]);
}
// Hourly runs skip a change that is only visits and likes, except every 6 hours: the page shows those live anyway,
// and every commit costs one of Cloudflare's 500 free builds a month.
const words = s => s.replace(/(<dd data-(?:stat|total)="[a-z]+">)[^<]*/g, '$1');
if (process.env.GITHUB_EVENT_NAME === 'schedule' && new Date().getUTCHours() % 6 && words(html) === words(before)) html = before;
if (html !== before && !dryRun) await writeFile(page, html);
console.log(html === before ? 'index.html: no change' : 'index.html: changed');
if (!cards.length || results.every(r => r.status === 'rejected')) process.exitCode = 1;
