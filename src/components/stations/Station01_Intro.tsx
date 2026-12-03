import React, { useState } from 'react';
import { useLabStore } from '../../stores/useLabStore';
import { evaluateStation01Quiz } from '../../utils/scienceAndRubric';

const Station01Intro: React.FC = () => {
  const introTechPreview = useLabStore((s) => s.introTechPreview);
  const introLayerProgress = useLabStore((s) => s.introLayerProgress);
  const introAnimMode = useLabStore((s) => s.introAnimMode);
  const prefersReducedMotion = useLabStore((s) => s.prefersReducedMotion);
  const savedAnswer = useLabStore((s) => s.station01Answer);
  const score01 = useLabStore((s) => s.scores.station01);

  const simularCapasTecnologia = useLabStore((s) => s.simularCapasTecnologia);
  const alternarCicloCapas = useLabStore((s) => s.alternarCicloCapas);
  const ajustarCapasManual = useLabStore((s) => s.ajustarCapasManual);
  const guardarRespuesta01 = useLabStore((s) => s.guardarRespuesta01);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const [selected, setSelected] = useState<string>(savedAnswer);
  const evaluation = selected ? evaluateStation01Quiz(selected) : null;

  const handleSelect = (optionId: string) => {
    setSelected(optionId);
    const res = evaluateStation01Quiz(optionId);
    guardarRespuesta01(optionId, res.points);
  };

  return (
    <section aria-labelledby="st01-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">
            Estación 01 · Geometría Molecular y Capas Aditivas · Puntuación: {score01}/2 pts
          </p>
          <h1 id="st01-heading" className="station-title">
            Introducción: Metano (CH4) y Construcción por Capas
          </h1>
        </div>
      </div>

      <div className="station-grid-2">
        <div className="station-section">
          <p className="station-prose">
            El metano (<strong>CH4</strong>) posee geometría tetraédrica con ángulo exacto{' '}
            <strong>H–C–H de 109.5°</strong>, carbono central gris (radio <strong>0.77 Å</strong>),
            cuatro hidrógenos blancos (<strong>0.37 Å</strong>) y enlaces C–H de{' '}
            <strong>1.09 Å</strong>. Observa en el micro-escenario 3D cómo{' '}
            <strong>FDM aplica capas fundidas</strong> (0.1–0.3 mm, color ámbar) mientras{' '}
            <strong>SLA solidifica capas de resina con luz UV</strong> (25–100 µm, brillo cian).
          </p>

          <div className="radio-options" role="group" aria-label="Simulación animada de capas 3D">
            <button
              type="button"
              className="option-btn"
              aria-pressed={introTechPreview === 'FDM' && introAnimMode !== 'cycle'}
              onClick={() => simularCapasTecnologia('FDM')}
            >
              Simular capas FDM
            </button>
            <button
              type="button"
              className="option-btn"
              aria-pressed={introTechPreview === 'SLA' && introAnimMode !== 'cycle'}
              onClick={() => simularCapasTecnologia('SLA')}
            >
              Simular capas SLA
            </button>
            {!prefersReducedMotion && (
              <button
                type="button"
                className="option-btn"
                aria-pressed={introAnimMode === 'cycle'}
                onClick={alternarCicloCapas}
              >
                {introAnimMode === 'cycle'
                  ? `Animar capas (${introTechPreview} → ${introTechPreview === 'FDM' ? 'SLA' : 'FDM'})`
                  : 'Animar capas'}
              </button>
            )}
          </div>

          <div className="control-group">
            <label className="control-label" htmlFor="slider-intro-layers">
              <span>
                Avance manual de capas ({introTechPreview === 'SLA' ? 'Curado UV #00D4FF' : 'Extrusión FDM #FF9500'})
              </span>
              <span className="control-value">{Math.round(introLayerProgress * 100)}%</span>
            </label>
            <input
              id="slider-intro-layers"
              type="range"
              min={0.05}
              max={1}
              step={0.01}
              value={introLayerProgress}
              aria-label="Control manual de avance de capas (interrumpe la animación automática)"
              onChange={(e) => ajustarCapasManual(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="station-section">
          <p className="control-label" id="q01-label">
            Verificación de comprensión (2 pts): ¿Cómo construyen el modelo FDM y SLA?
          </p>
          <div className="station-section" role="group" aria-labelledby="q01-label">
            <button
              type="button"
              className="option-btn"
              aria-pressed={selected === 'capas_uv_vs_extrusion'}
              onClick={() => handleSelect('capas_uv_vs_extrusion')}
            >
              FDM aplica capas termoplásticas y SLA solidifica capas con luz UV
            </button>
            <button
              type="button"
              className="option-btn"
              aria-pressed={selected === 'moldeo_unico'}
              onClick={() => handleSelect('moldeo_unico')}
            >
              Ambas tallan un bloque sólido sin generar capas superficiales
            </button>
          </div>

          {evaluation && (
            <div
              role="status"
              className={`feedback-box ${evaluation.correct ? 'feedback-success' : 'feedback-warning'}`}
            >
              {evaluation.feedback}
            </div>
          )}
        </div>
      </div>

      <div className="station-footer">
        <button type="button" className="btn btn-sm" onClick={() => irAEstacion(0)}>
          Anterior: Recepción
        </button>
        <button type="button" className="btn btn-primary" onClick={() => irAEstacion(2)}>
          Siguiente: Estación 02 (FDM)
        </button>
      </div>
    </section>
  );
};

export default Station01Intro;
