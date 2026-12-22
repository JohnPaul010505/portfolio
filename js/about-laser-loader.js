(() => {
  const section = document.getElementById('about');
  const mount = document.getElementById('aboutLaserFlow');
  if (!section || !mount) return;

  const load = () => {
    if (mount.dataset.loaded) return;
    mount.dataset.loaded = 'true';
    const script = document.createElement('script');
    script.src = 'js/laser-flow.bundle.js';
    script.onerror = () => {
      mount.dataset.loaded = '';
      mount.dataset.failed = 'true';
    };
    document.head.append(script);
  };

  if (window.PortfolioPerformance?.loadWhenVisible) {
    window.PortfolioPerformance.loadWhenVisible(section, load, 600);
    return;
  }

  if (!('IntersectionObserver' in window)) {
    load();
    return;
  }

  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      load();
    }
  }, { rootMargin: '600px 0px' });

  observer.observe(section);
})();
