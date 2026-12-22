'use strict';

(() => {
  const mount = document.getElementById('stackCrystal');
  if (!mount) return;

  let requested = false;
  const load = () => {
    if (requested) return;
    requested = true;
    const script = document.createElement('script');
    script.src = new URL('js/stack-crystal.bundle.js', document.baseURI).href;
    script.defer = true;
    document.head.appendChild(script);
  };

  if (window.PortfolioPerformance?.loadWhenVisible) {
    window.PortfolioPerformance.loadWhenVisible(mount, load, 520);
    return;
  }

  if (!('IntersectionObserver' in window)) {
    load();
    return;
  }

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    load();
  }, { rootMargin: '520px 0px' });

  observer.observe(mount);
})();
