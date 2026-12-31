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
