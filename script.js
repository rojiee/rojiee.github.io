// Small pictures swap the large one. Without JavaScript they open the picture itself.
document.querySelectorAll('.shots').forEach(shots => {
  const lead = shots.closest('.game').querySelector('.lead');
  const links = [...shots.querySelectorAll('a')];
  links.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    lead.src = link.href;
    links.forEach(other => other.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'true');
    lead.scrollIntoView({ block: 'nearest' });
  }));
});

// Search looks at the name, the text on the card and the Malay and English words in data-tags.
const form = document.querySelector('.search');
const input = form.querySelector('input');
const none = document.querySelector('.none');
const games = [...document.querySelectorAll('.game')].map(card => ({
  card, text: `${card.textContent} ${card.dataset.tags}`.toLowerCase(),
}));
function search() {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  let found = 0;
  for (const { card, text } of games) {
    card.hidden = !words.every(word => text.includes(word));
    if (!card.hidden) found++;
  }
  none.hidden = found > 0;
  if (!found) none.querySelector('p').textContent = `No game matches “${input.value.trim()}”.`;
}
form.hidden = false;
input.addEventListener('input', search);
form.addEventListener('submit', event => { event.preventDefault(); input.blur(); });
none.querySelector('button').addEventListener('click', () => { input.value = ''; search(); input.focus(); });

const status = document.querySelector('.status');
document.querySelector('[data-copy]').addEventListener('click', async event => {
  const name = event.currentTarget.dataset.copy;
  try {
    await navigator.clipboard.writeText(name);
    status.textContent = `Copied ${name}. Paste it into Discord to add me.`;
  } catch {
    status.textContent = `My Discord name is ${name}.`;
  }
});
