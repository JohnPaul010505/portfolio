import { createRoot } from 'react-dom/client';
import Lanyard from '../components/Lanyard.jsx';

const mount = document.getElementById('contactLanyard');

if (mount) {
  const root = createRoot(mount);
  const mobileLayout = window.matchMedia('(max-width: 767px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const imageCache = new Map();
  window.__contactPreloadedImages = imageCache;

  const preloadImage = url => new Promise(resolve => {
    const cached = imageCache.get(url);
    if (cached?.complete && cached.naturalWidth > 0) return resolve();
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => { imageCache.set(url, image); resolve(); };
    image.onerror = () => resolve();
    image.src = url;
  });

  let renderToken = 0;
  const render = async () => {
    const isLight = document.documentElement.dataset.theme === 'light';
    const portrait = isLight ? 'assets/contact-badge-light.jpg' : 'assets/contact-badge-dark.jpg';
    const token = ++renderToken;
    await Promise.all([preloadImage(portrait), preloadImage('assets/jph-lanyard-strap.png')]);
    if (token !== renderToken) return;
    root.render(
      <Lanyard
        className="contact-lanyard"
        frontImage={portrait}
        backImage={portrait}
        orientation="portrait"
        imageFit="cover"
        cardColor="#e8edf1"
        finish="glossy"
        cornerRadius={0.3}
        size={0.64}
        strapLength={0.48}
        strapImage="assets/jph-lanyard-strap.png"
        strapColor="#101820"
        strapWidth={0.72}
        metal="silver"
        gravity={1}
        damping={0.68}
        elasticity={0.35}
        breeze={reducedMotion.matches ? 0 : 0.08}
        interactive={!reducedMotion.matches}
        flipOnClick={false}
        intro
        pixelRatio={mobileLayout.matches ? 1.25 : 1.6}
      />
    );
  };

  render();
  document.addEventListener('portfolio:themechange', render);
  mobileLayout.addEventListener('change', render);
  reducedMotion.addEventListener('change', render);
}
