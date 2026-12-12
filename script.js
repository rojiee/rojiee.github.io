(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  // Project thumbnails use the supplied transparent placeholders.
  $$('.media').forEach(box => {
    const button = box.querySelector('.play-demo');
    const mp4 = box.dataset.video?.trim();
    const yt = box.dataset.youtube?.trim();

    if (yt) {
      button.hidden = false;
      button.addEventListener('click', () => {
        const f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yt) + '?rel=0&autoplay=1';
        f.title = button.getAttribute('aria-label');
        f.allow = 'autoplay; encrypted-media; picture-in-picture';
        f.allowFullscreen = true;
        box.append(f);
        button.hidden = true;
      });
    } else if (mp4) {
      const v = document.createElement('video');
      v.controls = true;
      v.muted = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.hidden = true;
      v.src = mp4;
      v.addEventListener('loadedmetadata', () => button.hidden = false, { once: true });
      v.addEventListener('error', () => {
        button.hidden = true;
        v.remove();
      }, { once: true });
      box.append(v);
      button.addEventListener('click', () => {
        v.hidden = false;
        button.hidden = true;
        v.play().catch(() => {});
      });
    }
  });

  function onMissing(img, fn) {
    if (img.complete && !img.naturalWidth) fn();
    else img.addEventListener('error', fn, { once: true });
  }

  $$('.real-game').forEach(img => onMissing(img, () => img.remove()));

  const vouches = $$('.vouches img');
  let missing = 0;
  vouches.forEach(img => onMissing(img, () => {
    img.remove();
    if (++missing === vouches.length) {
      const reviews = $('#reviews');
      if (reviews) reviews.hidden = true;
    }
  }));

  const gameLink = $('.game-link');
  const pending = $('.pending');
  if (gameLink && gameLink.href.endsWith('/0000000')) {
    gameLink.hidden = true;
    if (pending) pending.hidden = false;
  }

  let timer;
  const toast = $('#toast');
  function notify(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  $$('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const value = button.dataset.copy;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const el = document.createElement('textarea');
        el.value = value;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.append(el);
        el.select();
        const ok = document.execCommand('copy');
        el.remove();
        if (!ok) throw Error('Copy unavailable');
      }
      notify('Copied: ' + value);
    } catch {
      notify('Discord username: ' + value);
    }
  }));

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // Enter from the direction of scrolling; exit and replay on re-entry.
  // No scroll hijacking or background animation. Use native intersection events.
  if ('IntersectionObserver' in window && window.matchMedia) {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const blocks = $$('.scroll-reveal');
    let observer;
    function setupMotion() {
      if (observer) observer.disconnect();
      document.documentElement.classList.remove('motion-ready');
      blocks.forEach(el => el.classList.remove('is-out'));
      if (motion.matches) return;
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const el = entry.target;
          if (!entry.isIntersecting || entry.intersectionRatio < 0.06) {
            const top = entry.rootBounds ? entry.rootBounds.top : 0;
            const bottom = entry.rootBounds ? entry.rootBounds.bottom : innerHeight;
            el.style.setProperty('--reveal-offset', entry.boundingClientRect.top < (top + bottom) / 2 ? '-14px' : '14px');
            el.classList.add('is-out');
          } else {
            el.classList.remove('is-out');
          }
        });
      }, {rootMargin:'-8px 0px -12px 0px', threshold:[0,0.06]});
      blocks.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top >= innerHeight || r.bottom <= 0) {
          el.style.setProperty('--reveal-offset', r.bottom <= 0 ? '-14px' : '14px');
          el.classList.add('is-out');
        }
        observer.observe(el);
      });
      requestAnimationFrame(() => document.documentElement.classList.add('motion-ready'));
    }
    setupMotion();
    if (motion.addEventListener) motion.addEventListener('change', setupMotion);
  }
})();
