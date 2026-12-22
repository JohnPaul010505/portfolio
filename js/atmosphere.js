'use strict';

// Reuse the illustrated background, so its moving and still versions line up.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const surfaces = [...document.querySelectorAll('.hero, .intro-screen')];
  const visible = new Set();
  function sync() {
    surfaces.forEach(surface => surface.classList.toggle('ambient-running', visible.has(surface) && !surface.hidden && !reduced.matches && !document.hidden));
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
    sync();
  });
  surfaces.forEach(surface => observer.observe(surface));
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();

  fetch('assets/orbital-background.svg').then(response => {
    if (!response.ok) throw new Error('Background unavailable');
    return response.text();
  }).then(source => {
    const original = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    surfaces.forEach((surface, surfaceIndex) => {
      const svg = original.cloneNode(true);
      svg.classList.add('atmosphere');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      // Unique paint-server IDs are required when the same SVG appears twice.
      svg.querySelectorAll('[id]').forEach(node => {
        const id = node.id;
        node.id = `${id}-ambient-${surfaceIndex}`;
        svg.querySelectorAll(`[fill="url(#${id})"]`).forEach(paint => paint.setAttribute('fill', `url(#${node.id})`));
      });
      [...svg.children].filter(node => node.tagName === 'circle' && +node.getAttribute('r') < 2).forEach((star, i) => {
        if (i % (window.PortfolioPerformance?.compact ? 6 : 3)) return;
        star.classList.add('ambient-star');
        star.style.setProperty('--duration', `${4 + i % 5}s`);
        star.style.setProperty('--delay', `${-(i % 11)}s`);
      });
      const orbits = svg.querySelector('g[fill="none"]');
      [...orbits.children].forEach((path, i) => {
        const light = path.cloneNode(true);
        light.classList.add('ambient-orbit');
        light.setAttribute('pathLength', '1');
        light.style.setProperty('--duration', `${16 + i * 5}s`);
        light.style.setProperty('--delay', `${-i * 6}s`);
        orbits.append(light);
      });
      surface.prepend(svg);
      surface.classList.add('has-atmosphere');
    });
    sync();
  }).catch(() => {}); // The original static background remains available.
})();
