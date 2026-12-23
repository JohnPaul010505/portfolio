'use strict';

window.PortfolioDevices = class {
  constructor(stage, center, image, select) {
    Object.assign(this, { stage, center, image });
    this.dialog = stage.closest('dialog');
    this.animations = [];
    this.temporary = [];
    this.revealTimer = 0;
    this.neighbors = [-1, 1].map(slot => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'carousel-device gallery-neighbor';
      button.innerHTML = '<img alt="" draggable="false">';
      button.addEventListener('click', () => select(Number(button.dataset.index), slot));
      stage.append(button);
      return { button, slot };
    });
    center.classList.add('device-hardware', 'carousel-device');
    const display = document.createElement('span');
    display.className = 'device-display';
    image.before(display);
    display.append(image);
    this.display = display;
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.stop());
  }
  motion() {
    return !matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.scrollMotion !== 'off';
  }
  stop() {
    this.sequence = (this.sequence || 0) + 1;
    window.clearTimeout(this.revealTimer);
    this.revealTimer = 0;
    this.animations.forEach(animation => animation.cancel());
    this.animations = [];
    this.temporary.forEach(node => node.remove());
    this.temporary = [];
    this.neighbors.forEach(({ button, slot }) => {
      button.style.opacity = button.hidden ? '' : String(this.pose(slot).opacity);
      button.style.visibility = '';
    });
    this.dialog.classList.remove('is-device-opening', 'is-device-content-pending', 'is-device-content-revealing');
    this.setContentStaged(false);
    this.dialog.removeAttribute('aria-busy');
  }
  setContentStaged(staged) {
    const content = this.dialog.querySelector('.dialog-content');
    const platforms = this.dialog.querySelector('.gallery-platforms');
    const copy = this.dialog.querySelector('.dialog-copy');
    const eyebrow = this.dialog.querySelector('.dialog-top .eyebrow');
    content.inert = staged;
    platforms.inert = staged;
    if (staged) {
      copy.setAttribute('aria-hidden', 'true');
      eyebrow.setAttribute('aria-hidden', 'true');
    } else {
      copy.removeAttribute('aria-hidden');
      eyebrow.removeAttribute('aria-hidden');
    }
  }
  pose(slot) {
    const phone = this.stage.dataset.device === 'phone';
    const step = phone ? this.center.offsetWidth * 1.04 : this.stage.clientWidth * .405;
    return {
      transform: `translate(-50%,-50%) translateX(${slot * step}px) scale(${slot === 0 ? 1 : phone ? .76 : .88}) rotateY(${slot === 0 ? 0 : -Math.sign(slot) * 10}deg)`,
      opacity: slot === 0 ? 1 : .76
    };
  }
  render(slides, index, kind, direction = 0) {
    const previous = this.lastSrc;
    const changing = previous && this.stage.dataset.device !== kind;
    // Read the selected preview before assigning its next screenshot.
    const incoming = this.neighbors.find(({ button }) => !button.hidden && Number(button.dataset.index) === index);
    const origin = incoming?.button.querySelector('img').getBoundingClientRect();
    this.stop();
    const departing = changing && this.motion() ? this.center.cloneNode(true) : null;
    if (departing) {
      departing.removeAttribute('id');
      departing.removeAttribute('aria-label');
      departing.setAttribute('aria-hidden', 'true');
      departing.tabIndex = -1;
      departing.classList.add('platform-departing');
      departing.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      departing.querySelector('.enlarge-label')?.remove();
      departing.querySelector('img').src = previous;
      const position = getComputedStyle(this.center);
      Object.assign(departing.style, { left: position.left, top: position.top, width: `${this.center.offsetWidth}px`, height: `${this.center.offsetHeight}px` });
    }
    this.stage.dataset.device = kind;
    this.center.classList.toggle('device-phone', kind === 'phone');
    this.center.classList.toggle('device-laptop', kind === 'laptop');
    Object.assign(this.center.style, this.pose(0), { zIndex: 5 });
    const used = new Set([index]);
    [...this.neighbors].sort((a, b) => Math.abs(a.slot) - Math.abs(b.slot)).forEach(({ button, slot }) => {
      const next = (index + slot + slides.length) % slides.length;
      button.hidden = used.has(next);
      if (button.hidden) return;
      used.add(next);
      button.dataset.index = next;
      button.setAttribute('aria-label', `Show screen ${next + 1}: ${slides[next][1]}`);
      const img = button.querySelector('img');
      img.src = slides[next][0];
      img.onerror = () => { button.hidden = true; };
      const target = this.pose(slot);
      Object.assign(button.style, target, { zIndex: 3 - Math.abs(slot) });
      if (direction && !changing && this.motion()) this.animations.push(button.animate([
        { opacity: 0 },
        { opacity: 0, offset: slot === -Math.sign(direction) ? .7 : .18 },
        { opacity: target.opacity }
      ], {
        duration: 850, easing: 'cubic-bezier(.22,.65,.28,1)'
      }));
    });
    if (direction && previous && !changing && this.motion()) this.slideScreen(previous, origin, direction);
    if (departing) {
      this.stage.append(departing);
      this.temporary.push(departing);
      const timing = { duration: 800, easing: 'ease-in-out' };
      const fade = departing.animate([{ opacity: 1 }, { opacity: 0 }], timing);
      fade.onfinish = () => departing.remove();
      this.animations.push(fade, this.center.animate([{ opacity: 0 }, { opacity: 1 }], timing));
      this.neighbors.filter(({ button }) => !button.hidden).forEach(({ button, slot }) => {
        this.animations.push(button.animate([{ opacity: 0 }, { opacity: this.pose(slot).opacity }], timing));
      });
    }
    this.lastSrc = slides[index][0];
  }
  slideScreen(previous, origin, direction) {
    const target = this.image.getBoundingClientRect();
    const stage = this.stage.getBoundingClientRect();
    const nextNeighbor = this.neighbors.find(({ slot, button }) => slot === -Math.sign(direction) && !button.hidden);
    const destination = nextNeighbor?.button.querySelector('img').getBoundingClientRect();
    const fallback = sign => ({ left: target.left + sign * target.width, top: target.top, width: target.width * .76, height: target.height * .76 });
    const transform = rect => `translate(${rect.left-target.left}px,${rect.top-target.top}px) scale(${rect.width/target.width},${rect.height/target.height})`;
    const timing = { duration: 850, easing: 'cubic-bezier(.22,.65,.28,1)' };
    const sequence = this.sequence;
    const transfer = (src, name, frames) => {
      const flying = this.image.cloneNode();
      flying.removeAttribute('id');
      flying.alt = '';
      flying.src = src;
      flying.className = 'screen-transfer';
      flying.dataset.transfer = name;
      flying.setAttribute('aria-hidden', 'true');
      Object.assign(flying.style, {
        left: `${target.left-stage.left}px`, top: `${target.top-stage.top}px`,
        width: `${target.width}px`, height: `${target.height}px`,
        transformOrigin: '0 0', borderRadius: getComputedStyle(this.display).borderRadius,
        zIndex: name === 'incoming' ? 9 : 8
      });
      this.stage.append(flying);
      this.temporary.push(flying);
      const animation = flying.animate(frames, timing);
      animation.onfinish = () => {
        if (sequence !== this.sequence) return;
        flying.remove();
        this.temporary = this.temporary.filter(node => node !== flying);
        this.animations = this.animations.filter(item => item !== animation);
      };
      this.animations.push(animation);
    };
    transfer(previous, 'outgoing', [
      { transform: 'none', opacity: 1 },
      { transform: transform(destination || fallback(-Math.sign(direction))), opacity: .76, offset: .85 },
      { transform: transform(destination || fallback(-Math.sign(direction))), opacity: 0 }
    ]);
    transfer(this.image.src, 'incoming', [
      { transform: transform(origin?.width ? origin : fallback(Math.sign(direction))), opacity: .76 },
      { transform: 'none', opacity: 1, offset: .85 },
      { transform: 'none', opacity: 0 }
    ]);
    this.animations.push(this.image.animate([
      { opacity: 0 }, { opacity: 0, offset: .76 }, { opacity: 1 }
    ], timing));
  }
  openFrom() {
    if (!this.motion()) return;
    const copy = this.dialog.querySelector('.dialog-copy');
    const ease = 'cubic-bezier(.2,.72,.22,1)';
    this.animations.push(
      this.stage.animate([
        { opacity: .2, translate: '0 20px' },
        { opacity: 1, translate: '0 0' }
      ], { duration: 560, easing: ease }),
      copy.animate([
        { opacity: 0, translate: '0 16px' },
        { opacity: 1, translate: '0 0' }
      ], { delay: 90, duration: 510, easing: ease, fill: 'backwards' })
    );
  }
};
