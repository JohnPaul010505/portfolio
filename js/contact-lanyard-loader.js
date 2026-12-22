(() => {
  const section = document.getElementById('contact');
  const mount = document.getElementById('contactLanyard');
  if (!section || !mount) return;

  const load = () => {
    if (mount.dataset.loaded) return;
    mount.dataset.loaded = 'true';
    const script = document.createElement('script');
    script.src = 'js/contact-lanyard.bundle.js';
    script.onerror = () => {
      mount.dataset.loaded = '';
      mount.dataset.failed = 'true';
    };
    document.head.append(script);
  };

  if (window.PortfolioPerformance?.loadWhenVisible) {
    window.PortfolioPerformance.loadWhenVisible(section, load, 700);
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
  }, { rootMargin: '700px 0px' });
  observer.observe(section);
})();
