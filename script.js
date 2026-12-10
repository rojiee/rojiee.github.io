// ================== SETTINGS (edit these) ==================
const CONFIG = {
  // Lines that type out under your name
  typed: [
    "roblox developer",
    "luau scripter",
    "builder & ui designer",
    "open for commissions",
  ],
  // Tab title animation
  tabTitle: "@rojiee",
  // Your Discord user ID (numbers) for live status via Lanyard.
  // Leave "" to show the static card. To enable: join discord.gg/lanyard first.
  discordId: "",
  musicVolume: 0.35,
};
// ===========================================================

const $ = (s) => document.querySelector(s);

// ---------- background: use video, else image, else animated glow ----------
const video = $(".bg__video");
const bgImg = $(".bg__img");
video.addEventListener("error", () => video.classList.add("hidden"), true);
video.querySelector("source").addEventListener("error", () => video.classList.add("hidden"));
bgImg.addEventListener("error", () => bgImg.classList.add("hidden"));
if (bgImg.complete && bgImg.naturalWidth === 0) bgImg.classList.add("hidden");

// ---------- avatar fallback ----------
document.querySelectorAll(".avatar img, .discord__pfp img, .game__thumb img").forEach((img) => {
  const hide = () => (img.style.display = "none");
  if (img.complete && img.naturalWidth === 0) hide();
  else img.addEventListener("error", hide);
});

// ---------- click to enter + music ----------
const music = $("#music");
const volBtn = $("#volume");
let hasMusic = true;
music.volume = CONFIG.musicVolume;
music.addEventListener("error", () => { hasMusic = false; volBtn.style.display = "none"; });

$("#enter").addEventListener("click", () => {
  $("#enter").classList.add("gone");
  document.body.classList.remove("locked");
  document.body.classList.add("entered");
  if (hasMusic && !music.error) {
    music.play().catch(() => {
      if (music.error) volBtn.style.display = "none"; // no music file
      else volBtn.classList.add("muted");
    });
  } else volBtn.style.display = "none";
  startTyping();
});

volBtn.addEventListener("click", () => {
  if (music.paused) { music.play(); volBtn.classList.remove("muted"); }
  else { music.pause(); volBtn.classList.add("muted"); }
});

// ---------- typewriter under name ----------
function startTyping() {
  const el = $("#typed");
  let line = 0, char = 0, deleting = false;
  const tick = () => {
    const text = CONFIG.typed[line];
    el.textContent = text.slice(0, char);
    if (!deleting && char < text.length) char++;
    else if (!deleting) { deleting = true; return setTimeout(tick, 1600); }
    else if (char > 0) char--;
    else { deleting = false; line = (line + 1) % CONFIG.typed.length; }
    setTimeout(tick, deleting ? 40 : 85);
  };
  tick();
}

// ---------- animated tab title ----------
(function tabTitle() {
  const t = CONFIG.tabTitle;
  let i = 1, dir = 1;
  setInterval(() => {
    document.title = t.slice(0, i) || "@";
    i += dir;
    if (i > t.length) { dir = -1; i = t.length; }
    if (i < 1) { dir = 1; i = 1; }
  }, 400);
})();

// ---------- floating particles (snow / embers) ----------
(function particles() {
  const c = $("#particles");
  const ctx = c.getContext("2d");
  let w, h, dots;
  const make = () => ({
    x: Math.random() * w, y: Math.random() * h,
    r: Math.random() * 1.8 + 0.4,
    vy: Math.random() * 0.5 + 0.15, vx: (Math.random() - 0.5) * 0.3,
    a: Math.random() * 0.6 + 0.2,
  });
  const resize = () => {
    w = c.width = innerWidth; h = c.height = innerHeight;
    dots = Array.from({ length: Math.min(140, Math.floor(w / 10)) }, make);
  };
  resize(); addEventListener("resize", resize);
  (function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      d.y += d.vy; d.x += d.vx;
      if (d.y > h) { d.y = -5; d.x = Math.random() * w; }
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 220, 180, ${d.a})`; ctx.fill();
    }
    requestAnimationFrame(draw);
  })();
})();

// ---------- copy discord ----------
const toast = $("#toast");
document.querySelectorAll("[data-copy]").forEach((b) =>
  b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch {}
    toast.textContent = `copied: ${b.dataset.copy}`;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1600);
  })
);

// ---------- live Discord status (optional, via Lanyard) ----------
if (CONFIG.discordId) {
  fetch(`https://api.lanyard.rest/v1/users/${CONFIG.discordId}`)
    .then((r) => r.json())
    .then(({ data }) => {
      if (!data) return;
      const u = data.discord_user;
      $("#dc-name").textContent = u.global_name || u.username;
      $("#dc-dot").className = "discord__dot " + data.discord_status;
      if (u.avatar) $("#dc-avatar").src = `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`;
      $("#dc-avatar").style.display = "";
      const act = (data.activities || []).find((a) => a.type !== 4);
      const custom = (data.activities || []).find((a) => a.type === 4);
      $("#dc-activity").textContent = act ? `Playing ${act.name}` : custom?.state || data.discord_status;
    })
    .catch(() => {});
}

// ---------- reveal on scroll + count-up ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    e.target.querySelectorAll("[data-count]").forEach((el) => {
      const end = +el.dataset.count, start = performance.now();
      const step = (t) => {
        const p = Math.min((t - start) / 1300, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.unobserve(e.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

$("#year").textContent = new Date().getFullYear();
