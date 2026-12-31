// The right colors from the very first moment, before the rest has loaded.
(() => {
  let mode = new URLSearchParams(location.search).get('theme');
  try { mode = mode || localStorage.getItem('mode'); } catch { /* not kept */ }
  document.documentElement.dataset.theme = mode === 'dark' || mode === 'light' ? mode : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
})();
