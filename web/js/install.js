// Install guide: copy buttons with a toast that shows exactly what was copied.
import { t } from './i18n.js';
const toast = document.getElementById('toast');
let timer = 0;
function show(title, text, isError = false) {
  document.getElementById('toast-title').textContent = title;
  document.getElementById('toast-body').textContent = text;
  toast.classList.toggle('error', isError);
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { toast.hidden = true; }, 4200);
}
for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const text = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
      show(t('Copied to clipboard. Paste it into Terminal'), text);
      button.textContent = t('Copied');
      setTimeout(() => { button.textContent = t('Copy'); }, 1800);
    } catch {
      const pre = button.previousElementSibling;
      const range = document.createRange();
      range.selectNodeContents(pre);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
      show(t("Couldn't copy automatically"), t('The command is selected: press ⌘C to copy it.'), true);
    }
  });
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') toast.hidden = true; });

// FAQ: the answer glides open and shut, the chevron turns with it. Without JS the plain <details> still works.
{
  const faq = document.querySelector('.faq');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (faq) faq.classList.add('anim');
  for (const d of document.querySelectorAll('.faq details')) {
    const summary = d.querySelector('summary');
    let anim = null;
    d.classList.toggle('expanded', d.open);
    summary.addEventListener('click', (e) => {
      e.preventDefault();
      const opening = !d.classList.contains('expanded');
      d.classList.toggle('expanded', opening);
      if (reduce.matches) { d.open = opening; return; }
      const from = d.offsetHeight; // where it is right now, even if a previous move is still running
      anim?.cancel();
      d.open = true;
      const border = d.offsetHeight - d.clientHeight;
      const to = opening ? d.scrollHeight + border : summary.offsetHeight + border;
      anim = d.animate({ height: [`${from}px`, `${to}px`] }, { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      anim.onfinish = () => { anim = null; d.open = opening; };
    });
    d.addEventListener('toggle', () => { if (!anim) d.classList.toggle('expanded', d.open); }); // find-in-page can open one
  }
}
