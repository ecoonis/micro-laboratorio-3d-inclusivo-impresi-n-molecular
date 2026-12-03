import React, { useCallback, useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { QRCodeSVG } from 'qrcode.react';

export interface CertificateDocumentProps {
  fullName: string;
  email: string;
  institution: string;
  issueDate: string;
  totalScore: number;
  maxScore: number;
  challengeScore: number;
  certificateId: string;
  onDownloaded?: () => void;
}

/**
 * Converts an inline SVG element (QRCodeSVG) to a crisp PNG data URL via HTML5 Canvas
 * with explicit xmlns + dimensions so XMLSerializer rasterization succeeds across all browsers.
 */
function svgElementToPngDataUrl(svgEl: SVGSVGElement, sizePx = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(sizePx));
    clone.setAttribute('height', String(sizePx));

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(clone);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo inicializar contexto 2D para QR.'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sizePx, sizePx);
      ctx.drawImage(img, 0, 0, sizePx, sizePx);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Error al rasterizar código QR.'));
    };
    img.src = url;
  });
}

export const CertificatePDF: React.FC<CertificateDocumentProps> = ({
  fullName,
  email,
  institution,
  issueDate,
  totalScore,
  maxScore,
  challengeScore,
  certificateId,
  onDownloaded,
}) => {
  const qrWrapperRef = useRef<HTMLDivElement>(null);
  const generatedDocRef = useRef<jsPDF | null>(null);
  const [pdfReady, setPdfReady] = useState(false);

  const qrPayload = JSON.stringify({
    id: certificateId,
    nombre: fullName,
    institucion: institution,
    puntuacion: `${totalScore}/${maxScore}`,
    fecha: issueDate,
  });

  const buildLandscapePdf = useCallback(async (): Promise<jsPDF> => {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    // Background & academic double border
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, 297, 210, 'F');

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1.4);
    doc.rect(12, 12, 273, 186);

    doc.setDrawColor(3, 105, 161);
    doc.setLineWidth(0.5);
    doc.rect(15, 15, 267, 180);

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(3, 105, 161);
    doc.text('MICROLABORATORIO 3D INCLUSIVO · MODELADO MOLECULAR CH4', 148.5, 34, {
      align: 'center',
    });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(15, 23, 42);
    doc.text('CERTIFICADO DE APROBACION', 148.5, 50, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(51, 65, 85);
    doc.text('Se otorga la presente constancia academica a:', 148.5, 65, { align: 'center' });

    // Participant Name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text(fullName, 148.5, 80, { align: 'center' });

    // Institution & Email
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(71, 85, 105);
    doc.text(`${institution} · ${email}`, 148.5, 91, { align: 'center' });

    // Scientific Competency Statement
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    const statement =
      'Por completar satisfactoriamente el microlaboratorio 3D de impresion FDM (0.1-0.3 mm, microcanales 0.5 mm) y SLA (25-100 um, curado UV) aplicado al diseno tactil accesible de la molecula tetraedrica de metano CH4 (angulo H-C-H 109.5 grados, umbral tactil humano 1-5 um).';
    const splitStatement = doc.splitTextToSize(statement, 215);
    doc.text(splitStatement, 148.5, 106, { align: 'center' });

    // Score & Metadata Box
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(28, 134, 178, 44, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Puntuacion Obtenida: ${totalScore} / ${maxScore} puntos (Aprobado)`, 36, 146);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Reto de Diseno Inclusivo: ${challengeScore} / 6 puntos`, 36, 155);
    doc.text(`Institucion: ${institution}`, 36, 163);
    doc.text(`Fecha: ${issueDate}   |   ID Unico: ${certificateId}`, 36, 171);

    // Embed QR Code Image on Bottom-Right
    const svgEl = qrWrapperRef.current?.querySelector('svg');
    if (svgEl) {
      try {
        const pngDataUrl = await svgElementToPngDataUrl(svgEl, 240);
        doc.addImage(pngDataUrl, 'PNG', 225, 132, 42, 42);
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text('Verificacion QR', 246, 179, { align: 'center' });
      } catch {
        doc.setFontSize(9);
        doc.text(`ID: ${certificateId}`, 225, 155);
      }
    }

    return doc;
  }, [certificateId, challengeScore, email, fullName, institution, issueDate, maxScore, totalScore]);

  // Pre-generate the jsPDF landscape document right as the preview mounts
  useEffect(() => {
    let active = true;
    setPdfReady(false);
    buildLandscapePdf()
      .then((doc) => {
        if (!active) return;
        generatedDocRef.current = doc;
        setPdfReady(true);
      })
      .catch(() => {
        if (active) setPdfReady(false);
      });
    return () => {
      active = false;
    };
  }, [buildLandscapePdf]);

  const handleDownloadPdf = async () => {
    const doc = generatedDocRef.current ?? (await buildLandscapePdf());
    generatedDocRef.current = doc;
    doc.save(`Certificado_${certificateId}.pdf`);
    if (onDownloaded) onDownloaded();
  };

  return (
    <div className="station-section">
      <div
        className="certificate-preview-card"
        role="region"
        aria-label="Vista previa en pantalla del certificado horizontal antes de descargar"
      >
        <div
          style={{
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '0.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.35rem',
          }}
        >
          <span className="station-kicker">
            CERTIFICADO DE APROBACIÓN · FORMATO HORIZONTAL (A4 LANDSCAPE)
          </span>
          <span className="station-kicker">
            ID Único: <strong>{certificateId}</strong>
          </span>
        </div>

        <div className="station-section" style={{ gap: '0.4rem' }}>
          <p className="station-kicker">Otorgado a:</p>
          <h2
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: '1.38rem',
              color: 'var(--text-primary)',
            }}
          >
            {fullName}
          </h2>
          <p className="station-prose">
            <strong>Institución:</strong> {institution} · {email}
          </p>
          <div className="spec-inline-list" style={{ marginTop: '0.2rem' }}>
            <span>Fecha: {issueDate}</span>
            <span aria-hidden="true">·</span>
            <span>
              Puntuación: {totalScore}/{maxScore} pts
            </span>
            <span aria-hidden="true">·</span>
            <span>Reto: {challengeScore}/6 pts</span>
          </div>
        </div>

        <div className="cert-qr-frame" ref={qrWrapperRef}>
          <QRCodeSVG
            value={qrPayload}
            size={112}
            level="M"
            includeMargin={false}
            aria-label={`Código QR de verificación para el certificado ${certificateId}`}
          />
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              color: '#0f172a',
              fontWeight: 600,
            }}
          >
            {certificateId}
          </span>
        </div>
      </div>

      <div
        role="status"
        className="feedback-box feedback-success"
        style={{ fontSize: '0.8rem' }}
      >
        {pdfReady
          ? `Vista previa verificada. Documento PDF horizontal (${certificateId}.pdf) generado con jsPDF y listo para descargar.`
          : 'Preparando documento PDF horizontal con código QR...'}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-primary" onClick={handleDownloadPdf}>
          Descargar Certificado PDF
        </button>
      </div>
    </div>
  );
};
