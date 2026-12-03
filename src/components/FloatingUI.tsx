import React, { Suspense, lazy, useEffect } from 'react';
import { useLabStore } from '../stores/useLabStore';
import { STATIONS_META, calculateGlobalResults } from '../utils/scienceAndRubric';
import { AccessibilityPanel } from './AccessibilityPanel';
import { Scene3D } from './Scene3D';

// Lazy-loaded stations (Requirement #9: React.lazy + Suspense)
const Station00Welcome = lazy(() => import('./stations/Station00_Welcome'));
const Station01Intro = lazy(() => import('./stations/Station01_Intro'));
const Station02FDM = lazy(() => import('./stations/Station02_FDM'));
const Station03SLA = lazy(() => import('./stations/Station03_SLA'));
const Station04Compare = lazy(() => import('./stations/Station04_Compare'));
const Station05Challenge = lazy(() => import('./stations/Station05_Challenge'));
const Station06Results = lazy(() => import('./stations/Station06_Results'));
const Station07Form = lazy(() => import('./stations/Station07_Form'));
const Station08Certificate = lazy(() => import('./stations/Station08_Certificate'));

export const FloatingUI: React.FC = () => {
  const estacionActual = useLabStore((s) => s.estacionActual);
  const estacionesCompletadas = useLabStore((s) => s.estacionesCompletadas);
  const scores = useLabStore((s) => s.scores);
  const toast = useLabStore((s) => s.toast);

  const irAEstacion = useLabStore((s) => s.irAEstacion);
  const limpiarToast = useLabStore((s) => s.limpiarToast);

  const globalSummary = calculateGlobalResults(scores);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      limpiarToast();
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [toast, limpiarToast]);

  const renderActiveStation = () => {
    switch (estacionActual) {
      case 0:
        return <Station00Welcome />;
      case 1:
        return <Station01Intro />;
      case 2:
        return <Station02FDM />;
      case 3:
        return <Station03SLA />;
      case 4:
        return <Station04Compare />;
      case 5:
        return <Station05Challenge />;
      case 6:
        return <Station06Results />;
      case 7:
        return <Station07Form />;
      case 8:
        return <Station08Certificate />;
      default:
        return <Station00Welcome />;
    }
  };

  return (
    <div className="lab-layout-root">
      {/* Top 3-Zone Navigation Bar */}
      <header className="hud-topbar" aria-label="Barra principal del microlaboratorio">
        <p className="hud-brand">Lab 3D · CH4 Inclusivo</p>

        <nav className="hud-station-nav" aria-label="Estaciones del laboratorio (00 a 08)">
          {STATIONS_META.map((st) => {
            const isCurrent = estacionActual === st.id;
            const isDone = estacionesCompletadas.includes(st.id);
            const isLockedCert = (st.id === 7 || st.id === 8) && !globalSummary.passedGlobal;
            return (
              <button
                key={st.id}
                type="button"
                disabled={isLockedCert}
                title={
                  isLockedCert
                    ? 'Requiere aprobar el laboratorio (≥ 11/16 puntos y Reto ≥ 4/6)'
                    : `Ir a Estación ${st.code}: ${st.shortTitle}`
                }
                className={`station-step-btn ${isDone ? 'station-step-btn-done' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => irAEstacion(st.id, true)}
              >
                {st.code}. {st.shortTitle}
              </button>
            );
          })}
        </nav>

        <div className="hud-actions-zone">
          <span className="hud-score-readout" aria-live="polite">
            Puntos: {globalSummary.totalScore}/16
          </span>
          <AccessibilityPanel />
        </div>
      </header>

      {/* Split Workspace: Left Dedicated 3D Stage (~62%) + Right Fixed Station Panel (~38%) */}
      <div className="workspace-split">
        <div className="viewport-left-pane">
          <Scene3D />

          {toast && (
            <div role="status" aria-live="polite" className="hud-toast">
              <span>{toast.text}</span>
              <button
                type="button"
                className="btn btn-sm"
                aria-label="Cerrar aviso"
                onClick={limpiarToast}
              >
                Cerrar
              </button>
            </div>
          )}
        </div>

        <main
          id="station-panel-content"
          tabIndex={-1}
          className="station-right-panel"
          aria-label={`Panel de actividad de la Estación 0${estacionActual}`}
        >
          <Suspense
            fallback={
              <div role="status" aria-live="polite" className="station-prose">
                Cargando estación...
              </div>
            }
          >
            {renderActiveStation()}
          </Suspense>
        </main>
      </div>
    </div>
  );
};
