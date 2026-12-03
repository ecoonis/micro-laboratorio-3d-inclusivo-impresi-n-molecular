import React, { useState } from 'react';
import { useLabStore } from '../../stores/useLabStore';
import { evaluateStation02FDM } from '../../utils/scienceAndRubric';

const Station02FDM: React.FC = () => {
  const fdmLayerMm = useLabStore((s) => s.fdmLayerMm);
  const fdmOrientationDeg = useLabStore((s) => s.fdmOrientationDeg);
  const savedAnswer = useLabStore((s) => s.station02Answer);
  const score02 = useLabStore((s) => s.scores.station02);

  const setFdmLayerMm = useLabStore((s) => s.setFdmLayerMm);
  const setFdmOrientationDeg = useLabStore((s) => s.setFdmOrientationDeg);
  const guardarRespuesta02 = useLabStore((s) => s.guardarRespuesta02);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const [selectedAngle, setSelectedAngle] = useState<string>(savedAnswer);
  const evaluation = selectedAngle ? evaluateStation02FDM(selectedAngle) : null;

  const handleAnswer = (angleValue: string) => {
    setSelectedAngle(angleValue);
    setFdmOrientationDeg(Number(angleValue));
    const res = evaluateStation02FDM(angleValue);
    guardarRespuesta02(angleValue, res.points);
  };

  return (
    <section aria-labelledby="st02-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">
            Estación 02 · Modelado por Deposición Fundida · Puntuación: {score02}/2 pts
          </p>
          <h1 id="st02-heading" className="station-title">
            Parámetros FDM: Espesor de Capa y Microcanales de 0.5 mm
          </h1>
        </div>
      </div>

      <div className="station-grid-2">
        <div className="station-section">
          <p className="station-prose">
            En FDM las capas miden entre <strong>0.1 y 0.3 mm</strong> y generan{' '}
            <strong>microcanales de 0.5 mm</strong> visibles en ámbar sobre el modelo 3D. Estos
            surcos son <strong>artefactos de impresión, NO estructura molecular</strong>, pero el
            tacto humano (sensible a 1–5 µm) los percibe con nitidez.
          </p>

          <div className="control-group">
            <label className="control-label" htmlFor="fdm-layer-slider">
              <span>Espesor de capa FDM</span>
              <span className="control-value">{fdmLayerMm.toFixed(2)} mm</span>
            </label>
            <input
              id="fdm-layer-slider"
              type="range"
              min={0.1}
              max={0.3}
              step={0.05}
              value={fdmLayerMm}
              aria-label="Espesor de capa FDM en milímetros de 0.1 a 0.3"
              onChange={(e) => setFdmLayerMm(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <label className="control-label" htmlFor="fdm-orientation-slider">
              <span>Orientación de construcción en plataforma</span>
              <span className="control-value">{fdmOrientationDeg}°</span>
            </label>
            <input
              id="fdm-orientation-slider"
              type="range"
              min={0}
              max={360}
              step={5}
              value={fdmOrientationDeg}
              aria-label="Orientación del modelo FDM en grados de 0 a 360"
              onChange={(e) => setFdmOrientationDeg(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="station-section">
          <p className="control-label" id="q02-label">
            Microejercicio (2 pts): ¿Qué orientación minimiza microcanales?
          </p>
          <div className="radio-options" role="group" aria-labelledby="q02-label">
            {['0', '45', '90', '180'].map((deg) => (
              <button
                key={deg}
                type="button"
                className="option-btn"
                aria-pressed={selectedAngle === deg}
                onClick={() => handleAnswer(deg)}
              >
                {deg}°
              </button>
            ))}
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
        <button type="button" className="btn btn-sm" onClick={() => irAEstacion(1)}>
          Anterior: Intro CH4
        </button>
        <button type="button" className="btn btn-primary" onClick={() => irAEstacion(3)}>
          Siguiente: Estación 03 (SLA)
        </button>
      </div>
    </section>
  );
};

export default Station02FDM;
