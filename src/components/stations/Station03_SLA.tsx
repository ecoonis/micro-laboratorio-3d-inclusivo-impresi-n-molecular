import React, { useState } from 'react';
import { useLabStore } from '../../stores/useLabStore';
import { SlaOrientation, evaluateStation03SLA } from '../../utils/scienceAndRubric';

const Station03SLA: React.FC = () => {
  const slaLayerUm = useLabStore((s) => s.slaLayerUm);
  const slaOrientation = useLabStore((s) => s.slaOrientation);
  const savedAnswer = useLabStore((s) => s.station03Answer);
  const score03 = useLabStore((s) => s.scores.station03);

  const setSlaLayerUm = useLabStore((s) => s.setSlaLayerUm);
  const setSlaOrientation = useLabStore((s) => s.setSlaOrientation);
  const guardarRespuesta03 = useLabStore((s) => s.guardarRespuesta03);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const [selectedOri, setSelectedOri] = useState<SlaOrientation | ''>(savedAnswer);
  const evaluation = selectedOri ? evaluateStation03SLA(selectedOri) : null;

  const orientationChoices: { value: SlaOrientation; label: string }[] = [
    { value: 'vertical', label: 'Vertical' },
    { value: '45', label: '45°' },
    { value: 'horizontal', label: 'Horizontal' },
  ];

  const handleAnswer = (ori: SlaOrientation) => {
    setSelectedOri(ori);
    setSlaOrientation(ori);
    const res = evaluateStation03SLA(ori);
    guardarRespuesta03(ori, res.points);
  };

  return (
    <section aria-labelledby="st03-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">
            Estación 03 · Estereolitografía UV (SLA) · Puntuación: {score03}/2 pts
          </p>
          <h1 id="st03-heading" className="station-title">
            Capas Micrométricas (25–100 µm), Soportes y Efecto Escalera
          </h1>
        </div>
      </div>

      <div className="station-grid-2">
        <div className="station-section">
          <p className="station-prose">
            SLA solidifica resina líquida en capas de <strong>25 a 100 µm</strong>. Aunque logra
            superficies mucho más suaves que FDM, presenta <strong>efecto escalera</strong> en
            planos horizontales y necesita <strong>estructuras de soporte</strong> cuyas puntas
            dejan marcas perceptibles para el tacto humano (1–5 µm) si no se pulen.
          </p>

          <div className="control-group">
            <label className="control-label" htmlFor="sla-layer-slider">
              <span>Espesor de capa SLA</span>
              <span className="control-value">{slaLayerUm} µm</span>
            </label>
            <input
              id="sla-layer-slider"
              type="range"
              min={25}
              max={100}
              step={5}
              value={slaLayerUm}
              aria-label="Espesor de capa SLA en micrómetros de 25 a 100"
              onChange={(e) => setSlaLayerUm(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <span className="control-label" id="sla-ori-preview-label">
              Orientación en tina de resina (observa soportes en el modelo 3D)
            </span>
            <div className="radio-options" role="group" aria-labelledby="sla-ori-preview-label">
              {orientationChoices.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="option-btn"
                  aria-pressed={slaOrientation === opt.value}
                  onClick={() => setSlaOrientation(opt.value)}
                >
                  Vista {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="station-section">
          <p className="control-label" id="q03-label">
            Microejercicio (2 pts): ¿Qué orientación requiere más soportes?
          </p>
          <div className="radio-options" role="group" aria-labelledby="q03-label">
            {orientationChoices.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="option-btn"
                aria-pressed={selectedOri === opt.value}
                onClick={() => handleAnswer(opt.value)}
              >
                {opt.label}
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
        <button type="button" className="btn btn-sm" onClick={() => irAEstacion(2)}>
          Anterior: FDM
        </button>
        <button type="button" className="btn btn-primary" onClick={() => irAEstacion(4)}>
          Siguiente: Estación 04 (Comparativa)
        </button>
      </div>
    </section>
  );
};

export default Station03SLA;
