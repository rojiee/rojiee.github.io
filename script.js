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
  sortByVisits(games);
  for (const [place, stats] of Object.entries(games)) {
    for (const [name, value] of Object.entries(stats)) {
      const cell = document.querySelector(`[data-place="${place}"] [data-stat="${name}"]`);
      if (cell) cell.textContent = short.format(value);
    }
  }
}
// The saved page is already ordered by visits. If the order has changed since, it is corrected once,
// and only while the visitor is still at the top, so cards never move under a finger.
let sorted = false;
function sortByVisits(games) {
  if (sorted) return;
  sorted = true;
  const cards = [...document.querySelectorAll('.game')];
  if (scrollY > 40 || location.hash || sheet.open || !cards.every(card => games[card.dataset.place])) return;
  const order = [...cards].sort((a, b) => games[b.dataset.place].visits - games[a.dataset.place].visits);
  if (order.some((card, i) => card !== cards[i])) document.querySelector('.catalog').append(...order);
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
  if (event.animationName === 'settle') event.target.classList.remove('enter');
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

// "About this game" opens over the page, so the cards never move. Without JavaScript it opens in place.
const sheet = document.createElement('dialog');
sheet.className = 'sheet';
sheet.setAttribute('aria-labelledby', 'sheet-name');
sheet.innerHTML = `<button class="close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
<div class="scroll"><img class="large" width="768" height="432" alt=""><div class="text"></div></div><div class="bar"></div>`;
document.body.append(sheet);
const large = sheet.querySelector('.large');

function openSheet(card) {
  const name = card.querySelector('h2').cloneNode(true);
  name.id = 'sheet-name';
  const about = [...card.querySelector('details').children].filter(part => part.tagName !== 'SUMMARY').map(part => part.cloneNode(true));
  const shots = about.filter(part => part.matches('.shots'));
  const text = about.filter(part => !part.matches('.shots'));
  large.src = card.querySelector('.lead').src;
  sheet.querySelector('.text').replaceChildren(...shots, name, card.querySelector('.facts').cloneNode(true), ...text);
  sheet.querySelector('.bar').replaceChildren(card.querySelector('.play').cloneNode(true));
  sheet.showModal();
  sheet.querySelector('.scroll').scrollTop = 0;
}
document.querySelectorAll('.game summary').forEach(summary => summary.addEventListener('click', event => {
  if (!sheet.showModal) return;
  event.preventDefault();
  openSheet(summary.closest('.game'));
}));
sheet.addEventListener('click', event => {
  if (event.target === sheet || event.target.closest('.close')) return sheet.close();
  // Small pictures swap the large one
  const link = event.target.closest('.shots a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  large.src = link.href;
  large.decode().then(() => openPicture(large), () => {});
  link.parentElement.querySelectorAll('a').forEach(other => other.removeAttribute('aria-current'));
  link.setAttribute('aria-current', 'true');
});

// Games with a preview video on Roblox (data-video) play it, silent, over the picture: while the mouse is on the card,
// or on touch screens while the picture is in the middle of the screen. Fetched whole, like the background, on first use.
if (!calm && !navigator.connection?.saveData) {
  const touch = !matchMedia('(hover: hover)').matches;
  document.querySelectorAll('.game[data-video]').forEach(card => {
    let clip, wanted = false;
    async function play() {
      wanted = true;
      if (!clip) {
        clip = document.createElement('video');
        clip.className = 'preview';
        clip.muted = clip.loop = clip.playsInline = true;
        card.querySelector('.cover').append(clip);
        try {
          const response = await fetch(`assets/video-${card.dataset.place}.mp4?v=${card.dataset.video}`);
          if (!response.ok) throw new Error(response.status);
          clip.src = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: 'video/mp4' }));
        } catch {
          clip.remove();
          clip = undefined; // tried again next time
          return;
        }
      }
      if (!wanted || !clip.src) return;
      await clip.play();
      if (wanted) clip.classList.add('on');
    }
    function stop() {
      wanted = false;
      clip?.classList.remove('on');
      clip?.pause();
    }
    const start = () => play().catch(() => {});
    if (touch) {
      new IntersectionObserver(([entry]) => entry.isIntersecting ? start() : stop(), { rootMargin: '-25% 0px -25% 0px', threshold: 0.6 }).observe(card.querySelector('.cover'));
    } else {
      card.addEventListener('mouseenter', start);
      card.addEventListener('mouseleave', stop);
    }
  });
}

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
