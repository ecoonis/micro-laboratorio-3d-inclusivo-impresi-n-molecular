import React from 'react';
import { useLabStore } from '../../stores/useLabStore';

const Station00Welcome: React.FC = () => {
  const acuerdoAceptado = useLabStore((s) => s.acuerdoAceptado);
  const setAcuerdoAceptado = useLabStore((s) => s.setAcuerdoAceptado);
  const iniciarLaboratorio = useLabStore((s) => s.iniciarLaboratorio);

  return (
    <section aria-labelledby="st00-heading">
      <div className="station-header">
        <div>
          <p className="station-kicker">Estación 00 · Recepción · Requisito de ingreso</p>
          <h1 id="st00-heading" className="station-title">
            Microlaboratorio 3D de Impresión Molecular para Educación Inclusiva
          </h1>
        </div>
      </div>

      <div className="station-grid-2">
        <div className="station-section">
          <p className="station-prose">
            Bienvenido al entorno inmersivo de fabricación aditiva aplicada a la enseñanza de la
            química accesible. Explorarás cómo reproducir la molécula de <strong>metano (CH4)</strong>{' '}
            mediante tecnologías <strong>FDM</strong> y <strong>SLA</strong> cuidando que los
            estudiantes con discapacidad visual perciban su geometría real sin confundir artefactos
            de impresión con rasgos atómicos.
          </p>
          <div className="spec-inline-list" aria-label="Parámetros científicos clave">
            <span>CH4 Tetraédrico · 109.5°</span>
            <span aria-hidden="true">·</span>
            <span>C = 0.77 Å / H = 0.37 Å</span>
            <span aria-hidden="true">·</span>
            <span>Tacto humano: 1–5 µm</span>
          </div>
        </div>

        <div className="station-section">
          <label className="checkbox-row" htmlFor="chk-virtual-disclaimer">
            <input
              id="chk-virtual-disclaimer"
              type="checkbox"
              checked={acuerdoAceptado}
              onChange={(e) => setAcuerdoAceptado(e.target.checked)}
            />
            <span>
              <strong>Acuerdo pedagógico obligatorio:</strong> Comprendo y acepto que esta
              experiencia virtual 3D es una simulación formativa y <strong>no equivale</strong> a la
              exploración táctil física real (donde el tacto humano distingue relieves de 1 a 5 µm).
            </span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!acuerdoAceptado}
              onClick={iniciarLaboratorio}
            >
              Iniciar
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Station00Welcome;
