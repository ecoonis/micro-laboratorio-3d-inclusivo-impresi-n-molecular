import React, { useEffect, useRef, useState } from 'react';
import { useLabStore, TextScaleMode } from '../stores/useLabStore';

export const AccessibilityPanel: React.FC = () => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const highContrast = useLabStore((s) => s.highContrast);
  const textScale = useLabStore((s) => s.textScale);
  const prefersReducedMotion = useLabStore((s) => s.prefersReducedMotion);

  const setHighContrast = useLabStore((s) => s.setHighContrast);
  const setTextScale = useLabStore((s) => s.setTextScale);
  const setPrefersReducedMotion = useLabStore((s) => s.setPrefersReducedMotion);
  const reiniciarLaboratorio = useLabStore((s) => s.reiniciarLaboratorio);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (open && wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const textOptions: { value: TextScaleMode; label: string }[] = [
    { value: 'normal', label: '100%' },
    { value: 'large', label: '115%' },
    { value: 'xlarge', label: '125%' },
  ];

  return (
    <div className="a11y-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="btn btn-sm"
        aria-expanded={open}
        aria-controls="a11y-settings-popover"
        aria-label="Opciones de accesibilidad (contraste, tamaño de texto y movimiento)"
        onClick={() => setOpen((prev) => !prev)}
      >
        Accesibilidad
      </button>

      {open && (
        <div
          id="a11y-settings-popover"
          role="dialog"
          aria-label="Configuración de accesibilidad WCAG 2.1 AA"
          className="a11y-popover"
        >
          <h2>Accesibilidad Inclusiva</h2>

          <div className="a11y-row">
            <label htmlFor="toggle-high-contrast">Alto contraste (≥ 7:1)</label>
            <button
              id="toggle-high-contrast"
              type="button"
              className="option-btn"
              aria-pressed={highContrast}
              onClick={() => setHighContrast(!highContrast)}
            >
              {highContrast ? 'Activado' : 'Desactivado'}
            </button>
          </div>

          <div className="a11y-row">
            <span id="label-text-scale">Tamaño de texto</span>
            <div className="a11y-segmented" role="group" aria-labelledby="label-text-scale">
              {textOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="a11y-seg-btn"
                  aria-pressed={textScale === opt.value}
                  aria-label={`Tamaño de texto ${opt.label}`}
                  onClick={() => setTextScale(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="a11y-row">
            <label htmlFor="toggle-reduced-motion">Reducir movimiento</label>
            <button
              id="toggle-reduced-motion"
              type="button"
              className="option-btn"
              aria-pressed={prefersReducedMotion}
              onClick={() => setPrefersReducedMotion(!prefersReducedMotion)}
            >
              {prefersReducedMotion ? 'Teletransporte' : 'Suave'}
            </button>
          </div>

          <div className="a11y-row">
            <span>Sesión guardada</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                reiniciarLaboratorio();
                setOpen(false);
              }}
            >
              Reiniciar progreso
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
