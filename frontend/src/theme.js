(function(){
  const STORAGE_KEY = 'theme';
  const prefersDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

  function getSavedTheme() {
    try { return localStorage.getItem(STORAGE_KEY) || ''; } catch(e) { return ''; }
  }
  function saveTheme(v) {
    try { localStorage.setItem(STORAGE_KEY, v); } catch(e) {}
  }

  function applyTheme(mode) {
    const isDark = mode === 'dark';
    document.documentElement.classList.toggle('theme-dark', isDark);
    document.body?.classList.toggle('theme-dark', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const btns = document.querySelectorAll('#themeToggle');
    btns.forEach(btn => {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('title', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      const icon = btn.querySelector('.theme-icon');
      const label = btn.querySelector('.theme-label');
      if (icon) icon.textContent = isDark ? '☀️' : '🌙';
      if (label) label.textContent = isDark ? 'Light' : 'Dark';
    });
  }

  function currentMode() {
    const saved = getSavedTheme();
    if (saved === 'dark' || saved === 'light') return saved;
    return prefersDark() ? 'dark' : 'light';
  }

  function toggleTheme() {
    const next = currentMode() === 'dark' ? 'light' : 'dark';
    saveTheme(next);
    applyTheme(next);
  }

  function init() {
    applyTheme(currentMode());

    // Dynamic header on scroll
    function updateHeaderOnScroll() {
      const header = document.querySelector('header');
      if (!header) return;
      const scrolled = window.scrollY > 8;
      header.classList.toggle('scrolled', scrolled);
    }
    updateHeaderOnScroll();
    window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });

    document.addEventListener('click', (e) => {
      const t = e.target;
      const btn = t && (t.id === 'themeToggle' ? t : t.closest && t.closest('#themeToggle'));
      if (btn) {
        e.preventDefault();
        toggleTheme();
      }
    });

    try {
      if (!getSavedTheme()) {
        const mql = window.matchMedia('(prefers-color-scheme: dark)');
        mql.addEventListener?.('change', () => applyTheme(mql.matches ? 'dark' : 'light'));
      }
    } catch(e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
