// Site layer: the live scene is the hero. Esc (or the hint) fades the water back and brings up the info page.
window.DD_SITE = true; // tells the scene to hide its preview help (set here: the CSP forbids inline scripts)
const body = document.body;
const info = document.getElementById('info');
const hint = document.querySelector('.hint');
const copy = document.getElementById('copy');
const COMMAND = 'git clone https://github.com/CodeNKoffee/khor.git && cd khor && ./build.sh install';

function setOpen(open) {
  body.classList.toggle('info-open', open);
  info.setAttribute('aria-hidden', String(!open));
  if (open) copy.focus({ preventScroll: true });
  else hint.blur();
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); setOpen(!body.classList.contains('info-open')); }
});
hint.addEventListener('click', () => setOpen(true));
document.getElementById('back').addEventListener('click', () => setOpen(false));
info.addEventListener('click', (e) => { if (e.target === info) setOpen(false); });

copy.addEventListener('click', async () => {
  const label = copy.textContent;
  try {
    await navigator.clipboard.writeText(COMMAND);
    copy.textContent = 'Copied. Paste it in Terminal';
  } catch {
    copy.textContent = COMMAND;
  }
  setTimeout(() => { copy.textContent = label; }, 2600);
});
