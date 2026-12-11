import { createRoot } from 'react-dom/client';
import CrystalizedBall from '../components/CrystalizedBall.tsx';

const mount = document.getElementById('stackCrystal');
if (mount) {
  const root = createRoot(mount);
  const render = () => {
    const light = document.documentElement.dataset.theme === 'light';
    const paused = document.documentElement.dataset.scrollMotion === 'off';
    root.render(
      <CrystalizedBall
        preset={light ? 'solar' : 'frost'}
        color={light ? '#ffc034' : '#8bcfff'}
        theme="dark"
        size={0.78}
        speed={0.58}
        particleCount={7200}
        fill={0.68}
        crackle={0.3}
        glow={0.82}
        sparks={0.3}
        interactive
        hoverStrength={0}
        intro
        paused={paused}
        className="stack-crystal-canvas"
      />
    );
  };

  render();
  document.addEventListener('portfolio:themechange', render);
  new MutationObserver(render).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-scroll-motion']
  });
}
