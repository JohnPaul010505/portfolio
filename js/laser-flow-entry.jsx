import { createRoot } from 'react-dom/client';
import LaserFlow from '../components/LaserFlow.tsx';

const mount = document.getElementById('aboutLaserFlow');
const surface = document.getElementById('idCard');

if (mount && surface) {
  const surfaceRef = { current: surface };
  const root = createRoot(mount);
  const mobileLayout = window.matchMedia('(max-width: 767px)');

  const render = () => {
    const lightMode = document.documentElement.dataset.theme === 'light';
    root.render(
      <LaserFlow
        className="about-laser-canvas"
        surfaceRef={surfaceRef}
        beamPosition={mobileLayout.matches ? 0.9 : 0.75}
        color="#8bcfff"
        intensity={lightMode ? 0.62 : 0.84}
        beamWidth={lightMode ? 0.9 : 1.05}
        flare={lightMode ? 0.6 : 0.92}
        spread={lightMode ? 0.9 : 1.1}
        spill={lightMode ? 0.055 : 0.12}
        fog={lightMode ? 0.045 : 0.08}
        dust={lightMode ? 0.28 : 0.65}
        streaks={lightMode ? 0.4 : 0.95}
        dots={lightMode ? 0.2 : 0.45}
        pulse={lightMode ? 0.2 : 0.45}
        speed={lightMode ? 0.5 : 0.68}
        mouseInteraction={false}
        intro
        theme="dark"
      />
    );
  };

  render();
  document.addEventListener('portfolio:themechange', render);
  mobileLayout.addEventListener('change', render);
}
