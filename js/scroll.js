'use strict';

// One scroll-authored sequence: a study index and its opening project frames.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 700px)');
  const root = document.documentElement;
  const cards = [...document.querySelectorAll('.project-card')];
  const links = [...document.querySelectorAll('.study-index a')];
  const ribbon = document.querySelector('.type-ribbon');
  const visible = new Set();
  const entrances = new Map();
  let frame = 0;
  let activeId = '';
  let geometryDirty = true, geometry = [], ribbonGeometry;
  const invalidate = () => { geometryDirty = true; queue(); };
  const clamp = value => Math.max(0, Math.min(1, value));
  const enabled = () => !reduced.matches;

  function applyPreference() {
    root.dataset.scrollMotion = enabled() ? 'on' : 'off';
    if (!enabled()) {
      entrances.forEach(animation => animation.cancel());
      entrances.clear();
    }
    queue();
  }

  function update() {
    frame = 0;
    if (document.hidden) return;
    if (geometryDirty) {
      geometry = cards.filter(card => !card.classList.contains('is-filtered')).map(card => {
        const rect = card.getBoundingClientRect();
        return { card, top: rect.top + scrollY, height: rect.height };
      });
      const rect = ribbon.getBoundingClientRect();
      ribbonGeometry = { top: rect.top + scrollY, height: rect.height };
      geometryDirty = false;
    }
    const boxes = geometry.map(({card, top, height}) => ({ card, rect: {top: top - scrollY, height} }));
    const ribbonRect = { top: ribbonGeometry.top - scrollY, bottom: ribbonGeometry.top + ribbonGeometry.height - scrollY, height: ribbonGeometry.height };
    const current = [...boxes].reverse().find(({ rect }) => rect.top <= innerHeight * .48) || boxes[0];
    const nextId = current?.card.id || '';
    if (nextId !== activeId) {
      activeId = nextId;
      links.forEach(link => {
        if (link.hash === `#${activeId}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    boxes.forEach(({ card, rect }) => {
      const link = links.find(item => item.hash === `#${card.id}`);
      const reading = clamp((innerHeight * .8 - rect.top) / Math.max(1, rect.height));
      link?.style.setProperty('--study-progress', reading.toFixed(4));
      if (!visible.has(card) || !enabled() || root.dataset.starJourney === 'on') return;
      const arrival = clamp((innerHeight * .98 - rect.top) / (innerHeight * .65));
      const remaining = (1 - arrival) ** 1.5;
      card.style.setProperty('--frame-inset', `${(remaining * (compact.matches ? 3 : 6)).toFixed(3)}%`);
      card.style.setProperty('--frame-scale', (1 - remaining * .055).toFixed(4));
      card.style.setProperty('--frame-rise', `${(remaining * (compact.matches ? 20 : 54)).toFixed(2)}px`);
      card.style.setProperty('--frame-angle', `${(remaining * (compact.matches ? 0 : 5)).toFixed(3)}deg`);
    });
    if (enabled() && ribbonRect.top < innerHeight && ribbonRect.bottom > 0) {
      const travel = clamp((innerHeight - ribbonRect.top) / (innerHeight + ribbonRect.height));
      ribbon.style.setProperty('--ribbon-travel', `${(-travel * (compact.matches ? 100 : 260)).toFixed(2)}px`);
    }
  }
  function queue() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(update);
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
    queue();
  }, { rootMargin: '160px 0px' });
  cards.forEach(card => observer.observe(card));

  // A restrained typographic entrance for major headings, separate from the studies.
  const headingObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      headingObserver.unobserve(entry.target);
      if (!enabled()) return;
      const heading = entry.target;
      const keyframes = compact.matches ? [
        { transform: 'translateY(18px)', opacity: .55 }, { transform: 'translateY(0)', opacity: 1 }
      ] : [
        { clipPath: 'inset(0 0 28% 0)', translate: '0 18px', opacity: .55 },
        { clipPath: 'inset(0 0 0% 0)', translate: '0 0', opacity: 1 }
      ];
      const animation = heading.animate(keyframes, { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
      entrances.set(heading, animation);
      animation.onfinish = animation.oncancel = () => entrances.delete(heading);
    });
  }, { threshold: .25 });
  document.querySelectorAll('#stackTitle,#expertiseTitle,#aboutTitle,#contactTitle').forEach(heading => headingObserver.observe(heading));

  document.addEventListener('portfolio:filterchange', () => {
    links.forEach(link => { link.hidden = document.querySelector(link.hash).classList.contains('is-filtered'); });
    activeId = '';
    invalidate();
    cards.find(card => !card.classList.contains('is-filtered'))?.scrollIntoView({ behavior: enabled() ? 'smooth' : 'instant', block: 'start' });
  });
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', invalidate, { passive: true });
  new ResizeObserver(invalidate).observe(document.querySelector('main'));
  document.fonts?.ready.then(invalidate);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else queue();
  });
  window.addEventListener('pageshow', queue);
  reduced.addEventListener('change', applyPreference);
  compact.addEventListener('change', queue);
  applyPreference();
})();
