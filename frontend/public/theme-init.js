// Runs before CSS/application startup to avoid a light/default-theme flash.
(() => {
  let theme = 'paper', mode = 'system';
  try {
    const raw = localStorage.getItem('seekhein:theme');
    const saved = raw === 'light' || raw === 'dark' ? { mode: raw } : JSON.parse(raw || '{}');
    if (['teal', 'indigo', 'emerald', 'coral', 'gold', 'ember', 'lime', 'violet', 'paper', 'ocean'].includes(saved?.theme)) theme = saved.theme;
    if (['light', 'dark', 'system'].includes(saved?.mode)) mode = saved.mode;
  } catch { /* Defaults work without storage. */ }
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.mode = mode;
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
})();
