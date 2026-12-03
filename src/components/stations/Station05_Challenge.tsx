import React from 'react';
import { useLabStore } from '../../stores/useLabStore';
import {
  CHALLENGE_QUESTION_OPTIONS,
  TechChoice,
  evaluateStation05Challenge,
} from '../../utils/scienceAndRubric';

const Station05Challenge: React.FC = () => {
  const challenge = useLabStore((s) => s.station05Challenge);
  const score05 = useLabStore((s) => s.scores.station05);

  const actualizarReto05 = useLabStore((s) => s.actualizarReto05);
  const evaluarYGuardarReto05 = useLabStore((s) => s.evaluarYGuardarReto05);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const rubricResult = challenge.submitted ? evaluateStation05Challenge(challenge) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = evaluateStation05Challenge(challenge);
    evaluarYGuardarReto05(result.totalPoints);
  };

  const handleToggleCheckbox3A = (optionValue: string) => {
    const exists = challenge.q3a.includes(optionValue);
    const next = exists
      ? challenge.q3a.filter((item) => item !== optionValue)
      : [...challenge.q3a, optionValue];
    actualizarReto05({ q3a: next });
  };

  const techChoices: { value: Exclude<TechChoice, ''>; label: string }[] = [
    { value: 'FDM', label: 'FDM (0.1–0.3 mm)' },
    { value: 'SLA', label: 'SLA (25–100 µm)' },
    { value: 'ambas', label: 'Ambas (Híbrida)' },
  ];

  return (
    <section aria-labelledby="st05-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">
            Estación 05 · Caso Educativo Inclusivo · Rúbrica: {score05}/6 pts (Umbral ≥ 4/6)
          </p>
          <h1 id="st05-heading" className="station-title">
            Reto: Modelo Táctil de Metano para Estudiante con Discapacidad Visual
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="station-grid-2" noValidate>
        <div className="station-section">
          <p className="station-prose">
            <strong>Caso práctico:</strong> Diseña la ficha técnica para fabricar un modelo táctil de{' '}
            <strong>CH4</strong> (tetraédrico, 109.5°, C=0.77 Å, H=0.37 Å, enlace 1.09 Å). Considera
            que el tacto humano detecta variaciones desde <strong>1 a 5 µm</strong>.
          </p>

          {/* Criterio 1: Tecnología seleccionada (2 pts) */}
          <fieldset className="question-fieldset">
            <legend className="control-label">
              1. Tecnología principal recomendada para evitar microcanales de 0.5 mm (2 pts)
            </legend>
            <div className="radio-options">
              {techChoices.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="option-btn"
                  aria-pressed={challenge.technology === opt.value}
                  onClick={() => actualizarReto05({ technology: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Pregunta 2A: Radio group (1 pt) */}
          <fieldset className="question-fieldset">
            <legend className="control-label">
              2A. Justificación técnica — ¿Qué rango de espesor de capa ofrece mejor fidelidad táctil? (1 pt)
            </legend>
            <div className="structured-options-stack">
              {CHALLENGE_QUESTION_OPTIONS.q2a.map((opt, idx) => {
                const inputId = `q2a-opt-${idx}`;
                return (
                  <label key={opt} htmlFor={inputId} className="structured-choice-row">
                    <input
                      id={inputId}
                      type="radio"
                      name="challenge-q2a"
                      value={opt}
                      checked={challenge.q2a === opt}
                      onChange={() => actualizarReto05({ q2a: opt })}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Pregunta 2B: Radio group (1 pt) */}
          <fieldset className="question-fieldset">
            <legend className="control-label">
              2B. Justificación técnica — ¿Qué orientación equilibra resolución superficial y soportes? (1 pt)
            </legend>
            <div className="structured-options-stack">
              {CHALLENGE_QUESTION_OPTIONS.q2b.map((opt, idx) => {
                const inputId = `q2b-opt-${idx}`;
                return (
                  <label key={opt} htmlFor={inputId} className="structured-choice-row">
                    <input
                      id={inputId}
                      type="radio"
                      name="challenge-q2b"
                      value={opt}
                      checked={challenge.q2b === opt}
                      onChange={() => actualizarReto05({ q2b: opt })}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="station-section">
          {/* Pregunta 3A: Checkbox group (1 pt) */}
          <fieldset className="question-fieldset">
            <legend className="control-label">
              3A. Accesibilidad táctil — Selecciona las 2 adaptaciones correctas para distinguir C y H (1 pt)
            </legend>
            <div className="structured-options-stack">
              {CHALLENGE_QUESTION_OPTIONS.q3a.map((opt, idx) => {
                const inputId = `q3a-opt-${idx}`;
                const checked = challenge.q3a.includes(opt);
                return (
                  <label key={opt} htmlFor={inputId} className="structured-choice-row">
                    <input
                      id={inputId}
                      type="checkbox"
                      name="challenge-q3a"
                      value={opt}
                      checked={checked}
                      onChange={() => handleToggleCheckbox3A(opt)}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Pregunta 3B: Radio group (1 pt) */}
          <fieldset className="question-fieldset">
            <legend className="control-label">
              3B. Accesibilidad táctil — ¿Qué señalización complementaria debe incluir la base? (1 pt)
            </legend>
            <div className="structured-options-stack">
              {CHALLENGE_QUESTION_OPTIONS.q3b.map((opt, idx) => {
                const inputId = `q3b-opt-${idx}`;
                return (
                  <label key={opt} htmlFor={inputId} className="structured-choice-row">
                    <input
                      id={inputId}
                      type="radio"
                      name="challenge-q3b"
                      value={opt}
                      checked={challenge.q3b === opt}
                      onChange={() => actualizarReto05({ q3b: opt })}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Campo opcional de comentarios (no afecta puntuación) */}
          <div className="control-group">
            <label className="control-label" htmlFor="challenge-comments">
              <span>Comentarios u observaciones adicionales (opcional · no afecta puntuación)</span>
            </label>
            <textarea
              id="challenge-comments"
              className="text-area"
              rows={2}
              placeholder="Opcional: anota reflexiones pedagógicas para tu práctica docente..."
              value={challenge.comments}
              onChange={(e) => actualizarReto05({ comments: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary">
            Evaluar reto con rúbrica (6 pts)
          </button>

          {rubricResult && (
            <div
              role="status"
              className={`feedback-box ${
                rubricResult.passedChallenge ? 'feedback-success' : 'feedback-warning'
              }`}
            >
              <strong>
                Resultado del Reto: {rubricResult.totalPoints}/6 puntos —{' '}
                {rubricResult.passedChallenge
                  ? 'UMBRAL SUPERADO (≥ 4/6)'
                  : 'REQUIERE MEJORA (mínimo 4/6 para aprobar)'}
              </strong>
              <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem', fontSize: '0.8rem' }}>
                <li>{rubricResult.feedbackTech}</li>
                <li>{rubricResult.feedbackJustification}</li>
                <li>{rubricResult.feedbackAccessibility}</li>
              </ul>
            </div>
          )}
        </div>

        <div className="station-footer" style={{ gridColumn: '1 / -1' }}>
          <button type="button" className="btn btn-sm" onClick={() => irAEstacion(4)}>
            Anterior: Comparativa
          </button>
          <button type="button" className="btn btn-primary" onClick={() => irAEstacion(6)}>
            Siguiente: Estación 06 (Resultados)
          </button>
        </div>
      </form>
    </section>
  );
};

export default Station05Challenge;
