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
