// Updates index.html from Roblox: game names, max players and pictures.
// A game takes part when its <article> has data-place="PLACE_ID".
// data-thumb="2" makes the second picture on the Roblox page the main one (default: first).
// Run: node scripts/update-games.mjs            (add --dry-run to change nothing)
import { readFile, writeFile, readdir, rm } from 'node:fs/promises';

const MAX_PICTURES = 4;
const root = new URL('../', import.meta.url);
const page = new URL('index.html', root);
const dryRun = process.argv.includes('--dry-run');

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res;
}
const getJson = async url => (await get(url)).json();

async function savePictures(place, pictures) {
  const files = await Promise.all(pictures.map(async p => Buffer.from(await (await get(p.imageUrl)).arrayBuffer())));
  const names = files.map((_, i) => `game-${place}${i ? `-${i + 1}` : ''}.png`);
  await Promise.all(files.map((data, i) => writeFile(new URL(`assets/${names[i]}`, root), data)));
  for (const file of await readdir(new URL('assets/', root))) {
    if (file.startsWith(`game-${place}-`) && !names.includes(file)) await rm(new URL(`assets/${file}`, root));
  }
}

function gallery(place, name, count) {
  if (count < 2) return '';
  const links = Array.from({ length: count }, (_, i) => {
    const file = `assets/game-${place}${i ? `-${i + 1}` : ''}.png`;
    return `<a href="${file}"${i ? '' : ' aria-current="true"'}><img src="${file}" loading="lazy" alt="${name}, picture ${i + 1}"></a>`;
  });
  return `\n<div class="shots">\n${links.join('\n')}\n</div>\n`;
}

// Returns the changes for one game; nothing is applied if a request fails.
async function check(card, place) {
  const { universeId } = await getJson(`https://apis.roblox.com/universes/v1/places/${place}/universe`);
  if (!universeId) throw new Error('no such place');
  const [games, thumbs] = await Promise.all([
    getJson(`https://games.roblox.com/v1/games?universeIds=${universeId}`),
    getJson(`https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${universeId}&countPerUniverse=10&defaults=true&size=768x432&format=Png`),
  ]);

  const oldName = card.match(/<h2>(.*?)<\/h2>/)[1];
  let name = oldName;
  let updated = card;
  // Restricted games come back with id 0 and placeholder text: keep what the page says.
  const game = games.data?.[0];
  if (game?.id === universeId) {
    name = escapeHtml(game.name.trim()) || oldName;
    updated = updated.replace(/(<span data-players="">)\d+(<\/span>)/, (all, a, b) => a + game.maxPlayers + b);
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
  return { card, updated, oldName, name };
}

const before = await readFile(page, 'utf8');
const cards = [...before.matchAll(/<article [^>]*data-place="(\d+)"[^>]*>[\s\S]*?<\/article>/g)];
const results = await Promise.allSettled(cards.map(([card, place]) => check(card, place)));

let html = before;
for (const [i, result] of results.entries()) {
  if (result.status === 'rejected') console.log(`${cards[i][1]}: skipped, ${result.reason.message}`);
  else html = html.replace(result.value.card, () => result.value.updated);
}
// Names also appear in the opening line-up, so they are changed across the whole page.
for (const { value } of results) {
  if (value && value.name !== value.oldName) {
    console.log(`name: ${value.oldName} -> ${value.name}`);
    html = html.replaceAll(value.oldName, () => value.name);
  }
}
if (html !== before && !dryRun) await writeFile(page, html);
console.log(html === before ? 'index.html: no change' : 'index.html: changed');
if (!cards.length || results.every(r => r.status === 'rejected')) process.exitCode = 1;
