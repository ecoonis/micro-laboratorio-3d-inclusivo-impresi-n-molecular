import React, { useState } from 'react';
import { useLabStore } from '../../stores/useLabStore';
import {
  COMPARE_ITEMS,
  CompareCategory,
  evaluateStation04Compare,
} from '../../utils/scienceAndRubric';

const Station04Compare: React.FC = () => {
  const station04Answers = useLabStore((s) => s.station04Answers);
  const score04 = useLabStore((s) => s.scores.station04);

  const asignarComparativa04 = useLabStore((s) => s.asignarComparativa04);
  const guardarPuntuacion04 = useLabStore((s) => s.guardarPuntuacion04);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [verified, setVerified] = useState<boolean>(score04 > 0);

  const evaluation = evaluateStation04Compare(station04Answers);
  const allAssigned = COMPARE_ITEMS.every((item) => Boolean(station04Answers[item.id]));

  const handleAssign = (itemId: string, cat: CompareCategory) => {
    asignarComparativa04(itemId, cat);
    setVerified(false);
  };

  const handleVerify = () => {
    const res = evaluateStation04Compare(station04Answers);
    guardarPuntuacion04(res.points);
    setVerified(true);
  };

  return (
    <section aria-labelledby="st04-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">
            Estación 04 · Comparativa Lado a Lado · Puntuación: {score04}/4 pts
          </p>
          <h1 id="st04-heading" className="station-title">
            Clasificación Técnica: FDM frente a SLA
          </h1>
        </div>
      </div>

      <p className="station-prose" style={{ marginBottom: '0.75rem' }}>
        En la cámara central 3D tienes ambos modelos de metano lado a lado. Arrastra cada enunciado
        hacia la bandeja correspondiente o utiliza los botones accesibles <strong>FDM</strong> /{' '}
        <strong>SLA</strong> para clasificar las 4 características (1 punto cada una).
      </p>

      <div className="compare-columns">
        {/* Accessible button & draggable list */}
        <div className="station-section">
          {COMPARE_ITEMS.map((item) => {
            const currentVal = station04Answers[item.id];
            const isCorrect = evaluation.itemResults[item.id];
            return (
              <div
                key={item.id}
                className="compare-item-row"
                draggable
                onDragStart={() => setDraggedItemId(item.id)}
                onDragEnd={() => setDraggedItemId(null)}
              >
                <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{item.statement}</span>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div className="radio-options" role="group" aria-label={`Clasificar: ${item.statement}`}>
                    <button
                      type="button"
                      className="option-btn btn-sm"
                      aria-pressed={currentVal === 'FDM'}
                      onClick={() => handleAssign(item.id, 'FDM')}
                    >
                      Asignar a FDM
                    </button>
                    <button
                      type="button"
                      className="option-btn btn-sm"
                      aria-pressed={currentVal === 'SLA'}
                      onClick={() => handleAssign(item.id, 'SLA')}
                    >
                      Asignar a SLA
                    </button>
                  </div>

                  {verified && (
                    <span
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: isCorrect ? 'var(--status-success)' : 'var(--status-error)',
                      }}
                    >
                      {isCorrect ? '✓ Correcto (+1 pt)' : `✕ Corresponde a ${item.correctTech}`}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Visual Drag-and-Drop Buckets + Summary */}
        <div className="station-section">
          <div className="compare-dropzones">
            {(['FDM', 'SLA'] as CompareCategory[]).map((bucket) => {
              const bucketItems = COMPARE_ITEMS.filter(
                (i) => station04Answers[i.id] === bucket
              );
              return (
                <div
                  key={bucket}
                  className="dropzone-box"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedItemId) {
                      handleAssign(draggedItemId, bucket);
                      setDraggedItemId(null);
                    }
                  }}
                  aria-label={`Zona de depósito para ${bucket}`}
                >
                  <strong style={{ display: 'block', marginBottom: '0.35rem' }}>
                    Bandeja {bucket} ({bucketItems.length})
                  </strong>
                  {bucketItems.length === 0 ? (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Suelta aquí o usa los botones &quot;Asignar a {bucket}&quot;.
                    </span>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.78rem' }}>
                      {bucketItems.map((bi) => (
                        <li key={bi.id}>{bi.statement.slice(0, 48)}...</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={!allAssigned}
            onClick={handleVerify}
          >
            Verificar clasificación (4 pts)
          </button>

          {verified && (
            <div
              role="status"
              className={`feedback-box ${
                evaluation.points === 4 ? 'feedback-success' : 'feedback-warning'
              }`}
            >
              Puntuación obtenida en Comparativa: <strong>{evaluation.points}/4 puntos</strong>.
            </div>
          )}
        </div>
      </div>

      <div className="station-footer">
        <button type="button" className="btn btn-sm" onClick={() => irAEstacion(3)}>
          Anterior: SLA
        </button>
        <button type="button" className="btn btn-primary" onClick={() => irAEstacion(5)}>
          Siguiente: Estación 05 (Reto Inclusivo)
        </button>
      </div>
    </section>
  );
};

export default Station04Compare;
