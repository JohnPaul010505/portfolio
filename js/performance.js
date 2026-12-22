'use strict';

// Device-sized budgets, shared by the decorative effects. Native scrolling stays
// in charge; the scroll listener only postpones optional initialization.
(() => {
  const compact = matchMedia('(max-width: 1024px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const state = window.PortfolioPerformance = { quality: 'full', compact: false, reducedMotion: false, scrolling: false };
  let idleTimer;
  function update() {
    state.compact = compact.matches;
    state.reducedMotion = motion.matches;
    const limited = connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    state.quality = limited ? 'low' : state.compact ? 'balanced' : 'full';
    document.documentElement.dataset.renderQuality = state.quality;
    document.dispatchEvent(new Event('portfolio:qualitychange'));
  }
  function idle() {
    clearTimeout(idleTimer);
    state.scrolling = false;
    document.dispatchEvent(new Event('portfolio:scrollidle'));
  }
  window.addEventListener('scroll', () => {
    state.scrolling = true;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(idle, 140);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) idle(); });
  window.addEventListener('pageshow', idle);
  compact.addEventListener('change', update);
  motion.addEventListener('change', update);
  connection?.addEventListener?.('change', update);

  // A waiting effect stays observed until it can mount. Heavy work never starts
  // during a compact-device swipe or in an inactive tab.
  state.loadWhenVisible = (element, load, margin = 500) => {
    let visible = false, done = false;
    const tryLoad = () => {
      if (done || !visible || document.hidden || (state.compact && state.scrolling)) return;
      done = true;
      observer?.disconnect();
      document.removeEventListener('portfolio:scrollidle', tryLoad);
      document.removeEventListener('visibilitychange', tryLoad);
      load();
    };
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      tryLoad();
    }, { rootMargin: `${state.compact ? Math.min(margin, 250) : margin}px 0px` }) : null;
    document.addEventListener('portfolio:scrollidle', tryLoad);
    document.addEventListener('visibilitychange', tryLoad);
    if (observer) observer.observe(element);
    else { visible = true; tryLoad(); }
  };
  update();
})();
