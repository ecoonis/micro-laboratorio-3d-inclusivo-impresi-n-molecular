import React, { useEffect } from 'react';
import { useLabStore } from '../../stores/useLabStore';
import { calculateGlobalResults } from '../../utils/scienceAndRubric';

const Station06Results: React.FC = () => {
  const scores = useLabStore((s) => s.scores);
  const marcarCompletada = useLabStore((s) => s.marcarCompletada);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const summary = calculateGlobalResults(scores);

  useEffect(() => {
    marcarCompletada(6);
  }, [marcarCompletada]);

  return (
    <section aria-labelledby="st06-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">
            Estación 06 · Evaluación Global · Total: {summary.totalScore}/{summary.maxScore} pts
          </p>
          <h1 id="st06-heading" className="station-title">
            Resultados Acumulados del Microlaboratorio
          </h1>
        </div>
      </div>

      <div className="station-grid-2">
        <div className="station-section">
          <table className="score-table" aria-label="Desglose de puntuaciones por estación">
            <thead>
              <tr>
                <th>Módulo Evaluado</th>
                <th>Puntos</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Estación 01 · Comprensión de capas (FDM/SLA)</td>
                <td>{summary.station01} / 2</td>
              </tr>
              <tr>
                <td>Estación 02 · Microejercicio FDM (45°)</td>
                <td>{summary.station02} / 2</td>
              </tr>
              <tr>
                <td>Estación 03 · Microejercicio SLA (Soportes)</td>
                <td>{summary.station03} / 2</td>
              </tr>
              <tr>
                <td>Estación 04 · Comparativa FDM vs SLA</td>
                <td>{summary.station04} / 4</td>
              </tr>
              <tr>
                <td>Estación 05 · Reto Inclusivo Táctil (umbral ≥ 4)</td>
                <td>{summary.station05} / 6</td>
              </tr>
              <tr style={{ fontWeight: 700 }}>
                <td>Puntuación Global</td>
                <td>
                  {summary.totalScore} / {summary.maxScore}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="station-section">
          <div
            role="status"
            className={`feedback-box ${
              summary.passedGlobal ? 'feedback-success' : 'feedback-warning'
            }`}
          >
            <strong style={{ display: 'block', marginBottom: '0.25rem' }}>
              Estado Final:{' '}
              {summary.passedGlobal
                ? 'APROBADO — Apto para Certificación'
                : 'NO APROBADO AÚN — Revisa estaciones pendientes'}
            </strong>
            <span>
              Requisitos de aprobación: obtener al menos <strong>11/16 puntos totales</strong> (actual:{' '}
              {summary.totalScore}/16) y al menos <strong>4/6 puntos en el Reto</strong> (actual:{' '}
              {summary.station05}/6).
            </span>
          </div>

          {!summary.passedGlobal && (
            <div className="radio-options" aria-label="Accesos rápidos para mejorar puntuación">
              {summary.accumulated01to03 < 6 && (
                <button type="button" className="btn btn-sm" onClick={() => irAEstacion(1)}>
                  Repasar Estaciones 01–03
                </button>
              )}
              {summary.station04 < 4 && (
                <button type="button" className="btn btn-sm" onClick={() => irAEstacion(4)}>
                  Mejorar Comparativa (04)
                </button>
              )}
              {!summary.passedChallenge && (
                <button type="button" className="btn btn-sm" onClick={() => irAEstacion(5)}>
                  Mejorar Reto Inclusivo (05)
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="station-footer">
        <button type="button" className="btn btn-sm" onClick={() => irAEstacion(5)}>
          Anterior: Reto Inclusivo
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => irAEstacion(7)}
        >
          Siguiente: Estación 07 (Formulario de Certificado)
        </button>
      </div>
    </section>
  );
};

export default Station06Results;
