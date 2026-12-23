'use strict';

// The technology satellites and the journey star consume the same phase.
// This clock runs only while the star is settled in the visible stack section.
(() => {
  const element = document.getElementById('stackOrbit');
  if (!element || !window.gsap) return;
  const items = [...element.querySelectorAll('[data-stack-index]')];
  const section = element.closest('section');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ns = 'http://www.w3.org/2000/svg';
  const tau = Math.PI * 2, tilt = -Math.PI / 15, origin = -Math.PI / 8;
  const clock = { turns: 0 };
  const masks = document.createElementNS(ns, 'g');
  masks.setAttribute('class', 'journey-stack-occluders');
  const outlines = items.map(() => {
    const group = document.createElementNS(ns, 'g');
    masks.append(group);
    for (let i = 0; i < 3; i++) {
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('rx', i ? '3' : '12');
      group.append(rect);
    }
    return group;
  });
  let geometry, active = false, visible = false, inspecting = false, lastRendered;
  let runningIntent = false, ramp;
  let lengths = [], sizes = [];
  const notify = () => document.dispatchEvent(new Event('portfolio:stack-motion'));
  const loop = gsap.to(clock, { turns: 1, duration: 36, repeat: -1, ease: 'none', paused: true, onUpdate: notify });

  function point(angle) {
    const { bounds: b } = geometry;
    const x = Math.cos(angle) * b.w * .43, y = Math.sin(angle) * b.h * .34;
    return { x: b.x + b.w / 2 + x * Math.cos(tilt) - y * Math.sin(tilt),
      y: b.y + b.h / 2 + x * Math.sin(tilt) + y * Math.cos(tilt) };
  }
  function derivative(angle) {
    const { bounds: b } = geometry;
    const x = -Math.sin(angle) * b.w * .43, y = Math.cos(angle) * b.h * .34;
    return { x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) };
  }
  function measure() {
    lastRendered = undefined;
    const b = element.getBoundingClientRect();
    geometry = { bounds: { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }, masks };
    const curves = [], step = tau / 8, handle = 4 / 3 * Math.tan(step / 4);
    for (let i = 0; i < 8; i++) {
      const a = origin + i * step, next = a + step;
      const p = point(a), q = point(next), u = derivative(a), v = derivative(next);
      curves.push([{x:p.x+u.x*handle,y:p.y+u.y*handle}, {x:q.x-v.x*handle,y:q.y-v.y*handle}, q]);
    }
    geometry.start = geometry.end = point(origin);
    geometry.tangent = derivative(origin);
    geometry.curves = curves;
    lengths = [0];
    let last = geometry.start;
    for (let i = 1; i <= 512; i++) {
      const p = point(origin + tau * i / 512);
      lengths.push(lengths.at(-1) + Math.hypot(p.x-last.x,p.y-last.y));
      last = p;
    }
    const length = lengths.at(-1);
    lengths = lengths.map(value => value / length);
    sizes = items.map(item => {
      const emblem = item.querySelector('.stack-emblem');
      return { anchor: emblem.offsetTop + emblem.offsetHeight / 2, w: item.offsetWidth,
        parts: [...item.children].map(p => ({x:p.offsetLeft, y:p.offsetTop, w:p.offsetWidth, h:p.offsetHeight})) };
    });
    sizes.forEach(({anchor, w, parts}, i) => {
      items[i].style.transformOrigin = '50% ' + anchor + 'px';
      parts.forEach((part, j) => {
        const rect = outlines[i].children[j];
        rect.setAttribute('x', part.x - w / 2 - 3);
        rect.setAttribute('y', part.y - anchor - 3);
        rect.setAttribute('width', part.w + 6);
        rect.setAttribute('height', part.h + 6);
      });
    });
    render(clock.turns);
    return geometry;
  }
  function fraction(turns) {
    const whole = Math.floor(turns), index = (turns - whole) * 512;
    const i = Math.floor(index), p = index-i;
    return whole + lengths[i] + (lengths[Math.min(512,i+1)]-lengths[i])*p;
  }
  function turnsAt(distance) {
    const whole = Math.floor(distance), part = distance-whole;
    let low = 0, high = 512;
    while (high-low>1) {
      const mid = (low+high)>>1;
      if (lengths[mid] < part) low=mid; else high=mid;
    }
    return whole + (low + (part-lengths[low]) / Math.max(.00001,lengths[high]-lengths[low])) / 512;
  }
  function render(turns) {
    if (!geometry || turns === lastRendered) return;
    lastRendered = turns;
    const b = geometry.bounds;
    items.forEach((item, i) => {
      const angle = i * tau / items.length + turns * tau;
      const p = point(angle), depth = (Math.sin(angle)+1)/2;
      const scale = .84 + depth * .16;
      const size = sizes[i];
      item.style.transform = `translate(${p.x-b.x}px,${p.y-b.y}px) translate(-50%,-${size.anchor}px) scale(${scale})`;
      item.style.opacity = .95 + depth * .05;
      const order = String(3 + Math.round(depth * 5));
      if (item.style.zIndex !== order) item.style.zIndex = order;
      // After docking, the icon artwork naturally covers the light below it.
      if (!active) outlines[i].setAttribute('transform', `translate(${p.x} ${p.y}) scale(${scale})`);
    });
    element.dataset.orbitPhase = ((turns%1+1)%1).toFixed(5);
  }
  function sync() {
    const disabled = reduced.matches || document.documentElement.dataset.scrollMotion === 'off';
    const blocked = !!document.querySelector('dialog[open]');
    const suspended = !active || !visible || disabled || blocked || document.hidden;
    const running = !suspended && !inspecting;
    if (running !== runningIntent || suspended && !loop.paused()) {
      runningIntent = running;
      ramp?.kill();
      if (suspended) loop.pause();
      else if (running) {
        loop.timeScale(0).resume();
        ramp = gsap.to(loop,{timeScale:1,duration:.65,ease:'power2.out'});
      } else ramp = gsap.to(loop,{timeScale:0,duration:.3,ease:'power2.out',onComplete:()=>loop.pause()});
    }
    element.dataset.orbitRunning = String(running);
  }
  element.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') { inspecting = true; sync(); } });
  element.addEventListener('pointerleave', () => { inspecting = element.contains(document.activeElement); sync(); });
  element.addEventListener('focusin', () => { inspecting = true; sync(); });
  element.addEventListener('focusout', event => { inspecting = element.contains(event.relatedTarget); sync(); });
  new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; sync(); }, { threshold: .12 }).observe(element);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new MutationObserver(sync).observe(document.documentElement, {attributes:true,attributeFilter:['data-scroll-motion']});
  document.querySelectorAll('dialog').forEach(dialog => new MutationObserver(sync).observe(dialog, {attributes:true,attributeFilter:['open']}));
  window.PortfolioStack = { element, section, measure, render, fraction, turnsAt,
    get phase() { return clock.turns; },
    setActive(value) { if (active === value) return; active = value; lastRendered = undefined; sync(); } };
  measure();
  sync();
})();
