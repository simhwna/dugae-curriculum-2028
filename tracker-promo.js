(() => {
  'use strict';
  // Start the campaign at midnight in Korea, regardless of the visitor's time zone.
  if (Date.now() < Date.parse('2027-01-01T00:00:00+09:00')) return;

  const popup = document.getElementById('tracker-promo');
  if (!popup || typeof popup.showModal !== 'function') return;

  const key = 'dugae:tracker-launch:hidden-date';
  const localDate = () => {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  };
  try {
    if (localStorage.getItem(key) === localDate()) return;
  } catch { /* The popup still works if browser storage is blocked. */ }

  const close = () => { if (popup.open) popup.close(); };
  popup.querySelector('[data-promo-close]').addEventListener('click', close);
  popup.querySelector('[data-promo-hide-today]').addEventListener('click', () => {
    try { localStorage.setItem(key, localDate()); } catch { /* Still dismiss. */ }
    close();
  });
  popup.querySelector('.tracker-promo-link').addEventListener('click', close);
  window.addEventListener('storage', event => {
    if (event.key === key && event.newValue === localDate()) close();
  });
  if (!document.querySelector('dialog[open]')) popup.showModal();
})();
