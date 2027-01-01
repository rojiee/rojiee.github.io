// Background video. Cloudflare Pages does not serve byte ranges, which iPhones need to play a video,
// so it is downloaded whole and played from memory. Until then, or if anything fails, the still picture shows.
// Visitors who ask for less motion or less data keep the still picture.
const video = document.querySelector('.backdrop video');
async function playBackdrop() {
  const name = matchMedia('(max-aspect-ratio: 3/4)').matches ? 'background-mobile' : 'background';
  const response = await fetch(`assets/${name}.mp4`);
  if (!response.ok) return;
  video.src = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: 'video/mp4' }));
  await video.play();
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) {
  playBackdrop().catch(() => {});
}

// Live numbers from functions/stats.js, once a minute while the page is open. If that fails, the saved numbers stay.
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
async function showStats() {
  if (document.hidden) return;
  const response = await fetch('/stats');
  if (!response.ok) return;
  const games = await response.json();
  // A total is shown only when every game answered, so it never drops because one is missing.
  const all = Object.values(games);
  if (all.length === document.querySelectorAll('[data-place]').length) {
    for (const name of ['visits', 'playing']) {
      document.querySelector(`[data-total="${name}"]`).textContent = short.format(all.reduce((sum, stats) => sum + stats[name], 0));
    }
  }
  for (const [place, stats] of Object.entries(games)) {
    for (const [name, value] of Object.entries(stats)) {
      const cell = document.querySelector(`[data-place="${place}"] [data-stat="${name}"]`);
      if (cell) cell.textContent = short.format(value);
    }
  }
}
const refreshStats = () => showStats().catch(() => {});
refreshStats();
setInterval(refreshStats, 60000);
document.addEventListener('visibilitychange', refreshStats);

// Each card enters once, when it first comes into view. Cards side by side follow one another.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function openPicture(lead) {
  if (calm) return;
  lead.classList.remove('focus');
  void lead.offsetWidth;
  lead.classList.add('focus');
}
document.addEventListener('animationend', event => {
  if (event.animationName === 'focus') event.target.classList.remove('focus');
  if (event.animationName === 'rise') event.target.classList.remove('enter');
});
if (!calm) {
  const seen = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(({ target }, i) => {
      seen.unobserve(target);
      target.style.setProperty('--delay', `${i * 0.12}s`);
      target.classList.replace('wait', 'enter');
      openPicture(target.querySelector('.lead'));
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.game').forEach(card => {
    card.classList.add('wait');
    seen.observe(card);
  });
}

// Small pictures swap the large one. Without JavaScript they open the picture itself.
document.querySelectorAll('.shots').forEach(shots => {
  const lead = shots.closest('.game').querySelector('.lead');
  const links = [...shots.querySelectorAll('a')];
  links.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    lead.closest('.game').style.removeProperty('--delay');
    lead.src = link.href;
    lead.decode().then(() => openPicture(lead), () => {});
    links.forEach(other => other.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'true');
    lead.scrollIntoView({ block: 'nearest' });
  }));
});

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
