import React, { useState } from 'react';
import { useLabStore } from '../../stores/useLabStore';
import {
  FormValidationErrors,
  calculateGlobalResults,
  validateParticipantForm,
} from '../../utils/scienceAndRubric';

const Station07Form: React.FC = () => {
  const savedParticipant = useLabStore((s) => s.participant);
  const scores = useLabStore((s) => s.scores);
  const emitirCertificado = useLabStore((s) => s.emitirCertificado);
  const guardarParticipante = useLabStore((s) => s.guardarParticipante);
  const mostrarToast = useLabStore((s) => s.mostrarToast);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const [fullName, setFullName] = useState(savedParticipant.fullName);
  const [email, setEmail] = useState(savedParticipant.email);
  const [institution, setInstitution] = useState(savedParticipant.institution);
  const [errors, setErrors] = useState<FormValidationErrors>({});

  const summary = calculateGlobalResults(scores);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { fullName, email, institution };
    const validation = validateParticipantForm(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const cleanPayload = {
      fullName: fullName.trim(),
      email: email.trim(),
      institution: institution.trim(),
    };

    if (!summary.passedGlobal) {
      guardarParticipante(cleanPayload);
      mostrarToast(
        'Datos guardados. Completa al menos 11/16 puntos y 4/6 en el Reto para habilitar el certificado.',
        'warning'
      );
      return;
    }

    emitirCertificado(cleanPayload);
    mostrarToast('Certificado PDF y vista previa con QR generados en Estación 08.', 'success');
    irAEstacion(8);
  };

  return (
    <section aria-labelledby="st07-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">
            Estación 07 · Certificación Académica · Emisión Local con QR
          </p>
          <h1 id="st07-heading" className="station-title">
            07. Certificación: Datos del Participante
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="station-grid-2" noValidate>
        <div className="station-section">
          <p className="station-prose">
            Ingresa tus datos académicos tal como aparecerán en el certificado horizontal (PDF A4) y
            en el código QR verificable. Toda la información permanece en tu sesión local (
            <code>sessionStorage</code>).
          </p>

          <div className="control-group">
            <label className="control-label" htmlFor="input-fullname">
              Nombre completo *
            </label>
            <input
              id="input-fullname"
              type="text"
              className="text-input"
              value={fullName}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'err-fullname' : undefined}
              placeholder="Ej. Dra. Camila Rojas Vega"
              onChange={(e) => setFullName(e.target.value)}
            />
            {errors.fullName && (
              <span
                id="err-fullname"
                role="alert"
                style={{ color: 'var(--status-error)', fontSize: '0.8rem' }}
              >
                {errors.fullName}
              </span>
            )}
          </div>
        </div>

        <div className="station-section">
          <div className="control-group">
            <label className="control-label" htmlFor="input-email">
              Correo electrónico *
            </label>
            <input
              id="input-email"
              type="email"
              className="text-input"
              value={email}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'err-email' : undefined}
              placeholder="camila.rojas@institucion.edu"
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && (
              <span
                id="err-email"
                role="alert"
                style={{ color: 'var(--status-error)', fontSize: '0.8rem' }}
              >
                {errors.email}
              </span>
            )}
          </div>

          <div className="control-group">
            <label className="control-label" htmlFor="input-institution">
              Institución u organización *
            </label>
            <input
              id="input-institution"
              type="text"
              className="text-input"
              value={institution}
              aria-invalid={Boolean(errors.institution)}
              aria-describedby={errors.institution ? 'err-institution' : undefined}
              placeholder="Facultad de Ciencias e Inclusión Educativa"
              onChange={(e) => setInstitution(e.target.value)}
            />
            {errors.institution && (
              <span
                id="err-institution"
                role="alert"
                style={{ color: 'var(--status-error)', fontSize: '0.8rem' }}
              >
                {errors.institution}
              </span>
            )}
          </div>
        </div>

        <div className="station-footer" style={{ gridColumn: '1 / -1' }}>
          <button type="button" className="btn btn-sm" onClick={() => irAEstacion(6)}>
            Anterior: Resultados
          </button>
          <button type="submit" className="btn btn-primary">
            Validar y generar vista previa
          </button>
        </div>
      </form>
    </section>
  );
};

export default Station07Form;
