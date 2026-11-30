// Site layer: the live scene is the hero. Esc (or the hint) fades the water back and brings up the info page.
import { t } from './i18n.js';
window.DD_SITE = true; // tells the scene to hide its preview help (set here: the CSP forbids inline scripts)

const $ = (id) => document.getElementById(id);
const body = document.body;
const info = $('info'), hint = document.querySelector('.hint');
const badgeWrap = document.querySelector('.badge-wrap'), badge = $('badge');
const get = $('get'), getOpen = $('get-open'), download = $('download');
const toast = $('toast');
const win = $('win'), winTitle = $('win-title');
const tv = $('tv'), tvVideo = $('tv-video'), tvEnd = $('tv-end'), tvOpen = $('tv-open');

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
  if (open) download.focus({ preventScroll: true });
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

// the simulated desktop: icons select like Finder's; the trailer plays a short teaser, never the whole intro
function setTv(open) {
  if (open === !tv.hidden) return;
  tv.hidden = !open;
  body.classList.toggle('tv-open', open);
  if (open) {
    if (!tvVideo.getAttribute('src')) tvVideo.src = './trailer-preview.mp4';
    tvEnd.hidden = true; tvEnd.parentElement.classList.remove('done');
    tvVideo.currentTime = 0;
    tvVideo.play().catch(() => { tvVideo.controls = true; });
    $('tv-close').focus({ preventScroll: true });
  } else {
    tvVideo.pause();
    tvOpen.focus({ preventScroll: true });
  }
}
// Documents, Projects and Notes open a small window with real links and tips
let winOpener = null;
function setWin(open, icon) {
  if (open === !win.hidden) return;
  win.hidden = !open;
  body.classList.toggle('tv-open', open || !tv.hidden);
  if (open) {
    winOpener = icon;
    for (const pane of win.querySelectorAll('[data-pane]')) pane.hidden = pane.dataset.pane !== icon.dataset.win;
    winTitle.textContent = icon.querySelector('span').textContent;
    $('win-close').focus({ preventScroll: true });
  } else winOpener?.focus({ preventScroll: true });
}
for (const icon of document.querySelectorAll('.ico[data-win]')) icon.addEventListener('click', () => setWin(true, icon));
$('win-close').addEventListener('click', () => setWin(false));
win.addEventListener('click', (e) => { if (e.target === win) setWin(false); });

tvOpen.addEventListener('click', () => setTv(true));
$('tv-close').addEventListener('click', () => setTv(false));
tv.addEventListener('click', (e) => { if (e.target === tv) setTv(false); });
tvVideo.addEventListener('ended', () => { tvEnd.hidden = false; tvEnd.parentElement.classList.add('done'); $('tv-get').focus({ preventScroll: true }); });
$('tv-replay').addEventListener('click', () => { tvEnd.hidden = true; tvEnd.parentElement.classList.remove('done'); tvVideo.currentTime = 0; tvVideo.play(); $('tv-close').focus({ preventScroll: true }); });
$('tv-get').addEventListener('click', () => { setTv(false); setGet(true); });
document.addEventListener('click', (e) => {
  for (const i of document.querySelectorAll('.ico.sel')) i.classList.remove('sel');
  const icon = e.target.closest && e.target.closest('.ico');
  if (icon) icon.classList.add('sel');
});

hint.addEventListener('click', () => setOpen(true));
$('back').addEventListener('click', () => setOpen(false));
info.addEventListener('click', (e) => { if (e.target === info) setOpen(false); });
badge.addEventListener('click', (e) => { e.stopPropagation(); setBadge(!badgeWrap.classList.contains('open')); });
document.addEventListener('click', (e) => { if (!badgeWrap.contains(e.target)) setBadge(false); });
getOpen.addEventListener('click', () => setGet(true));
$('get-close').addEventListener('click', () => setGet(false));
get.addEventListener('click', (e) => { if (e.target === get) setGet(false); });
download.addEventListener('click', () => showToast(t('Downloading Khor.zip'), t('When it finishes, open it from Downloads and drag Khor into Applications.')));

addEventListener('keydown', (e) => {
  const dialog = !win.hidden ? win : !tv.hidden ? tv : !get.hidden ? get : null;
  if (e.key === 'Tab' && dialog) { // keep focus inside the open dialog
    const items = [...dialog.querySelectorAll('button, a, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    return;
  }
  if (e.key !== 'Escape') return;
  e.preventDefault();
  if (!toast.hidden) toast.hidden = true;
  if (!win.hidden) { setWin(false); return; }
  if (!tv.hidden) { setTv(false); return; }
  if (!get.hidden) { setGet(false); return; }
  if (badgeWrap.classList.contains('open')) { setBadge(false); return; }
  setOpen(!body.classList.contains('info-open'));
});
