'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('.nav-shell');
  const toggle = document.getElementById('navToggle');
  const controls = document.getElementById('navControls');
  const menu = document.getElementById('menuToggle');
  const links = document.getElementById('navLinks');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let isNavExpanded = true;
  let settleTimer;
  let resizeFrame;

  function closeMobileMenu() {
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
    links.classList.remove('open');
  }

  function settle() {
    clearTimeout(settleTimer);
    delete nav.dataset.navMoving;
    controls.inert = !isNavExpanded;
  }

  // Measure on layout changes and before a transition, never on animation frames.
  // All reads and restoration happen before paint, including while minimized.
  function measure() {
    settle();
    nav.dataset.navMeasuring = '';
    nav.dataset.navExpanded = 'true';
    const width = nav.getBoundingClientRect().width;
    const controlsWidth = controls.getBoundingClientRect().width;
    const compactWidth = toggle.getBoundingClientRect().width + 34;
    nav.style.setProperty('--nav-expanded-width', `${width}px`);
    nav.style.setProperty('--nav-controls-width', `${controlsWidth}px`);
    nav.style.setProperty('--nav-compact-width', `${compactWidth}px`);
    nav.dataset.navExpanded = String(isNavExpanded);
    nav.dataset.navReady = '';
    // Commit the restored state without animating a resize or font swap.
    nav.getBoundingClientRect();
    delete nav.dataset.navMeasuring;
  }

  toggle.addEventListener('click', () => {
    if (!nav.hasAttribute('data-nav-moving')) measure();
    // Resolve the natural width to pixels before transitioning to either state.
    nav.dataset.navMoving = '';
    nav.getBoundingClientRect();
    isNavExpanded = !isNavExpanded;
    closeMobileMenu();
    controls.inert = true;
    controls.setAttribute('aria-hidden', String(!isNavExpanded));
    toggle.setAttribute('aria-expanded', String(isNavExpanded));
    toggle.setAttribute('aria-label', isNavExpanded ? 'Minimize navigation' : 'Expand navigation');
    toggle.title = isNavExpanded ? 'Minimize navigation' : 'Expand navigation';
    nav.dataset.navExpanded = String(isNavExpanded);
    clearTimeout(settleTimer);
    if (reducedMotion.matches) settle();
    else settleTimer = setTimeout(settle, 450);
  });

  nav.addEventListener('transitionend', event => {
    if (event.target === nav && event.propertyName === 'width') settle();
  });
  function queueMeasure() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(measure);
  }
  window.addEventListener('resize', queueMeasure, { passive: true });
  // Children can finish their font/media-query layout after the window resize.
  // Observe only natural child sizes, never the animated wrapper itself.
  const layoutObserver = new ResizeObserver(entries => {
    if (entries.some(entry => entry.target !== links || getComputedStyle(links).position !== 'absolute')) {
      queueMeasure();
    }
  });
  [toggle, ...controls.children].forEach(element => layoutObserver.observe(element));
  reducedMotion.addEventListener('change', settle);
  document.fonts.ready.then(measure);
  measure();
});
