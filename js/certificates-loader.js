(() => {
  const mount = document.getElementById('certificateArchive');
  if (!mount) return;
  const load = () => {
    const script = document.createElement('script');
    script.src = 'js/certificates.bundle.js';
    script.onerror = () => {
      mount.innerHTML = '<p class="archive-load-note">The archive could not load. <button type="button">Try again</button></p>';
      mount.querySelector('button').addEventListener('click', load, { once: true });
    };
    document.head.append(script);
  };
  if (window.PortfolioPerformance?.loadWhenVisible) {
    window.PortfolioPerformance.loadWhenVisible(mount, load, 600);
    return;
  }

  if (!('IntersectionObserver' in window)) { load(); return; }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); load(); }
  }, { rootMargin: '600px' });
  observer.observe(mount);
})();
