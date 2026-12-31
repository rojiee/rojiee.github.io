// Updates index.html from Roblox: game names, max players, visits, likes, pictures and the profile picture.
// A game takes part when its <article> has data-place="PLACE_ID".
// data-thumb="2" makes the second picture on the Roblox page the main one (default: first).
// Run: node scripts/update-games.mjs            (add --dry-run to change nothing)
import { readFile, writeFile, readdir, rm } from 'node:fs/promises';

const MAX_PICTURES = 4;
const USER = 3152386641;
const root = new URL('../', import.meta.url);
const page = new URL('index.html', root);
const dryRun = process.argv.includes('--dry-run');

const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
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

function gallery(place, name, count) {
  if (count < 2) return '';
  const links = Array.from({ length: count }, (_, i) => {
    const file = `assets/game-${place}${i ? `-${i + 1}` : ''}.webp`;
    return `<a href="${file}"${i ? '' : ' aria-current="true"'}><img src="${file}" loading="lazy" alt="${name}, picture ${i + 1}"></a>`;
  });
  return `\n<div class="shots">\n${links.join('\n')}\n</div>\n`;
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
    name = escapeHtml(game.name.trim()) || oldName;
    updated = updated.replace(/(<span data-players="">)\d+(<\/span>)/, (all, a, b) => a + game.maxPlayers + b);
    for (const [stat, value] of [['visits', game.visits], ['likes', votes.data?.[0]?.upVotes]]) {
      if (value === undefined) continue;
      updated = updated.replace(new RegExp(`(<dd data-stat="${stat}">)[^<]*`), (all, a) => a + short.format(value));
    }
  } else {
    console.log(`${place}: details hidden by Roblox, keeping current text`);
  }

  const all = thumbs.data?.[0]?.thumbnails ?? [];
  if (all.length && all.every(t => t.state === 'Completed')) {
    const wanted = Number(card.match(/data-thumb="(\d+)"/)?.[1] ?? 1) - 1;
    const lead = all[wanted] ?? all[0];
    const pictures = [lead, ...all.filter(t => t !== lead)].slice(0, MAX_PICTURES);
    if (!dryRun) await savePictures(place, pictures);
    updated = updated.replace(/<!--shots-->[\s\S]*?<!--\/shots-->/, () => `<!--shots-->${gallery(place, oldName, pictures.length)}<!--/shots-->`);
  } else {
    console.log(`${place}: pictures not ready, keeping current ones`);
  }
  return { card, updated, oldName, name, visits: game?.id === universeId ? game.visits : undefined };
}

// The profile picture beside the name at the top of the page.
async function saveAvatar() {
  const { data } = await getJson(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${USER}&size=180x180&format=Webp`);
  if (data?.[0]?.state !== 'Completed') return console.log('avatar: not ready, keeping current one');
  const picture = Buffer.from(await (await get(data[0].imageUrl)).arrayBuffer());
  if (!dryRun) await writeFile(new URL('assets/avatar.webp', root), picture);
}

const before = await readFile(page, 'utf8');
const cards = [...before.matchAll(/<article [^>]*data-place="(\d+)"[^>]*>[\s\S]*?<\/article>/g)];
await saveAvatar().catch(error => console.log(`avatar: skipped, ${error.message}`));
const results = await Promise.allSettled(cards.map(([card, place]) => check(card, place)));

let html = before;
for (const [i, result] of results.entries()) {
  if (result.status === 'rejected') console.log(`${cards[i][1]}: skipped, ${result.reason.message}`);
  else html = html.replace(result.value.card, () => result.value.updated);
}
// Totals above the catalogue. Total visits changes only when every game answered.
const total = (stat, value) => { html = html.replace(new RegExp(`(<dd data-total="${stat}">)[^<]*`), (all, a) => a + short.format(value)); };
const visits = results.map(r => r.value?.visits);
if (visits.length && visits.every(Number.isFinite)) total('visits', visits.reduce((a, b) => a + b));
total('games', cards.length);
// Names also appear in links and picture descriptions, so they are changed across the whole page.
for (const { value } of results) {
  if (value && value.name !== value.oldName) {
    console.log(`name: ${value.oldName} -> ${value.name}`);
    html = html.replaceAll(value.oldName, () => value.name);
  }
}
if (html !== before && !dryRun) await writeFile(page, html);
console.log(html === before ? 'index.html: no change' : 'index.html: changed');
if (!cards.length || results.every(r => r.status === 'rejected')) process.exitCode = 1;
