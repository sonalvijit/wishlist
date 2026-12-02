(() => {
  const key = 'wishboard-theme';
  const button = document.querySelector('.theme-toggle');
  const meta = document.getElementById('theme-color-meta');

  function applyTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to pitch dark theme');
      button.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
      button.querySelector('.theme-label').textContent = dark ? 'Light mode' : 'Pitch dark';
    }
    if (meta) meta.content = dark ? '#000000' : '#f8fafc';
  }

  let theme = 'light';
  try { theme = localStorage.getItem(key) || 'light'; } catch (_) {}
  applyTheme(theme);

  button?.addEventListener('click', () => {
    theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    try { localStorage.setItem(key, theme); } catch (_) {}
  });
})();
