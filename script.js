// ---------- helpers ----------
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
function onMissing(img, fn) {
  if (img.complete && img.naturalWidth === 0) fn();
  else img.addEventListener("error", fn);
}

// ---------- banner + logo: fall back to the drawn banner / text logo ----------
$$(".banner__img, .logo__img").forEach((img) => onMissing(img, () => img.classList.add("hidden")));

// ---------- profile picture: fall back to a letter ----------
$$(".intro__pfp").forEach((img) =>
  onMissing(img, () => {
    const box = document.createElement("div");
    box.className = "intro__pfp";
    box.textContent = "R";
    img.replaceWith(box);
  })
);

// ---------- game thumbnails: grey box ----------
$$("img.game__thumb").forEach((img) =>
  onMissing(img, () => {
    const box = document.createElement("div");
    box.className = "game__thumb";
    img.replaceWith(box);
  })
);

// ---------- project videos: YouTube id, else mp4, else placeholder ----------
$$(".media").forEach((box) => {
  const yt = (box.dataset.youtube || "").trim();
  const mp4 = (box.dataset.video || "").trim();
  if (yt) {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${yt}?rel=0`;
    f.title = "Project video";
    f.loading = "lazy";
    f.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture";
    f.allowFullscreen = true;
    box.appendChild(f);
  } else if (mp4) {
    const v = document.createElement("video");
    v.src = mp4; v.muted = true; v.loop = true; v.playsInline = true; v.controls = true; v.preload = "metadata";
    v.addEventListener("error", () => { v.remove(); box.classList.add("media--empty"); });
    box.appendChild(v);
  } else {
    box.classList.add("media--empty");
  }
});

// ---------- reviews: hide missing screenshots, hide section if none ----------
const vouches = $$(".vouches img");
let missing = 0;
const checkReviews = () => {
  if (missing === vouches.length) {
    $("#reviews").style.display = "none";
    $$("[data-reviews-link]").forEach((a) => (a.style.display = "none"));
  }
};
vouches.forEach((img) => onMissing(img, () => { img.remove(); missing++; checkReviews(); }));

// ---------- copy Discord ----------
const toast = $("#toast");
$$("[data-copy]").forEach((b) =>
  b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch {}
    toast.textContent = `Copied: ${b.dataset.copy}`;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1600);
  })
);

// ---------- fade sections in ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  });
}, { threshold: 0.05 });
$$(".block").forEach((b) => io.observe(b));

// ---------- highlight current section in nav ----------
const links = $$(".nav a");
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
$$("section[id]").forEach((s) => spy.observe(s));

// ---------- subtle banner parallax ----------
const banner = $(".banner__img");
addEventListener("scroll", () => {
  if (scrollY < 300) banner.style.transform = `translateY(${scrollY * 0.35}px)`;
}, { passive: true });

$("#year").textContent = new Date().getFullYear();
