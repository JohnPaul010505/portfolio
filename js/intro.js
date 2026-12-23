'use strict';

// Start before the first paint. Without JavaScript the portfolio remains visible.
(() => {
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const screen = document.getElementById('introScreen');
  const replay = document.getElementById('replayIntro');
  const skipButton = document.getElementById('skipIntro');
  let originalLogo, failsafe, initialWidth;
  let replaying = false;

  // The handoff transfers SVG definitions to the star. Keep a pristine source
  // for replays without a reload or duplicate IDs in the document.
  function syncReplay() {
    replay.hidden = motion.matches || !window.gsap || !window.MotionPathPlugin;
  }
  syncReplay();
  motion.addEventListener('change', syncReplay);
  replay.addEventListener('click', () => {
    if (motion.matches || root.classList.contains('intro-active')) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    timeline?.kill();
    releaseControls();
    window.PortfolioJourney?.skipEntrance();
    replaying = true;
    complete = false;
    screen.hidden = false;
    root.classList.add('intro-active', 'intro-pending');
    playIntro();
    skipButton.focus({ preventScroll: true });
  });
  skipButton.addEventListener('click', skip);
  let background = [];
  let complete = false;
  let flyer, timeline;
  const faded = new Map();

  function releaseControls() {
    document.removeEventListener('keydown', onKeyDown);
    motion.removeEventListener('change', onMotionChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('touchstart', skip);
    window.removeEventListener('wheel', skip);
  }

  function finish() {
    if (complete) return;
    complete = true;
    window.clearTimeout(failsafe);
    flyer?.remove();
    const restoreFocus = screen?.contains(document.activeElement);
    root.classList.remove('intro-active', 'intro-pending', 'intro-playing', 'intro-leaving', 'intro-revealing');
    try { sessionStorage.setItem('portfolio-intro', 'seen'); } catch {}
    background.forEach(([element, wasInert]) => { element.inert = wasInert; });
    if (screen) screen.hidden = true;
    faded.forEach((opacity, element) => { element.style.opacity = opacity; });
    faded.clear();
    if (restoreFocus || (replaying && document.activeElement === document.body)) {
      (replaying ? replay : document.getElementById('main')).focus({ preventScroll: true });
    }
    replaying = false;
    document.dispatchEvent(new Event('portfolio:intro-finished'));
  }

  function skip() {
    timeline?.kill();
    window.PortfolioJourney?.skipEntrance();
    finish();
    releaseControls();
  }
  function onResize() {
    // Initial viewport events and browser toolbar changes aren't a skip request.
    if (innerWidth !== initialWidth) skip();
  }
  function onKeyDown(event) {
    if (event.key === 'Escape' || event.key === 'Tab') skip();
  }
  function onMotionChange(event) {
    if (event.matches) skip();
  }
  function onVisibilityChange() {
    timeline?.paused(document.hidden);
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted && root.classList.contains('intro-active')) skip();
  });

  // The script is deferred after GSAP. Start as soon as the SVG is parsed,
  // without waiting for unrelated page components to initialize.
  function playIntro() {
    if (complete || !root.classList.contains('intro-pending')) return;
    const { gsap } = window;
    if (motion.matches || !screen || !gsap || !window.MotionPathPlugin) { skip(); return; }
    root.classList.add('intro-playing');
    // The pre-paint safety timer now hands off to this playback watchdog.
    failsafe = window.setTimeout(skip, 5500);
    initialWidth = innerWidth;
    const logo = screen.querySelector('.intro-logo');
    if (!originalLogo) originalLogo = logo.cloneNode(true);
    else logo.replaceWith(originalLogo.cloneNode(true));

    background = [...document.body.children]
      .filter(element => element !== screen && element.tagName !== 'SCRIPT')
      .map(element => [element, element.inert]);
    background.forEach(([element]) => { element.inert = true; });
    document.addEventListener('keydown', onKeyDown);
    motion.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', onResize);
    // A visitor's scroll intent always takes priority over the splash.
    window.addEventListener('touchstart', skip, { passive: true, once: true });
    window.addEventListener('wheel', skip, { passive: true, once: true });
    const route = document.getElementById('introOrbitRoute');
    const orbitLight = document.getElementById('introOrbitLight');
    const ruleLight = document.getElementById('introRuleLight');
    const nameLight = document.getElementById('introNameLight');
    const mark = document.getElementById('introMarkVisible');
    const outline = document.getElementById('introMarkOutline');
    const tips = document.getElementById('introPenTips');
    const traces = [...screen.querySelectorAll('.intro-orbit-trace')];
    if (!route || !orbitLight || !ruleLight || !nameLight || !mark || !outline || !tips) {
      skip();
      return;
    }

    const clamp = value => Math.max(0, Math.min(1, value));
    const smooth = value => { const p = clamp(value); return p * p * (3 - 2 * p); };
    // Match the existing CSS timing curves without a second animation clock.
    const bezier = (x1, y1, x2, y2) => progress => {
      if (progress <= 0 || progress >= 1) return clamp(progress);
      const coordinate = (t, a, b) => 3*(1-t)*(1-t)*t*a + 3*(1-t)*t*t*b + t*t*t;
      let low = 0, high = 1, t = progress;
      for (let i = 0; i < 16; i++) {
        if (coordinate(t, x1, x2) < progress) low = t;
        else high = t;
        t = (low + high) / 2;
      }
      return coordinate(t, y1, y2);
    };
    const rememberOpacity = element => {
      if (!faded.has(element)) faded.set(element, element.style.opacity);
      return element;
    };
    function prepare(path, delay, duration, name = false) {
      const raw = window.MotionPathPlugin.stringToRawPath(path.getAttribute('d'));
      window.MotionPathPlugin.cacheRawPathMeasurements(raw, 16);
      const length = raw.totalLength;
      path.style.strokeDasharray = `${length} ${length}`;
      path.style.strokeDashoffset = length;
      const tip = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      tip.setAttribute('r', name ? '1.6' : '3.4');
      tip.setAttribute('class', 'intro-pen-tip');
      tip.setAttribute('opacity', '0');
      tips.append(tip);
      return { path, raw, length, delay, duration, tip };
    }
    const outlines = [...outline.querySelectorAll('path')].map((path, i) =>
      prepare(path, [100, 340, 860][i], [930, 1000, 480][i]));
    const sheen = document.getElementById('introFinishLight');
    const glyphs = [...screen.querySelectorAll('.intro-name-glyph')];
    const nameOutlines = glyphs.map((glyph, i) => prepare(glyph.querySelector('.intro-name-outline'), 1900 + i * 28, 260, true));
    // Sample geometry in JS to avoid synchronous SVG layout after every stroke write.
    const routePath = window.MotionPathPlugin.stringToRawPath(route.getAttribute('d'));
    window.MotionPathPlugin.cacheRawPathMeasurements(routePath, 32);
    const endAngle = window.MotionPathPlugin.getPositionOnPath(routePath, 1, true).angle;
    function draw(item, elapsed) {
      const progress = clamp((elapsed - item.delay) / item.duration);
      if (item.lastProgress === progress) return;
      item.lastProgress = progress;
      item.path.style.strokeDashoffset = item.length * (1 - progress);
      item.path.style.opacity = progress > 0 ? '1' : '0';
      if (progress > 0 && progress < 1) {
        const point = window.MotionPathPlugin.getPositionOnPath(item.raw, progress);
        item.tip.setAttribute('cx', point.x);
        item.tip.setAttribute('cy', point.y);
        item.tip.setAttribute('opacity', Math.min(1, progress * 12, (1 - progress) * 12));
      } else item.tip.setAttribute('opacity', '0');
    }
    const fills = glyphs.map(glyph => glyph.querySelector('.intro-name-fill'));
    const strokes = glyphs.map(glyph => glyph.querySelector('.intro-name-outline'));
    const paintedFills = [];
    let lastPaint = -Infinity, lastFill = -1, lastOrbit = -1;
    function paint(elapsed) {
      const now = performance.now();
      if (elapsed < 3050 && now - lastPaint < (window.PortfolioPerformance?.quality === 'low' ? 25 : 7)) return;
      lastPaint = now;
      outlines.forEach(item => draw(item, elapsed));
      nameOutlines.forEach(item => draw(item, elapsed));
      const fill = smooth((elapsed - 1510) / 440);
      if (fill !== lastFill) {
        lastFill = fill;
        mark.setAttribute('opacity', fill);
        sheen.setAttribute('transform', `translate(${400 + fill * 800} 0)`);
        sheen.setAttribute('opacity', String(Math.sin(fill * Math.PI) * .3));
        outline.setAttribute('opacity', 1 - fill * .88);
      }
      glyphs.forEach((glyph, i) => {
        const nameFill = smooth((elapsed - 2600 - i * 8) / 220);
        if (paintedFills[i] === nameFill) return;
        paintedFills[i] = nameFill;
        fills[i].style.opacity = nameFill;
        strokes[i].style.strokeOpacity = 1 - nameFill * .9;
      });
      // Original star route, duration, easing, and trail are preserved.
      const progress = clamp((elapsed - 500) / 1700);
      if (progress === lastOrbit) return;
      lastOrbit = progress;
      const eased = 1 - Math.pow(1 - progress, 2.4);
      const point = window.MotionPathPlugin.getPositionOnPath(routePath, eased, true);
      const angle = point.angle - endAngle;
      const visible = Math.min(1, progress / .12);
      const ruleX = 290 + eased * 935;
      const settle = Math.max(0, (progress - .72) / .28);

      traces.forEach(trace => {
        trace.style.strokeDashoffset = 1 - eased;
        trace.style.opacity = visible;
      });
      nameLight.setAttribute('gradientTransform', `translate(${ruleX - 20 + settle * 130} 0)`);
      orbitLight.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
      orbitLight.setAttribute('opacity', String(visible));
      ruleLight.setAttribute('transform', `translate(${ruleX} 727)`);
      ruleLight.setAttribute('opacity', String(visible));
    }

    function dockMark() {
      if (complete) return;
      const mark = document.getElementById('introMarkVisible');
      const wordmark = document.getElementById('navMarkArtwork');
      if (!mark || !wordmark) { skip(); return; }
      // Measure both ends in viewport coordinates; no guessed navbar offsets.
      const bounds = mark.getBoundingClientRect();
      const artwork = mark.getBBox();
      root.classList.add('intro-leaving');
      const target = wordmark.getBoundingClientRect();
      const scale = Math.min(target.width / bounds.width, target.height / bounds.height);
      const dx = target.left + target.width / 2 - (bounds.left + bounds.width / 2);
      const dy = target.top + target.height / 2 - (bounds.top + bounds.height / 2);
      flyer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      flyer.classList.add('intro-flyer');
      flyer.setAttribute('aria-hidden', 'true');
      flyer.setAttribute('viewBox', `${artwork.x} ${artwork.y} ${artwork.width} ${artwork.height}`);
      Object.assign(flyer.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px` });
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#introMarkArtwork');
      flyer.appendChild(use);
      document.body.appendChild(flyer);
      const flight = { progress: 0 };
      timeline.to(flight, { progress: 1, duration: 1.1, ease: bezier(.65, 0, .25, 1),
        onUpdate: () => {
          const p = flight.progress;
          flyer.style.transform = `translate(${dx*p}px, ${dy*p}px) scale(${1+(scale-1)*p})`;
        }
      }, 3.34);
      const artworkGroups = [...screen.querySelectorAll('.intro-logo > g:not(#introOrbitLight):not([mask])')];
      artworkGroups.forEach(rememberOpacity);
      timeline.to(artworkGroups, { opacity: 0, duration: .5, ease: bezier(.25, .1, .25, 1) }, 3.34);
      timeline.to(rememberOpacity(screen), { opacity: 0, duration: .65, ease: bezier(.42, 0, .58, 1) }, 3.34);
      const navMark = rememberOpacity(wordmark.closest('.wordmark'));
      timeline.set(navMark, { opacity: 0 }, 3.34);
      timeline.to(navMark, { opacity: 1, duration: .2112, ease: 'none' }, 4.0888);
      root.classList.remove('intro-pending');
      root.classList.add('intro-revealing');
      // Hand back scrolling and keyboard access while the logo finishes docking.
      background.forEach(([element, wasInert]) => { element.inert = wasInert; });
      background = [];
      const matrix = screen.querySelector('.intro-logo').getScreenCTM();
      if (matrix && window.PortfolioJourney) {
        // Pass the original C's exact screen coordinates to the shared ribbon.
        // The logo keeps its existing docking flight while this star continues.
        const project = (x, y) => {
          const point = new DOMPoint(x, y).matrixTransform(matrix);
          return { x: point.x, y: point.y };
        };
        window.PortfolioJourney.start({
          arc: [[950,540],[820,686],[633,666],[570,515],
            [548,462],[592,394],[649,342],[762,238],[895,230],[1015,280]].map(([x,y]) => project(x,y)),
          scale: Math.hypot(matrix.a, matrix.b), matrix: [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f],
          width: innerWidth, height: innerHeight
        }, timeline, 3.34);
      }
    }

    paint(0);
    const clock = { elapsed: 0 };
    timeline = gsap.timeline({ paused: true, onComplete: releaseControls });
    // Leave time to read the completed signature, then follow the star.
    timeline.timeScale(1.6);
    timeline.to(clock, { elapsed: 3050, duration: 3.05, ease: 'none', onUpdate: () => paint(clock.elapsed) }, .08);
    // The 210ms artwork hold, docking flight, hero handoff and splash release
    // all share this clock. Hiding the splash does not stop the hero sequence.
    timeline.call(dockMark, [], 3.34);
    timeline.call(finish, [], 4.44);
    if (!document.hidden) timeline.play(0);
  }
  playIntro();
})();
