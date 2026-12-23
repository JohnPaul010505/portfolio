'use strict';

// One route and ribbon. A continuous turnaround keeps the single star in front.
(() => {
  const root = document.documentElement;
  const portrait = document.getElementById('portraitCard');
  const { gsap, MotionPathPlugin: motionPath } = window;
  if (!portrait || !gsap || !motionPath) return;
  gsap.registerPlugin(motionPath);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ns = 'http://www.w3.org/2000/svg';
  const clamp = p => Math.max(0, Math.min(1, p));
  const mix = (a, b, p) => a + (b - a) * p;
  const smooth = p => { p = clamp(p); return p * p * (3 - 2 * p); };
  const enabled = () => !reduced.matches && root.dataset.scrollMotion !== 'off';
  const clock = { scroll: 0 };
  const entrance = { blend: 0 };
  const copy = document.querySelector('.hero-copy');
  const portraitColumn = portrait.closest('.portrait-column');
  const stack = window.PortfolioStack;
  const revealRows = [...copy.children];
  const staged = new Map();
  const turn = { value: 0, target: 0, lastScroll: 0, time: 0 };
  let entrySource = null, entryStops = null, introCarry = null;
  let stations = [], rawPath, routeLength = 0, introTimeline;
  let ownsIntroTimeline = false;
  let bendLimits = [];
  let started = false, ready = false, refreshing = false, frame = 0, refreshTimer;
  let geometryKey = '', renderKey = '', entranceFinished = false;
  let lastRibbonFrame = 0, windowTop = -1;
  let routeSamples = [];
  const sampleStep = 3;
  const quality = () => window.PortfolioPerformance?.quality || 'full';
  const depthTargets = new Map();
  const movingDevices = new Map();
  const heroSpan = 360;
  // All four beats share the intro's GSAP clock. No independent reveal timers.
  const beats = innerWidth <= 700 ? [.72, 1.05, 1.35, 1.5] : [.85, 1.35, .82, 1.55];
  const entranceDuration = beats.reduce((sum, duration) => sum + duration, 0);

  function svg(tag, attributes = {}) {
    const element = document.createElementNS(ns, tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }
  const layer = document.createElement('div');
  layer.className = 'star-journey';
  layer.hidden = true;
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `<svg class="journey-canvas" focusable="false">
    <defs>
      <filter id="journey-soft-glow" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="3.4"/></filter>
      <radialGradient id="journey-star-aura">
        <stop stop-color="#d9f7ff" stop-opacity=".8"/>
        <stop offset=".15" stop-color="#74d8ff" stop-opacity=".6"/>
        <stop offset=".45" stop-color="#288ad6" stop-opacity=".2"/>
        <stop offset="1" stop-color="#74baff" stop-opacity="0"/>
      </radialGradient>
      <filter id="journey-depth-feather" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.5"/></filter>
      <filter id="journey-portrait-alpha" x="-1%" y="-1%" width="102%" height="102%" primitiveUnits="userSpaceOnUse"><feMorphology in="SourceAlpha" operator="dilate" radius="1"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter>
      <mask id="journey-portrait-depth" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style="mask-type:luminance">
        <rect class="journey-portrait-paper" fill="white"/>
        <use href="#journey-portrait-silhouette"/>
      </mask>
      <mask id="journey-depth" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style="mask-type:luminance">
        <rect class="journey-mask-paper" fill="white"/>
        <g class="journey-occluders" fill="black"/>
      </mask>
      <path id="journey-route"/>
    </defs>
    <g class="journey-world" mask="url(#journey-portrait-depth)">
      <g class="journey-intro-carry"/>
      <g class="journey-art">
        <g class="journey-back" mask="url(#journey-depth)"/>
        <g class="journey-front"/>
      </g>
      <g class="journey-star-depth"><g class="journey-star">
        <circle class="journey-star-aura" r="64" fill="url(#journey-star-aura)" opacity="0"/>
        <path d="M0-4 23-39 11-6 40 0 10 6-11 38-3 9-31 0Z"/>
      </g></g>
    </g>
    <g class="journey-tail-world"><g class="journey-tail"/></g>
  </svg>`;
  document.body.append(layer);
  // Share the intro's original materials instead of approximating its glow.
  [['introOrbit', 'journey-silver-blue'], ['introStarGlow', 'journey-star-glow']].forEach(([source, id]) => {
    const material = document.getElementById(source).cloneNode(true);
    material.id = id;
    layer.querySelector('defs').append(material);
  });
  const world = layer.querySelector('.journey-world');
  const tailWorld = layer.querySelector('.journey-tail-world');
  const star = layer.querySelector('.journey-star');
  const starDepth = layer.querySelector('.journey-star-depth');
  const starAura = layer.querySelector('.journey-star-aura');
  const starCore = star.querySelector('path');
  const starGlow = layer.querySelector('#journey-star-glow feFlood');
  const sourcePoints = [[0,-4],[23,-39],[11,-6],[40,0],[10,6],[-11,38],[-3,9],[-31,0]];
  const sharpPoints = [[-3,-5],[20,-50],[6,-6],[43,4],[5,6],[-19,47],[-7,5],[-39,-6]];
  const between = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const starEdges = [
    [sharpPoints[7], [-2,-3], [-2,-5], sharpPoints[1]],
    [sharpPoints[1], [2,-2], [4,1], sharpPoints[3]],
    [sharpPoints[3], [3,2], [-2,5], sharpPoints[5]],
    [sharpPoints[5], [-3,2], [-5,-1], sharpPoints[7]]
  ].map(([a,b,c,d]) => {
    const ab=between(a,b), bc=between(b,c), cd=between(c,d);
    const abc=between(ab,bc), bcd=between(bc,cd), center=between(abc,bcd);
    return [[a,ab,abc,center], [center,bcd,cd,d]];
  });
  const starCurves = starEdges.flatMap((edge, i) => [edge[1], starEdges[(i+1)%4][0]]);
  function starShape(polish) {
    const at = (a,b) => a.map((v,i) => mix(v,b[i],polish)).join(' ');
    return `M${at(sourcePoints[0],starCurves[0][0])}` + starCurves.map((curve,i) => {
      const a=sourcePoints[i], b=sourcePoints[(i+1)%8];
      return `C${at(a.map((v,j)=>mix(v,b[j],1/3)),curve[1])} ${at(a.map((v,j)=>mix(v,b[j],2/3)),curve[2])} ${at(b,curve[3])}`;
    }).join('') + 'Z';
  }
  let lastPolish = -1;
  const ribbonLayers = ['front', 'back', 'tail'].map(side => {
    const group = layer.querySelector(`.journey-${side}`);
    const paths = ['ribbon-halo', 'ribbon-band', 'ribbon-light', 'core', 'thread',
      'thread journey-thread-bright', 'thread journey-thread-faint',
      'thread journey-thread-outer', 'thread journey-thread-outer'].map(name => svg('path', { class: `journey-${name}` }));
    const motes = svg('g', { class: 'journey-dust' });
    group.append(...paths, motes);
    return { side, paths, motes };
  });
  // The orbit scrolls with the actual diagram, including between JS frames.
  // The viewport-sized journey is only needed during the approach.
  const orbitCanvas = svg('svg', { class: 'stack-flight', 'aria-hidden': 'true', focusable: 'false' });
  const stackRibbon = svg('g', { class: 'journey-stack-ribbon', fill: 'none', 'stroke-linecap': 'round' });
  const stackStrokes = [
    ['#38b5ff', 16, .12], ['#52baff', 8, .36], ['#a6e8ff', 3.8, .85],
    ['#f4fcff', 1.6, 1], ['#71bfff', .65, .48], ['#b9eaff', .55, .32]
  ].map(([stroke, width, opacity]) => {
    const path = svg('path', { stroke, 'stroke-width': width, opacity, pathLength: 1 });
    stackRibbon.append(path);
    return path;
  });
  const orbitStar = svg('g', { class:'stack-flight-star' });
  const aura = layer.querySelector('#journey-star-aura').cloneNode(true);
  aura.id = 'stack-flight-aura';
  orbitStar.append(svg('circle', { r: 74, fill: 'url(#stack-flight-aura)' }),
    svg('path', { d: starShape(1), fill: '#fff' }));
  orbitCanvas.append(aura, stackRibbon, orbitStar);
  orbitCanvas.style.display = 'none';
  stack?.element.prepend(orbitCanvas);
  function dockOrbit(docked, running = docked) {
    stack?.setActive(running);
    if (docked === (orbitCanvas.style.display !== 'none')) return;
    orbitCanvas.style.display = docked ? '' : 'none';
    if (docked) layer.hidden = true;
    else turn.lastNode = null;
    renderKey = '';
  }

  const dust = Array.from({ length: 18 }, (_, i) => i >= 14
    ? svg('path', { class: 'journey-sparkle', d: 'M0 -3.6 L.55 -.55 L3.6 0 L.55 .55 L0 3.6 L-.55 .55 L-3.6 0 L-.55 -.55Z' })
    : svg('circle', { r: .55 + ((i * 7) % 9) * .075 }));
  ribbonLayers[0].motes.append(...dust);
  const occluders = layer.querySelector('.journey-occluders');
  const depth = layer.querySelector('#journey-depth');
  const glow = layer.querySelector('#journey-soft-glow');
  const portraitMask = layer.querySelector('#journey-portrait-depth');
  const ribbonColor = layer.querySelector('#journey-silver-blue');
  ribbonColor.setAttribute('gradientUnits', 'userSpaceOnUse');
  const ribbonStops = ['#4ba9f1', '#a5eaff', '#93dcff', '#e8faff'];
  ribbonColor.querySelectorAll('stop').forEach((stop, i) => stop.setAttribute('stop-color', ribbonStops[i]));
  const paper = layer.querySelector('.journey-mask-paper');

  function preserveIntroArtwork() {
    const group = layer.querySelector('.journey-intro-carry');
    const definitions = svg('defs');
    const ids = ['introOrbit', 'introGlow', 'introSpark', 'introTopRibbon', 'introBottomRibbon',
      'introTraceFeather', 'introTopReveal', 'introBottomReveal'];
    // Transfer the completed strokes and their paint servers once. The
    // splash no longer needs them and the references keep their original IDs.
    ids.forEach(id => definitions.append(document.getElementById(id)));
    group.append(definitions);
    ['introTopReveal', 'introBottomReveal'].forEach(id => {
      group.append(document.querySelector(`.intro-logo > g[mask="url(#${id})"]`));
    });
    introCarry = { group, top: group.querySelector('#introTopReveal path'),
      bottom: group.querySelector('#introBottomReveal path'),
      feather: group.querySelector('#introTraceFeather feGaussianBlur') };
  }

  function paintIntroCarry(tail) {
    if (!introCarry || !entryStops) return;
    if (tail >= entryStops.origin) {
      introCarry.group.replaceChildren();
      introCarry = null;
      return;
    }
    const [a,b,c,d,e,f] = entrySource.matrix;
    const sx = innerWidth / entrySource.width, sy = innerHeight / entrySource.height;
    introCarry.group.setAttribute('transform', `matrix(${a*sx} ${b*sy} ${c*sx} ${d*sy} ${e*sx} ${f*sy})`);
    // Start pixel-identical to the source, then soften only the moving edge.
    if (quality() === 'full' && tail < 60) introCarry.feather.setAttribute('stdDeviation', mix(4, 8, smooth(tail / 60)));
    [[introCarry.bottom, 0, entryStops.bottom], [introCarry.top, entryStops.top, entryStops.origin]].forEach(([path, from, to]) => {
      const fraction = clamp((tail - from) / (to - from));
      path.style.strokeDasharray = `${1-fraction} 1`;
      path.style.strokeDashoffset = -fraction;
      path.style.opacity = fraction === 1 ? 0 : 1;
    });
  }

  function box(element) {
    const r = element.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
  }
  const xy = p => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  const local = (r, x, y) => ({ x: r.x + x * r.w, y: r.y + y * r.h });

  function portraitOutline(bounds) {
    // Use the cutout's actual alpha, including fine hair, with the same cover
    // crop as the visible portrait. The surrounding atmosphere stays open.
    const photo = document.getElementById('portraitPhoto');
    const w = portrait.clientWidth, h = portrait.clientHeight;
    const ratio = (photo.naturalWidth || 1254) / (photo.naturalHeight || 1254);
    const imageW = Math.max(w, h * ratio), imageH = imageW / ratio;
    const position = getComputedStyle(photo).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    const silhouette = svg('svg', {
      id: 'journey-portrait-silhouette',
      class: 'journey-portrait-silhouette',
      x: bounds.x + portrait.clientLeft, y: bounds.y + portrait.clientTop,
      width: w, height: h, overflow: 'hidden'
    });
    portrait.querySelectorAll('img').forEach((image, index) => {
      silhouette.append(svg('image', {
        class: `portrait-depth-image portrait-depth-${index}`,
        href: image.currentSrc || image.src,
        x: (w - imageW) * position[0], y: (h - imageH) * position[1],
        width: imageW, height: imageH, preserveAspectRatio: 'none'
      }));
    });
    return silhouette;
  }

  // Rounded, transformed device silhouettes, including laptop perspective.
  // Only the back arc is masked, so the foreground arc stays intact.
  function deviceOutline(element) {
    const bounds = box(element), w = element.offsetWidth, h = element.offsetHeight;
    const style = getComputedStyle(element);
    const matrix = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
    const [ox, oy] = style.transformOrigin.split(' ').map(parseFloat);
    const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, w / 2, h / 2);
    const project = (x, y) => {
      const point = new DOMPoint(x - ox, y - oy).matrixTransform(matrix);
      return { x: point.x / point.w + ox, y: point.y / point.w + oy };
    };
    const corners = [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => project(x, y));
    const dx = bounds.x - Math.min(...corners.map(p => p.x));
    const dy = bounds.y - Math.min(...corners.map(p => p.y));
    const points = [];
    [[w-radius, radius, -90], [w-radius, h-radius, 0], [radius, h-radius, 90], [radius, radius, 180]].forEach(([cx, cy, angle]) => {
      for (let i = 0; i <= 6; i++) {
        const a = (angle + i * 15) * Math.PI / 180;
        const p = project(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
        points.push({ x: p.x + dx, y: p.y + dy });
      }
    });
    return svg('path', { d: points.map((p, i) => `${i ? 'L' : 'M'}${xy(p)}`).join('') + 'Z' });
  }

  function pointAt(distance, angle = false) {
    const node = stations.at(-1);
    if (node?.id === 'stack' && distance > node.to) distance = node.from + (distance-node.from) % (node.to-node.from);
    if (!routeSamples.length) return motionPath.getPositionOnPath(rawPath, clamp(distance / routeLength), angle);
    const at = clamp(distance / routeLength) * (routeSamples.length - 1);
    const i = Math.min(routeSamples.length - 2, Math.floor(at)), t = at - i;
    const a = routeSamples[i], b = routeSamples[i + 1];
    const nx = mix(a.nx, b.nx, t), ny = mix(a.ny, b.ny, t);
    return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), nx, ny,
      angle: angle ? Math.atan2(-nx, ny) * 180 / Math.PI : 0 };
  }
  function samples(from, to, count) {
    return Array.from({ length: count }, (_, i) => {
      return pointAt(mix(from, to, i / (count - 1)));
    });
  }
  function cacheBendLimits() {
    // A shared, softened curvature envelope keeps offset filaments continuous
    // across Bezier joins and the front/back rendering boundary.
    const count = Math.ceil(routeLength / (quality() === 'full' ? 10 : 16)) + 1;
    const curvature = Array.from({ length: count }, (_, i) => {
      const distance = i / (count - 1) * routeLength;
      const a = pointAt(Math.max(0, distance - 12), true);
      const b = pointAt(Math.min(routeLength, distance + 12), true);
      const angle = (b.angle - a.angle) * Math.PI / 180;
      const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
      return 2 * Math.sin(turn / 2) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    });
    // Only inward offsets can fold over themselves. The outer wisps retain
    // their wider sweep instead of pinching into parallel wires at each bend.
    bendLimits = [1, -1].map(sign => {
      const side = curvature.map(k => Math.max(0, k * sign));
      const envelope = side.map((_, i) => Math.max(...side.slice(Math.max(0, i - 4), i + 5)));
      return envelope.map((_, i) => {
        let sum = 0, weight = 0;
        for (let j = -4; j <= 4; j++) {
          const w = 5 - Math.abs(j);
          sum += envelope[Math.max(0, Math.min(count - 1, i + j))] * w;
          weight += w;
        }
        return .45 / Math.max(.0001, sum / weight);
      });
    });
  }
  function bendLimit(distance, offset) {
    const node = stations.at(-1);
    if (node?.id === 'stack' && distance > node.to) distance = node.from + (distance-node.from) % (node.to-node.from);
    const limits = bendLimits[offset < 0 ? 1 : 0];
    const index = clamp(distance / routeLength) * (limits.length - 1);
    const i = Math.floor(index);
    return mix(limits[i], limits[Math.min(i + 1, limits.length - 1)], index - i);
  }
  function strip(points, width, bias = 0) {
    const halves = points.map((_, i) => width(i / (points.length - 1)));
    let path = '';
    for (let i = 0; i < points.length; i++) {
      const p = points[i], half = halves[i] * (1 + bias);
      path += `${i ? 'L' : 'M'}${(p.x + p.nx * half).toFixed(2)} ${(p.y + p.ny * half).toFixed(2)}`;
    }
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i], half = halves[i] * (-1 + bias);
      path += `L${(p.x + p.nx * half).toFixed(2)} ${(p.y + p.ny * half).toFixed(2)}`;
    }
    return path + 'Z';
  }

  function measure() {
    const targets = [portrait, ...document.querySelectorAll('.work-feed .project-card:not(.is-filtered) .project-visual'), ...(stack ? [stack.element] : [])];
    const boxes = targets.map(box);
    const nextKey = [innerWidth, innerHeight, ...targets.map(e => e.closest('article')?.id || 'hero'), ...boxes.flatMap(r => [r.x, r.y, r.w, r.h].map(n => n.toFixed(1)))].join('|');
    if (nextKey === geometryKey) return false;
    geometryKey = nextKey;
    renderKey = '';
    const route = [];
    let distance = 0;
    const add = (start, curves) => {
      const raw = [[start.x, start.y, ...curves.flatMap(c => c.flatMap(p => [p.x, p.y]))]];
      motionPath.cacheRawPathMeasurements(raw, 32);
      if (!route.length) route.push(start.x, start.y);
      route.push(...raw[0].slice(2));
      const from = distance;
      distance += raw.totalLength;
      return { from, to: distance };
    };
    const masks = [];
    depthTargets.clear();
    stations = [];
    targets.forEach((target, index) => {
      const bounds = boxes[index];
      const isStack = target === stack?.element;
      const orbital = isStack ? stack.measure() : null;
      const r = index ? { x: bounds.x + bounds.w * .07, y: bounds.y + bounds.h * .09, w: bounds.w * .86, h: bounds.h * .83 }
        : { x: bounds.x + bounds.w * .035, y: bounds.y + bounds.h * .02, w: bounds.w * .93, h: bounds.h * .86 };
      const p = (x, y) => local(r, x, y);
      const start = orbital?.start || p(-.055, .96), end = orbital?.end || p(1.035, .075);
      if (!index) {
        if (entrySource) {
          const arc = entrySource.arc.map(point => ({x:point.x*innerWidth/entrySource.width, y:point.y*innerHeight/entrySource.height}));
          const bottom = add(arc[0], [arc.slice(1,4)]);
          const connector = add(arc[3], [arc.slice(4,7)]);
          const carry = add(arc[6], [arc.slice(7,10)]);
          const from = arc.at(-1), text = box(copy), title = box(copy.querySelector('h1'));
          const left = {x:Math.max(12,text.x-18),y:title.y+title.h*1.08};
          const right = {x:Math.min(innerWidth-12,text.x+text.w+18),y:left.y};
          // Round both ends of the underline, keeping the trail clear of the letters.
          const departure = add(from, [[
            {x:from.x,y:from.y+52},
            {x:left.x,y:left.y+54}, left
          ]]);
          const midX = (left.x + right.x) / 2;
          const radius = Math.min(46, text.w * .11);
          const sweep = add(left, [
            [{x:left.x,y:left.y-16}, {x:midX-radius,y:left.y}, {x:midX,y:left.y}],
            [{x:midX+radius,y:left.y}, {x:right.x,y:left.y-16}, right]
          ]);
          const approach = Math.min(150, text.w * .25);
          if (innerWidth <= 700) {
            // The phone portrait sits below the text. Follow its outer edge
            // instead of cutting diagonally through the actions and face.
            const corner = { x: innerWidth - 14, y: r.y - 62 };
            add(right, [
              [{ x: corner.x, y: right.y + 45 }, { x: corner.x, y: corner.y - 75 }, corner],
              [{ x: corner.x, y: corner.y + 75 }, p(.24, -.09), p(-.09, .36)],
              [p(-.20, .51), p(-.24, .898), start]
            ]);
          } else {
            add(right, [[
              {x:right.x,y:right.y+approach},
              p(-.30,.8772),start
            ]]);
          }
          entryStops = {origin:carry.to,bottom:bottom.to,top:connector.to,
            left:departure.to,right:sweep.to,arrival:distance,revealX:left.x,revealWidth:right.x-left.x};
        } else {
          const lead = p(-.72, 1.27);
          add(lead, [[p(-.55, 1.18), p(-.28, .92), start]]);
          entryStops = null;
        }
        masks.push(portraitOutline(bounds));
      } else {
        const previous = stations[index - 1];
        const from = previous.end;
        const exit = Math.max(12, Math.min(previous.r.w * .24, innerWidth - 22 - from.x));
        const gap = Math.max(50, bounds.y - (previous.bounds.y + previous.bounds.h));
        const outside = { x: Math.min(innerWidth - 22, previous.bounds.x + previous.bounds.w + 30),
          y: previous.bounds.y + previous.bounds.h + Math.min(85, gap * .28) };
        const approach = isStack
          ? { x: start.x - orbital.tangent.x * .42, y: start.y - orbital.tangent.y * .42 }
          : { x: Math.max(18, start.x - Math.min(65, r.w * .13)), y: bounds.y - 28 };
        const bend = Math.max(45, Math.min(220, Math.abs(outside.x - approach.x) * .30,
          (approach.y - outside.y) * .85));
        // Leave down the outside edge, cross the gap, and approach beside the
        // next device. No diagonal bridge runs through a face or screen.
        add(from, [[
          { x: from.x + exit, y: from.y + exit * (previous.r.h * .12) / (previous.r.w * .335) },
          { x: outside.x, y: outside.y - previous.r.h * .45 }, outside
        ], [
          { x: outside.x, y: outside.y + bend }, { x: approach.x, y: approach.y - bend }, approach
        ], [
          { x: approach.x, y: approach.y + (start.y - approach.y) * .6 },
          isStack ? {x:start.x-orbital.tangent.x*.18,y:start.y-orbital.tangent.y*.18}
            : { x: approach.x, y: start.y - (start.x - approach.x) * (r.h * .12) / (r.w * .355) }, start
        ]]);
        if (isStack) masks.push(orbital.masks);
        else {
          const devices = [...target.querySelectorAll('.device-hardware')];
          const group = svg('g');
          group.append(...devices.map(deviceOutline));
          masks.push(group);
          depthTargets.set(target, { group, devices });
        }
      }
      if (isStack) {
        const orbit = add(start, orbital.curves);
        stations.push({id:'stack',target,bounds,r,start,end,from:orbit.from,to:orbit.to,backFrom:orbit.from,backTo:orbit.to});
        return;
      }
      const waist = p(index ? 1.065 : 1.015, index ? .68 : .70);
      const shoulder = p(index ? -.075 : -.015, index ? .29 : .31);
      const front = add(start, [[p(.30, 1.08), p(index ? 1.32 : 1.275, index ? .94 : .89), waist]]);
      // The portrait's middle crossing sits below the cheeks, behind the neck.
      // Project hardware retains its established S silhouette.
      const back = add(waist, [[p(index ? .855 : .755, index ? .4659 : .51), p(index ? -.24 : -.16, .55), shoulder]]);
      const crown = add(shoulder, [[p(index ? .071 : .13, index ? .06 : .07), p(.70, -.045), end]]);
      stations.push({ id: target.closest('article')?.id || 'hero', target, bounds, r, start, end,
        from: front.from, to: crown.to, backFrom: back.from, backTo: index ? back.to : crown.to });
    });
    rawPath = [route];
    motionPath.cacheRawPathMeasurements(rawPath, 32);
    routeLength = rawPath.totalLength;
    // Cache immutable route positions/normals once per layout. Scrolling only
    // interpolates these samples instead of traversing Bezier curves repeatedly.
    routeSamples = [];
    const sampleCount = Math.ceil(routeLength / sampleStep);
    for (let i = 0; i <= sampleCount; i++) {
      const p = motionPath.getPositionOnPath(rawPath, i / sampleCount, true);
      const angle = p.angle * Math.PI / 180;
      routeSamples.push({ x: p.x, y: p.y, nx: -Math.sin(angle), ny: Math.cos(angle) });
    }
    cacheBendLimits();
    const stackNode = stations.find(node => node.id === 'stack');
    if (stackNode) {
      const { x, y, w, h } = stackNode.bounds;
      orbitCanvas.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const points = samples(stackNode.from, stackNode.to, 220);
      stackStrokes.forEach((path,i) => {
        const offset = i < 4 ? 0 : i === 4 ? 7 : -9;
        const d = points.map((p,j) => `${j?'L':'M'}${xy({x:p.x-x+p.nx*offset,y:p.y-y+p.ny*offset})}`).join('')+'Z';
        path.setAttribute('d',d);
      });
    }
    layer.querySelector('#journey-route').setAttribute('d', motionPath.rawPathToString(rawPath));
    occluders.replaceChildren(...masks);
    const height = stations.at(-1).bounds.y + innerHeight;
    [depth, paper, layer.querySelector('#journey-portrait-depth'), layer.querySelector('.journey-portrait-paper')].forEach(element => {
      Object.entries({ x: -100, y: -100, width: innerWidth + 200, height: height + 200 }).forEach(([k, v]) => element.setAttribute(k, v));
    });
    windowTop = -1;
    stations[0].arrive = stations[0].settle = 0;
    stations.slice(1).forEach((node, i) => {
      const previous = stations[i];
      node.depart = previous.settle + (i ? Math.min(110, innerHeight * .12) : 0);
      node.arrive = Math.max(node.depart + 120, node.start.y - innerHeight * .84);
      node.settle = Math.max(node.arrive + 180, node.bounds.y - innerHeight * .17);
      if (node.id === 'stack') {
        // Continue immediately from the final study, giving the bridge more
        // scroll distance without speeding up the formation of the ellipse.
        node.depart = previous.settle;
        node.arrive = Math.max(node.depart + 160, node.bounds.y - innerHeight * .72);
        // Finish by the time the whole diagram is centered on a tall phone.
        const centered = (innerHeight - node.bounds.h) / 2 + 55;
        node.settle = Math.max(node.arrive + 140, node.bounds.y - Math.max(innerHeight * .32, centered));
      }
    });
    return true;
  }

  // Absolute mapping: the trailing edge advances as soon as departure begins.
  function entranceDistance(progress, hero) {
    const stops = [entryStops.origin, entryStops.left, entryStops.right, hero.from, hero.to];
    const speeds = beats.map((duration, i) => (stops[i+1] - stops[i]) / duration);
    let time = progress * entranceDuration;
    for (let i = 0; i < beats.length; i++) {
      if (time > beats[i] && i < beats.length - 1) { time -= beats[i]; continue; }
      const p = clamp(time / beats[i]), p2 = p * p, p3 = p2 * p;
      // Monotone Hermite interpolation shares a velocity at every join. Only
      // the resting logo endpoint and final portrait star ease to zero speed.
      const velocity = j => 2 * speeds[i] * speeds[j] / (speeds[i] + speeds[j]);
      const before = i ? velocity(i-1) * beats[i] : 0;
      const after = i < beats.length-1 ? velocity(i+1) * beats[i] : 0;
      return (2*p3-3*p2+1)*stops[i] + (p3-2*p2+p)*before
        + (-2*p3+3*p2)*stops[i+1] + (p3-p2)*after;
    }
    return hero.to;
  }

  function stateAt(time) {
    const hero = stations[0];
    if (time < 0) {
      const p = clamp(1 + time / heroSpan);
      if (entryStops) {
        const head = entranceDistance(p, hero);
        const approach = clamp((head - entryStops.origin) / (hero.from - entryStops.origin));
        const wrap = clamp((head - hero.from) / (hero.to - hero.from));
        const tail = head < hero.from ? Math.max(0, head - mix(entryStops.origin, 220, smooth(approach / .35)))
          : mix(Math.max(0, hero.from - 220), hero.from, smooth(wrap / .25));
        return { head, tail, station: 'hero', phase: head < entryStops.left ? 'intro-departure'
          : head < entryStops.right ? 'copy-reveal' : head < hero.from ? 'portrait-arrival' : 'entrance' };
      }
      const head = hero.to * p;
      return { head, tail: Math.max(0, head - (hero.to - hero.from)), station: 'hero', phase: 'entrance' };
    }
    let current = hero;
    for (const node of stations.slice(1)) {
      if (time <= node.depart) break;
      const travelTail = Math.min(210, (node.from - current.to) * .46);
      if (time < node.arrive) {
        const p = smooth((time - node.depart) / (node.arrive - node.depart));
        return { head: mix(current.to, node.from, p), tail: mix(current.from, node.from - travelTail, p), station: node.id, phase: 'travel', reverse: smooth(p / .28) };
      }
      // GSAP rounds object values; a subpixel residue must not prevent the
      // stack from handing off to its continuous orbital clock.
      if (time < node.settle - .01) {
        const p = smooth((time - node.arrive) / (node.settle - node.arrive));
        if (node.id === 'stack') {
          const length = node.to-node.from;
          const head = mix(node.from, node.to + stack.fraction(stack.phase)*length, p);
          const orbitTail = Math.max(node.from, head-length);
          const bridge = mix(node.from-travelTail, orbitTail, smooth(p/.38));
          return {head,tail:bridge,station:'stack',phase:'wrap'};
        }
        return { head: mix(node.from, node.to, p), tail: mix(node.from - travelTail, node.from, smooth(p / .42)), station: node.id, phase: 'wrap', reverse: 1 - smooth((p - .72) / .28) };
      }
      current = node;
    }
    if (current.id === 'stack') {
      const length = current.to-current.from;
      const head = current.to + stack.fraction(stack.phase)*length;
      return {head,tail:head-length,station:'stack',phase:'stack-orbit'};
    }
    return { head: current.to, tail: current.from, station: current.id, phase: 'hold' };
  }

  function paintRibbon(state, mobile) {
    const ranges = { front: [], back: [] };
    // The preserved source artwork owns the initial arc. The procedural ribbon
    // starts at its upper tip, so no invented connector appears over JPH.
    const visibleTail = Math.max(state.tail, entryStops?.origin || 0);
    let cursor = visibleTail;
    // Depth belongs to distances on the route, not regions of the screen.
    // A bridge can cross an old orbit's position without inheriting its mask.
    stations.forEach(node => {
      const from = Math.max(visibleTail, node.backFrom), to = Math.min(state.head, node.id === 'stack' ? Math.max(node.backTo,state.head) : node.backTo);
      if (to <= from) return;
      if (from > cursor) ranges.front.push([cursor, from]);
      ranges.back.push([from, to]);
      cursor = to;
    });
    if (cursor < state.head) ranges.front.push([cursor, state.head]);
    // Lift only the lower portrait arc; arrival bridges keep their depth mask.
    const hero = stations[0];
    ranges.tail = ranges.front.map(([from, to]) => [Math.max(from, hero.from), Math.min(to, hero.backFrom)])
      .filter(([from, to]) => to > from);
    ranges.front = ranges.front.flatMap(([from, to]) => [
      [from, Math.min(to, hero.from)], [Math.max(from, hero.backFrom), to]
    ]).filter(([from, to]) => to > from);
    const span = Math.max(.01, state.head - state.tail);
    const feather = Math.min(95, span * .3);
    let minX = Infinity, maxX = -Infinity;
    const taper = t => smooth(t / .13) * smooth((1 - t) / .12) * (.68 + .32 * Math.sin(t * Math.PI * 2 + .6) ** 2);
    const edge = t => mix(smooth(t * span / feather), smooth((1-t) * span / feather), turn.value);
    ribbonLayers.forEach(({ side, paths }) => {
      const shapes = paths.map(() => []);
      ranges[side].forEach(([from, to]) => {
        const tier = quality();
        // More samples on the tight portrait turns. Keep the lighter
        // scroll budget for long, nearly straight trips between studies.
        const budget = state.station === 'hero' ? [210, 3]
          : tier === 'full' ? [165, 6] : tier === 'low' ? [56, 11] : [90, 8];
        const points = samples(from, to, Math.max(3, Math.min(budget[0], Math.ceil((to - from) / budget[1]) + 1)));
        const progress = p => clamp((mix(from, to, p) - state.tail) / span);
        const join = p => entryStops ? smooth((mix(from, to, p) - entryStops.origin) / 50) : 1;
        points.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); });
        const width = p => taper(progress(p)) * join(p);
        shapes[0].push(strip(points, p => (mobile ? 8 : 11.5) * width(p)));
        shapes[1].push(strip(points, p => (mobile ? 3.4 : 4.8) * width(p)));
        shapes[2].push(strip(points, p => (mobile ? 1.15 : 1.65) * width(p)));
        // The bright edge and secondary filaments also taper to a hairline;
        // a full-width stroke cap must never expose the moving tail's cut.
        shapes[3].push(strip(points, p => (mobile ? .58 : .8) * edge(progress(p))));
        // Fine filaments share the same centerline. Skip the outer ones on
        // small screens where their widths would be subpixel.
        const spreads = tier === 'full' ? [-.5, .8, 1.35, 2, 2.8] : tier === 'low' ? [.8] : [-.5, .8];
        spreads.forEach((spread, index) => {
          const filament = points.map((point, i) => {
            const t = progress(i / (points.length - 1));
            const wave = .76 + .24 * Math.sin(t * Math.PI * 3 + index * 1.7);
            const outward = -Math.tanh((t - .5) * 8);
            let offset = spread * outward * Math.sin(Math.PI * t) * wave * (mobile ? 11 : 18) * join(i / (points.length - 1));
            // Compress the outer filaments gently near a narrow viewport.
            const room = Math.max(1, (offset * point.nx < 0 ? point.x - 8 : innerWidth - 8 - point.x) / Math.max(.01, Math.abs(point.nx)));
            const limit = Math.max(1, Math.min(room, bendLimit(mix(from, to, i / (points.length - 1)), offset)));
            offset = Math.sign(offset) * limit * Math.tanh(Math.abs(offset) / limit);
            return { ...point, x: point.x + point.nx * offset, y: point.y + point.ny * offset };
          });
          shapes[4 + index].push(strip(filament, p => {
            const t = progress(p), start = [.01,.04,.12,.02,.08][index], end = [.98,.94,.91,.85,.98][index];
            const weight = index === 1 ? (mobile ? .5 : .75) : (mobile ? .3 : .45);
            return weight * Math.sin(Math.PI * t) * smooth((t-start)/.09) * smooth((end-t)/.09) * join(p);
          }));
        });
      });
      paths.forEach((path, i) => {
        const d = shapes[i].join('');
        if (d || path.hasAttribute('d')) {
          if (d) path.setAttribute('d', d);
          else path.removeAttribute('d');
        }
      });
    });
    // All slices use one material in document coordinates; splitting depth
    // must never restart the gradient or create a bright seam.
    if (Number.isFinite(minX)) {
      ribbonColor.setAttribute('x1', minX);
      ribbonColor.setAttribute('x2', Math.max(minX + 1, maxX));
      ribbonColor.setAttribute('y1', 0);
      ribbonColor.setAttribute('y2', 0);
    }
  }

  function drawOrbit(node, wrapping) {
    dockOrbit(true, !wrapping);
    const length = node.to - node.from;
    const phase = wrapping ? (wrapping.head - node.from) / length : stack.fraction(stack.phase);
    const arc = wrapping ? Math.min(.94, (wrapping.head - wrapping.tail) / length) : .94;
    if (phase === turn.lastOrbit && node === turn.lastNode && arc === turn.lastArc) return;
    turn.lastOrbit = phase;
    turn.lastNode = node;
    turn.lastScroll = clock.scroll;
    stack.render(wrapping ? stack.turnsAt(phase) : stack.phase);
    const p = pointAt(node.from + phase * length);
    if (arc !== turn.lastArc) {
      stackRibbon.setAttribute('stroke-dasharray', `${arc} ${1 - arc}`);
      turn.lastArc = arc;
    }
    stackRibbon.setAttribute('stroke-dashoffset', arc - phase);
    orbitStar.setAttribute('transform', `translate(${p.x - node.bounds.x} ${p.y - node.bounds.y}) scale(${innerWidth <= 700 ? .39 : .54})`);
    const phaseName = wrapping ? 'wrap' : 'stack-orbit';
    if (layer.dataset.phase !== phaseName || layer.dataset.station !== 'stack') {
      layer.dataset.phase = phaseName;
      layer.dataset.station = 'stack';
    }
  }

  // Keep a bounded SVG in document space. Native scrolling now moves the
  // artwork and the content together, even when a frame is late.
  function positionWindow() {
    const top = Math.max(0, Math.floor(scrollY / 256) * 256 - 128);
    if (windowTop === top) return;
    windowTop = top;
    const height = innerHeight + 512;
    layer.style.top = top + 'px';
    layer.style.height = height + 'px';
    const shift = `translate(0 ${-top})`;
    world.setAttribute('transform', shift);
    tailWorld.setAttribute('transform', shift);
    for (const item of [depth, portraitMask, glow]) {
      item.setAttribute('x', '-32');
      item.setAttribute('y', top - 32);
      item.setAttribute('width', innerWidth + 64);
      item.setAttribute('height', height + 64);
    }
  }

  function render(now = performance.now()) {
    frame = 0;
    if (!ready || !started || !enabled() || document.hidden) { layer.hidden = true; return; }
    const last = stations.at(-1);
    if (!last) return;
    clock.scroll = Math.max(0, Math.min(last.settle, scrollY));
    if (entranceFinished && last.id === 'stack' && clock.scroll >= last.settle - .01) {
      drawOrbit(last);
      return;
    }
    const time = mix(-heroSpan, clock.scroll, entrance.blend);
    const state = stateAt(time);
    // Once the bridge clears the previous project, draw even a partial arc
    // in diagram coordinates, including when scrolling back up.
    if (state.station === 'stack' && state.tail >= last.from) {
      drawOrbit(last, state);
      return;
    }
    dockOrbit(false);
    positionWindow();
    if (quality() === 'low' && entranceFinished && now - lastRibbonFrame < 30) { queue(); return; }
    lastRibbonFrame = now;
    if (state.station === 'hero') {
      if (!world.hasAttribute('mask')) world.setAttribute('mask','url(#journey-portrait-depth)');
    } else world.removeAttribute('mask');
    if (stack) {
      const node = stations.at(-1);
      const atStack = state.station === 'stack' && state.head >= node.from;
      stack.render(atStack ? stack.turnsAt((state.head-node.from)/(node.to-node.from)) : 0);
    }
    // Hovering hardware only needs a fresh silhouette while the ribbon passes
    // behind that hardware. Keep hidden masks dirty for their next appearance.
    stations.forEach(node => {
      const entry = depthTargets.get(node.target);
      if (!entry) return;
      const until = movingDevices.get(node.target) || 0;
      if (until) entry.dirty = true;
      const visible = state.head > node.backFrom && state.tail < node.backTo;
      if (entry.dirty && visible) {
        entry.devices.forEach((device, i) => {
          const d = deviceOutline(device).getAttribute('d');
          const outline = entry.group.children[i];
          if (outline.getAttribute('d') !== d) outline.setAttribute('d', d);
        });
        entry.dirty = until > now;
        if (entry.dirty) queue();
      }
      if (until && now >= until) movingDevices.delete(node.target);
    });
    paintIntroCarry(state.tail);
    const delta = clock.scroll-turn.lastScroll;
    if (entranceFinished && Math.abs(delta)>.02) turn.target = delta<0 ? 1 : 0;
    turn.lastScroll = clock.scroll;
    const dt = Math.min(50,Math.max(0,now-(turn.time || now)));
    turn.time = now;
    // A returning star leads the moving ribbon, then follows its S to the crown.
    // At rest both directions have the same upper-right endpoint.
    const destination = turn.target * (state.reverse || 0);
    const change = (destination-turn.value)*(1-Math.exp(-dt/110));
    const step = dt * 1.4 / Math.max(1, state.head - state.tail);
    turn.value += Math.max(-step, Math.min(step, change));
    if (Math.abs(destination-turn.value)<.0001) turn.value=destination;
    else queue();
    layer.hidden = state.head < .05;
    if (layer.hidden) return;
    layer.dataset.scroll = clock.scroll.toFixed(3);
    const nextRenderKey = `${state.head}:${state.tail}:${turn.value}`;
    if (nextRenderKey === renderKey) return;
    renderKey = nextRenderKey;
    const starDistance = mix(state.head,state.tail,turn.value);
    const point = pointAt(starDistance, true);
    if (entryStops && !entranceFinished) {
      const wipe = state.head <= entryStops.left ? 0 : state.head >= entryStops.right ? 1
        : clamp((point.x-entryStops.revealX)/entryStops.revealWidth);
      copy.style.setProperty('--journey-wipe', wipe);
    }
    const mobile = innerWidth <= 700;
    const polish = entrySource && !entranceFinished ? smooth(entrance.blend / .3) : 1;
    const starScale = entrySource && !entranceFinished ? mix(entrySource.scale,mobile?.39:.54,polish) : mobile?.39:.54;
    star.setAttribute('transform', `translate(${xy(point)}) scale(${starScale})`);
    const starBehind = stations.some(node => starDistance > node.backFrom && (node.id === 'stack' || starDistance < node.backTo - 1));
    if (starBehind) starDepth.setAttribute('mask', 'url(#journey-depth)');
    else starDepth.removeAttribute('mask');
    if (polish !== lastPolish) {
      starAura.setAttribute('opacity', polish * .78);
      starGlow.setAttribute('flood-color', `rgb(${mix(98,62,polish)},${mix(141,192,polish)},${mix(185,255,polish)})`);
      starCore.setAttribute('d', starShape(polish));
      lastPolish = polish;
    }
    paintRibbon(state, mobile);
    // A fixed, sparse constellation follows the entire curve, with a few motes
    // close to the leading star. Depth and density follow the visible ribbon.
    dust.forEach((mote, i) => {
      const direction = 1-2*turn.value;
      const span = state.head - state.tail;
      const distance = i < 6 ? Math.max(state.tail,Math.min(state.head,starDistance-direction*(28+i*32)))
        : mix(state.tail, state.head, i >= 14 ? [.07,.12,.42,.78][i-14] : .04 + ((i * .618034) % .92));
      const p = pointAt(distance, true);
      const back = stations.some(node => distance >= node.backFrom && (node.id === 'stack' || distance <= node.backTo));
      const parent = ribbonLayers[back ? 1 : 0].motes;
      if (mote.parentNode !== parent) parent.append(mote);
      const offset = (i % 2 ? -1 : 1) * (mobile ? .65 : 1) * (8 + (i * 7) % 19), a = p.angle * Math.PI / 180;
      const x = p.x - Math.sin(a) * offset, y = p.y + Math.cos(a) * offset;
      if (i >= 14) mote.setAttribute('transform', `translate(${x} ${y}) scale(${mobile ? .6 : .8})`);
      else { mote.setAttribute('cx', x); mote.setAttribute('cy', y); }
      const fade = smooth((distance-state.tail)/45) * smooth((state.head-distance)/25);
      const density = smooth((span - i * 22) / 220);
      mote.setAttribute('opacity', !entryStops || state.tail >= entryStops.origin
        ? (i >= 14 ? .8 : .32 + ((i * 3) % 7) * .055) * (i < 6 ? Math.abs(direction) : 1) * fade * density : 0);
    });
    Object.assign(layer.dataset, { phase: state.phase, station: state.station, head: state.head.toFixed(3), tail: state.tail.toFixed(3), starDistance:starDistance.toFixed(3), direction:turn.target?'up':'down', turn:turn.value.toFixed(5), x: point.x.toFixed(3), y: point.y.toFixed(3), scroll: clock.scroll.toFixed(3) });
  }
  function queue() { if (!frame && !document.hidden) frame = requestAnimationFrame(render); }

  function rebuild() {
    if (refreshing || !started) return;
    if (!enabled()) { stack?.measure(); return; }
    refreshing = true;
    measure();
    ready = true;
    refreshing = false;
    queue();
  }
  function refresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(rebuild, 100);
  }
  function clearReveal() {
    copy.style.removeProperty('--journey-wipe');
    root.classList.remove('journey-revealing');
    portraitColumn.style.removeProperty('--journey-portrait');
    layer.querySelector('.journey-portrait-silhouette')?.style.removeProperty('--journey-portrait');
    staged.forEach((inert, element) => {
      element.inert = inert;
      element.style.removeProperty('--journey-reveal');
      element.style.removeProperty('--journey-portrait');
    });
    staged.clear();
  }
  function finishEntrance() {
    entranceFinished = true;
    introTimeline = null;
    introCarry?.group.replaceChildren();
    introCarry = null;
    clearReveal();
    queue();
  }
  function start(source, timeline, position = 0) {
    if (started && !source) return;
    if (source && started) {
      // A replay starts with the same route, even after scrolling or filtering.
      geometryKey = '';
      entranceFinished = false;
      entrance.blend = 0;
      turn.value = turn.target = turn.lastScroll = 0;
      dockOrbit(false);
    }
    started = true;
    if (!enabled()) { entrance.blend = 1; entranceFinished = true; return; }
    entrySource = source?.arc ? source : null;
    if (entrySource && scrollY <= 40) {
      preserveIntroArtwork();
      root.classList.add('journey-revealing');
      layer.classList.add('is-intro-handoff');
      [...revealRows, portraitColumn].forEach(element => {
        staged.set(element, element.inert);
        element.inert = true;
      });
    }
    root.dataset.starJourney = 'on';
    rebuild();
    if (scrollY > 40) {
      entrance.blend = 1;
      entranceFinished = true;
      queue();
      return;
    }
    // The original star is replaced in the same paint, at its exact endpoint.
    // Append to the logo's timeline, then hand over to scroll only after settling.
    cancelAnimationFrame(frame);
    render();
    if (!entrySource) {
      entrance.blend = 1;
      finishEntrance();
      return;
    }
    ownsIntroTimeline = !timeline;
    introTimeline = timeline || gsap.timeline();
    introTimeline.addLabel('hero:left', position + beats[0]);
    introTimeline.addLabel('hero:arrival', position + beats[0] + beats[1]);
    introTimeline.addLabel('hero:orbit', position + beats[0] + beats[1] + beats[2]);
    introTimeline.to(entrance, { blend: 1, duration: entranceDuration,
      ease: 'none', onUpdate: queue, onComplete: finishEntrance }, position);
    const offsets = [0, .09, .23, .36, .51];
    revealRows.forEach((row, i) => {
      row.style.setProperty('--journey-reveal', 0);
      introTimeline.to(row, { '--journey-reveal': 1, duration: .84,
        ease: 'power3.out', onComplete: () => {
          if (staged.has(row)) row.inert = staged.get(row);
        } }, position + beats[0] + offsets[i]);
    });
    const portraitLayers = [portraitColumn, layer.querySelector('.journey-portrait-silhouette')];
    portraitLayers.forEach(element => element.style.setProperty('--journey-portrait', 0));
    introTimeline.to(portraitLayers, { '--journey-portrait': 1, duration: 1.5, ease: 'power2.inOut',
      onComplete: () => {
        if (staged.has(portraitColumn)) portraitColumn.inert = staged.get(portraitColumn);
      } }, position + beats[0] + beats[1] + .18);
  }
  function skipEntrance() {
    if (ownsIntroTimeline) introTimeline?.kill();
    entrance.blend = 1;
    started = true;
    finishEntrance();
    layer.classList.remove('is-intro-handoff');
    if (enabled()) {
      root.dataset.starJourney = 'on';
      rebuild();
    }
  }
  function preferenceChanged() {
    if (!enabled()) {
      dockOrbit(false);
      introTimeline?.kill(); introTimeline = null;
      entrance.blend = 1; entranceFinished = true;
      introCarry?.group.replaceChildren();
      introCarry = null;
      clearReveal();
      layer.classList.remove('is-intro-handoff');
      layer.hidden = true;
      delete root.dataset.starJourney;
    } else if (started) {
      root.dataset.starJourney = 'on';
      rebuild();
    }
  }

  window.PortfolioJourney = { start, skipEntrance };
  document.addEventListener('portfolio:intro-finished', () => {
    layer.classList.remove('is-intro-handoff');
    start();
  });
  if (!root.classList.contains('intro-active')) start();
  window.addEventListener('scroll', () => {
    if (introTimeline && !root.classList.contains('intro-active') && scrollY > 5) { introTimeline.kill(); skipEntrance(); }
    queue();
  }, { passive: true });
  window.addEventListener('resize', refresh, { passive: true });
  window.addEventListener('pageshow', refresh);
  document.fonts?.ready.then(refresh);
  document.addEventListener('portfolio:filterchange', refresh);
  document.addEventListener('portfolio:stack-motion', queue);
  reduced.addEventListener('change', preferenceChanged);
  new MutationObserver(preferenceChanged).observe(root, { attributes: true, attributeFilter: ['data-scroll-motion'] });
  const resizeObserver = new ResizeObserver(refresh);
  if (stack) new ResizeObserver(rebuild).observe(stack.element);
  [document.querySelector('main'), portrait, ...document.querySelectorAll('.work-feed .project-visual')].forEach(element => element && resizeObserver.observe(element));
  document.querySelector('.work-feed')?.addEventListener('transitionend', event => {
    if (event.propertyName === 'transform' && event.target.matches('.project-card')) refresh();
  });
  ['pointerover', 'pointerout'].forEach(type => document.querySelector('.work-feed')?.addEventListener(type, event => {
    const target = event.target.closest('.project-open')?.querySelector('.project-visual');
    if (!target || target.closest('.project-open').contains(event.relatedTarget)) return;
    movingDevices.set(target, performance.now() + 750);
    queue();
  }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; if (ownsIntroTimeline) introTimeline?.pause(); }
    else { if (ownsIntroTimeline) introTimeline?.resume(); queue(); }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && introTimeline) {
      // The shared intro handler also releases its splash and focus lock.
      introTimeline.kill();
      skipEntrance();
    }
    if (event.key === 'Tab' && staged.size) clearReveal();
  });
})();
