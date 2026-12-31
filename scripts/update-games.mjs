// Updates the game cards in index.html from Roblox: name, max players and thumbnail.
// A card takes part when its <article> has data-place="PLACE_ID".
// data-thumb="2" picks the second thumbnail on the Roblox page (default: first).
// Run: node scripts/update-games.mjs            (add --dry-run to change nothing)
import { readFile, writeFile } from 'node:fs/promises';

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

async function updateCard(card, place) {
  const { universeId } = await getJson(`https://apis.roblox.com/universes/v1/places/${place}/universe`);
  if (!universeId) throw new Error('no such place');
  const game = (await getJson(`https://games.roblox.com/v1/games?universeIds=${universeId}`)).data?.[0];

  // Restricted games come back with id 0 and placeholder text: keep what the page says.
  if (game?.id === universeId) {
    const oldName = card.match(/<h3>(.*?)<\/h3>/)?.[1];
    const newName = escapeHtml(game.name.trim());
    if (oldName && newName && oldName !== newName) {
      console.log(`  name: ${oldName} -> ${newName}`);
      card = card.replaceAll(oldName, () => newName);
    }
    card = card.replace(/(<span data-players="">)\d+(<\/span>)/, (all, a, b) => a + game.maxPlayers + b);
  } else {
    console.log('  details hidden by Roblox, keeping current text');
  }

  const thumbs = (await getJson(`https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${universeId}&countPerUniverse=10&defaults=true&size=768x432&format=Png`))
    .data?.[0]?.thumbnails ?? [];
  const wanted = Number(card.match(/data-thumb="(\d+)"/)?.[1] ?? 1);
  const thumb = thumbs[wanted - 1] ?? thumbs[0];
  if (thumb?.state === 'Completed') {
    if (dryRun) {
      console.log(`  thumbnail ${wanted} of ${thumbs.length} available`);
    } else {
      const image = Buffer.from(await (await get(thumb.imageUrl)).arrayBuffer());
      await writeFile(new URL(`assets/game-${place}.png`, root), image);
    }
  } else {
    console.log('  thumbnail not ready, keeping current image');
  }
  return card;
}

const before = await readFile(page, 'utf8');
let html = before;
let found = 0;
let failed = 0;
for (const [card, place] of before.matchAll(/<article [^>]*data-place="(\d+)"[^>]*>[\s\S]*?<\/article>/g)) {
  found++;
  console.log(place);
  try {
    const updated = await updateCard(card, place);
    html = html.replace(card, () => updated);
  } catch (error) {
    failed++;
    console.log(`  skipped: ${error.message}`);
  }
}
if (html !== before && !dryRun) await writeFile(page, html);
console.log(html === before ? 'index.html: no change' : 'index.html: changed');
if (!found || failed === found) process.exitCode = 1;
