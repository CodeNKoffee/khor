// Site layer: the live scene is the hero. Esc (or the hint) fades the water back and brings up the info page.
window.DD_SITE = true; // tells the scene to hide its preview help (set here: the CSP forbids inline scripts)

const COMMAND = 'git clone https://github.com/CodeNKoffee/khor.git && cd khor && ./build.sh install';
const $ = (id) => document.getElementById(id);
const body = document.body;
const info = $('info'), hint = document.querySelector('.hint');
const badgeWrap = document.querySelector('.badge-wrap'), badge = $('badge');
const get = $('get'), getOpen = $('get-open'), copy = $('copy'), cmd = $('cmd');
const toast = $('toast');
cmd.textContent = COMMAND;

function setOpen(open) {
  body.classList.toggle('info-open', open);
  info.setAttribute('aria-hidden', String(!open));
  if (!open) { setBadge(false); setGet(false); }
  if (open) getOpen.focus({ preventScroll: true });
  else hint.blur();
}

function setBadge(open) {
  badgeWrap.classList.toggle('open', open);
  badge.setAttribute('aria-expanded', String(open));
}

function setGet(open) {
  if (open === !get.hidden) return;
  get.hidden = !open;
  if (open) copy.focus({ preventScroll: true });
  else if (body.classList.contains('info-open')) getOpen.focus({ preventScroll: true });
}

let toastTimer = 0;
function showToast(title, text, isError = false) {
  $('toast-title').textContent = title;
  $('toast-body').textContent = text;
  toast.classList.toggle('error', isError);
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

async function copyCommand() {
  try {
    await navigator.clipboard.writeText(COMMAND);
    showToast('Copied to clipboard. Paste it into Terminal', COMMAND);
  } catch {
    if (get.hidden) { // the dialog closed before the copy failed: there's no visible command to select
      showToast("Couldn't copy automatically", 'Open "Get Khor for Mac" again to copy the command by hand.', true);
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(cmd);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    showToast("Couldn't copy automatically", 'The command is selected: press ⌘C to copy it.', true);
  }
}

hint.addEventListener('click', () => setOpen(true));
$('back').addEventListener('click', () => setOpen(false));
info.addEventListener('click', (e) => { if (e.target === info) setOpen(false); });
badge.addEventListener('click', (e) => { e.stopPropagation(); setBadge(!badgeWrap.classList.contains('open')); });
document.addEventListener('click', (e) => { if (!badgeWrap.contains(e.target)) setBadge(false); });
getOpen.addEventListener('click', () => setGet(true));
$('get-close').addEventListener('click', () => setGet(false));
get.addEventListener('click', (e) => { if (e.target === get) setGet(false); });
copy.addEventListener('click', copyCommand);

addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !get.hidden) { // keep focus inside the dialog
    const items = [...get.querySelectorAll('button, a, [tabindex="0"]')];
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    return;
  }
  if (e.key !== 'Escape') return;
  e.preventDefault();
  if (!toast.hidden) toast.hidden = true;
  if (!get.hidden) { setGet(false); return; }
  if (badgeWrap.classList.contains('open')) { setBadge(false); return; }
  setOpen(!body.classList.contains('info-open'));
});
