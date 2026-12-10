// ---------- missing images ----------
// Banner/logo: hide the <img> so the drawn banner and text logo show.
// Content images: swap for a grey placeholder box.
function onMissing(img, fn) {
  if (img.complete && img.naturalWidth === 0) fn();
  else img.addEventListener("error", fn);
}
document.querySelectorAll(".banner__img, .logo__img").forEach((img) =>
  onMissing(img, () => img.classList.add("hidden"))
);
document.querySelectorAll("figure img").forEach((img) =>
  onMissing(img, () => {
    const box = document.createElement("div");
    box.className = "ph";
    img.replaceWith(box);
  })
);

// ---------- fade sections in ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  });
}, { threshold: 0.08 });
document.querySelectorAll(".block").forEach((b) => io.observe(b));

// ---------- highlight current section in nav ----------
const links = [...document.querySelectorAll(".nav a")];
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("section[id]").forEach((s) => spy.observe(s));

// ---------- subtle banner parallax ----------
const banner = document.querySelector(".banner__img");
addEventListener("scroll", () => {
  if (scrollY < 300) banner.style.transform = `translateY(${scrollY * 0.35}px)`;
}, { passive: true });

document.getElementById("year").textContent = new Date().getFullYear();
