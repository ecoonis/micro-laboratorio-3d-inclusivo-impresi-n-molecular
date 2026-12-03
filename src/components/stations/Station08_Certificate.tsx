import React from 'react';
import { useLabStore } from '../../stores/useLabStore';
import {
  calculateGlobalResults,
  generateCertificateId,
  validateParticipantForm,
} from '../../utils/scienceAndRubric';
import { CertificatePDF } from '../pdf/CertificatePDF';

const Station08Certificate: React.FC = () => {
  const participant = useLabStore((s) => s.participant);
  const scores = useLabStore((s) => s.scores);
  const certificateId = useLabStore((s) => s.certificateId);
  const certificateIssuedAt = useLabStore((s) => s.certificateIssuedAt);
  const irAEstacion = useLabStore((s) => s.irAEstacion);
  const mostrarToast = useLabStore((s) => s.mostrarToast);

  const summary = calculateGlobalResults(scores);
  const formCheck = validateParticipantForm(participant);

  const resolvedDate =
    certificateIssuedAt ??
    new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  const resolvedId =
    certificateId ?? generateCertificateId(participant.fullName || 'Participante', Date.now());

  return (
    <section aria-labelledby="st08-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">Estación 08 · Vista Previa y Descarga PDF Horizontal</p>
          <h1 id="st08-heading" className="station-title">
            Certificado Oficial en Impresión 3D Inclusiva (CH4)
          </h1>
        </div>
      </div>

      {!summary.passedGlobal ? (
        <div className="station-section">
          <div role="status" className="feedback-box feedback-warning">
            Para habilitar la descarga del certificado necesitas alcanzar al menos{' '}
            <strong>11/16 puntos totales</strong> (actual: {summary.totalScore}/16) y{' '}
            <strong>4/6 puntos en el Reto Inclusivo</strong> (actual: {summary.station05}/6).
          </div>
          <div>
            <button type="button" className="btn btn-primary" onClick={() => irAEstacion(6)}>
              Revisar puntuaciones en Estación 06
            </button>
          </div>
        </div>
      ) : !formCheck.valid ? (
        <div className="station-section">
          <div role="status" className="feedback-box feedback-warning">
            Completa primero tus datos personales e institucionales en la Estación 07 para emitir el
            certificado nominal con código QR.
          </div>
          <div>
            <button type="button" className="btn btn-primary" onClick={() => irAEstacion(7)}>
              Completar datos en 07. Certificación
            </button>
          </div>
        </div>
      ) : (
        <CertificatePDF
          fullName={participant.fullName}
          email={participant.email}
          institution={participant.institution}
          issueDate={resolvedDate}
          totalScore={summary.totalScore}
          maxScore={summary.maxScore}
          challengeScore={summary.station05}
          certificateId={resolvedId}
          onDownloaded={() =>
            mostrarToast(`PDF descargado correctamente (${resolvedId}).`, 'success')
          }
        />
      )}

      <div className="station-footer">
        <button type="button" className="btn btn-sm" onClick={() => irAEstacion(7)}>
          Editar datos (07. Certificación)
        </button>
        <button type="button" className="btn btn-sm" onClick={() => irAEstacion(1)}>
          Volver al recorrido 3D
        </button>
      </div>
    </section>
  );
};

export default Station08Certificate;
