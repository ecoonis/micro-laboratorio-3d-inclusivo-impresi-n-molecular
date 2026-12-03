import React, { useEffect } from 'react';
import { useLabStore } from './stores/useLabStore';
import { FloatingUI } from './components/FloatingUI';

export default function App(): React.JSX.Element {
  const highContrast = useLabStore((s) => s.highContrast);
  const textScale = useLabStore((s) => s.textScale);
  const prefersReducedMotion = useLabStore((s) => s.prefersReducedMotion);
  const estacionActual = useLabStore((s) => s.estacionActual);
  const vistaModo = useLabStore((s) => s.vistaModo);

  useEffect(() => {
    const rootEl = document.documentElement;
    rootEl.setAttribute('data-high-contrast', String(highContrast));
    rootEl.setAttribute('data-text-scale', textScale);
    rootEl.setAttribute('data-reduced-motion', String(prefersReducedMotion));
    document.body.setAttribute('data-station', `0${estacionActual}`);
    document.body.setAttribute('data-view-mode', vistaModo);
  }, [highContrast, textScale, prefersReducedMotion, estacionActual, vistaModo]);

  const handleSkipToStation = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.requestAnimationFrame(() => {
      const panel = document.getElementById('station-panel-content');
      panel?.focus();
    });
  };

  return (
    <div className="app-shell">
      <a
        href="#station-panel-content"
        className="skip-link"
        onClick={handleSkipToStation}
      >
        Saltar navegación 3D e ir al panel derecho de la estación activa
      </a>

      <FloatingUI />
    </div>
  );
}
