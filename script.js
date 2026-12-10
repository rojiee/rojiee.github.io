// ---------- Image placeholders ----------
// Any <img data-ph="..."> that fails to load turns its parent into a labelled placeholder.
// Just drop your real images into /assets with the same file names and they appear.
document.querySelectorAll("img[data-ph]").forEach((img) => {
  const wrap = img.tagName === "IMG" && img.classList.contains("chapter__icon") ? null : img.parentElement;
  const toPlaceholder = () => {
    if (wrap) {
      wrap.classList.add("ph");
      wrap.setAttribute("data-ph", img.dataset.ph);
    } else {
      // chapter icons: swap the <img> for a placeholder box
      const box = document.createElement("div");
      box.className = img.className + " ph";
      box.setAttribute("data-ph", img.dataset.ph);
      img.replaceWith(box);
    }
  };
  if (img.complete && img.naturalWidth === 0) toPlaceholder();
  else img.addEventListener("error", toPlaceholder);
});

// ---------- Reveal on scroll ----------
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
  io.observe(el);
});

// ---------- Count-up stats ----------
const countIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const end = +el.dataset.count;
    const start = performance.now();
    const dur = 1400;
    const tick = (t) => {
      const p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    countIO.unobserve(el);
  });
}, { threshold: 0.5 });
document.querySelectorAll("[data-count]").forEach((el) => countIO.observe(el));

// ---------- YouTube embeds ----------
document.querySelectorAll(".video__ph[data-video]").forEach((ph) => {
  const id = ph.dataset.video;
  if (!id || id === "VIDEO_ID") return;
  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}`;
  iframe.title = "Gameplay video";
  iframe.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture";
  iframe.allowFullscreen = true;
  ph.replaceWith(iframe);
});

// ---------- Hero parallax ----------
const heroBg = document.querySelector(".hero__bg");
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (heroBg && y < window.innerHeight) heroBg.style.transform = `translateY(${y * 0.3}px)`;
}, { passive: true });

document.getElementById("year").textContent = new Date().getFullYear();
