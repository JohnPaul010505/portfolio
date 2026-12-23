'use strict';

// Run before the stylesheet to avoid flashing the wrong theme on page load.
(() => {
  const root = document.documentElement;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'portfolio-theme';
  let preference = null;
  let changingTheme = false;

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'dark' || saved === 'light') preference = saved;
  } catch { /* Private browsing can make storage unavailable. */ }

  root.dataset.theme = preference || (systemTheme.matches ? 'dark' : 'light');

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('themeToggle');
    const metaColor = document.querySelector('meta[name="theme-color"]');
    const portraitPhoto = document.getElementById('portraitPhoto');
    const sunglasses = [...document.querySelectorAll('.portrait-sunglasses')];
    let sunglassesReady;

    function applyTheme(theme) {
      root.dataset.theme = theme;
      const isLight = theme === 'light';
      const label = `Switch to ${isLight ? 'dark' : 'light'} theme`;
      button.setAttribute('aria-checked', String(!isLight));
      button.title = label;
      metaColor.content = isLight ? '#fbf7ef' : '#0a0a0b';
      portraitPhoto.alt = `Portrait of John Paul Hoquiton${isLight ? ' wearing black sunglasses' : ''}`;
      // Canvas pixels must be repainted before the new snapshot is captured.
      document.dispatchEvent(new Event('portfolio:themechange'));
    }

    async function changeTheme(theme, animate) {
      if (changingTheme || theme === root.dataset.theme) return;
      changingTheme = true;
      button.setAttribute('aria-busy', 'true');
      root.classList.add('theme-changing');
      let transition;
      let settled;
      let applied = false;
      const update = () => {
        if (applied) return;
        applyTheme(theme);
        applied = true;
      };

      try {
        if (theme === 'light') {
          // Include the decoded sunglasses in the new theme snapshot itself.
          sunglassesReady ||= Promise.all(sunglasses.map(image => {
            // A hidden lazy image cannot satisfy decode until explicitly requested.
            image.loading = 'eager';
            return image.decode().catch(() => {});
          }));
          await sunglassesReady;
        }
        if (!animate || reducedMotion.matches || !document.startViewTransition) {
          update();
          return;
        }

        const rect = button.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const radius = Math.ceil(Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        ));

        transition = document.startViewTransition(update);
        // Attach rejection handlers immediately, including when a hidden tab skips it.
        settled = transition.finished.catch(() => {});
        await transition.ready;
        const compact = window.PortfolioPerformance?.compact;
        const reveal = root.animate(compact ? { opacity: [0, 1] } : {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`
          ]
        }, {
          duration: compact ? 220 : 650,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
          fill: 'both'
        });
        await reveal.finished;
        await settled;
      } catch {
        // A skipped snapshot or unsupported pseudo-element animation still changes theme.
        transition?.skipTransition();
        update();
        if (settled) await settled;
      } finally {
        // Commit final colors while CSS transitions are suppressed, including fallbacks.
        getComputedStyle(root).backgroundColor;
        root.classList.remove('theme-changing');
        button.removeAttribute('aria-busy');
        changingTheme = false;
      }
    }

    applyTheme(root.dataset.theme);
    button.addEventListener('click', () => {
      if (changingTheme) return;
      preference = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(storageKey, preference); } catch { /* Keep in memory. */ }
      void changeTheme(preference, true);
    });

    systemTheme.addEventListener('change', event => {
      if (!preference) void changeTheme(event.matches ? 'dark' : 'light', false);
    });
  });
})();
