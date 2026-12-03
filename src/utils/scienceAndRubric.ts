export type StationId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type SlaOrientation = 'vertical' | '45' | 'horizontal';
export type TechChoice = '' | 'FDM' | 'SLA' | 'ambas';
export type CompareCategory = 'FDM' | 'SLA';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface MethaneGeometryData {
  carbonRadiusAngstrom: number;
  hydrogenRadiusAngstrom: number;
  bondLengthAngstrom: number;
  bondAngleDegrees: number;
  carbonPosition: Vec3Tuple;
  hydrogenPositions: [Vec3Tuple, Vec3Tuple, Vec3Tuple, Vec3Tuple];
}

export const METHANE_CONSTANTS = {
  FORMULA: 'CH4',
  GEOMETRY_NAME: 'Tetraédrica',
  BOND_ANGLE_DEG: 109.5,
  CARBON_RADIUS_A: 0.77,
  HYDROGEN_RADIUS_A: 0.37,
  BOND_LENGTH_A: 1.09,
  FDM_MIN_LAYER_MM: 0.1,
  FDM_MAX_LAYER_MM: 0.3,
  FDM_MICROCHANNEL_MM: 0.5,
  SLA_MIN_LAYER_UM: 25,
  SLA_MAX_LAYER_UM: 100,
  HUMAN_TOUCH_MIN_UM: 1,
  HUMAN_TOUCH_MAX_UM: 5,
} as const;

export interface StationMeta {
  id: StationId;
  code: string;
  title: string;
  shortTitle: string;
  podiumPosition: [number, number, number];
  description: string;
  maxPoints: number;
}

export const STATIONS_META: readonly StationMeta[] = [
  {
    id: 0,
    code: '00',
    title: 'Recepción y Acuerdo Pedagógico',
    shortTitle: 'Recepción',
    podiumPosition: [0, 0, 8.5],
    description: 'Bienvenida al microlaboratorio inmersivo y distinción entre representación virtual y percepción táctil física.',
    maxPoints: 0,
  },
  {
    id: 1,
    code: '01',
    title: 'Introducción: Metano CH4 y Fabricación por Capas',
    shortTitle: 'Intro CH4',
    podiumPosition: [-7.5, 0, 5.5],
    description: 'Geometría tetraédrica exacta (109.5°) y principios de deposición fundida (FDM) frente a fotopolimerización UV (SLA).',
    maxPoints: 2,
  },
  {
    id: 2,
    code: '02',
    title: 'Estación FDM: Deposición Fundida y Microcanales',
    shortTitle: 'FDM',
    podiumPosition: [-8.5, 0, 0],
    description: 'Exploración de espesor de capa (0.1–0.3 mm), orientación (0–360°) y microcanales de 0.5 mm como artefactos de impresión.',
    maxPoints: 2,
  },
  {
    id: 3,
    code: '03',
    title: 'Estación SLA: Fotopolimerización UV y Soportes',
    shortTitle: 'SLA',
    podiumPosition: [-6.5, 0, -5.5],
    description: 'Análisis de capas micrométricas (25–100 µm), efecto escalera en planos horizontales y estructuras de soporte.',
    maxPoints: 2,
  },
  {
    id: 4,
    code: '04',
    title: 'Comparativa Científica: FDM frente a SLA',
    shortTitle: 'Comparativa',
    podiumPosition: [0, 0, -7.2],
    description: 'Inspección simultánea lado a lado y clasificación técnica de propiedades de fabricación y percepción táctil (1–5 µm).',
    maxPoints: 4,
  },
  {
    id: 5,
    code: '05',
    title: 'Reto Inclusivo: Modelo Táctil para Discapacidad Visual',
    shortTitle: 'Reto',
    podiumPosition: [6.5, 0, -5.5],
    description: 'Diseño fundamentado de un modelo molecular táctil evaluado con rúbrica analítica de 6 puntos.',
    maxPoints: 6,
  },
  {
    id: 6,
    code: '06',
    title: 'Resultados y Evaluación Global',
    shortTitle: 'Resultados',
    podiumPosition: [8.5, 0, 0],
    description: 'Desglose de puntuación acumulada (máximo 16 puntos) y verificación de criterios de aprobación.',
    maxPoints: 0,
  },
  {
    id: 7,
    code: '07',
    title: 'Certificación: Registro de Participante',
    shortTitle: 'Certificación',
    podiumPosition: [7.8, 0, 4.4],
    description: 'Ingreso validado de datos académicos exclusivamente para la emisión local del certificado.',
    maxPoints: 0,
  },
  {
    id: 8,
    code: '08',
    title: 'Certificado Oficial con Verificación QR',
    shortTitle: 'Certificado',
    podiumPosition: [4.2, 0, 8.0],
    description: 'Vista previa interactiva, código QR verificable e impresión en documento PDF.',
    maxPoints: 0,
  },
];

/**
 * Computes exact tetrahedral coordinates for CH4 centered at Carbon (0,0,0).
 * Uses exact cos(theta) = -1/3 (~109.4712°, rounded scientifically to 109.5°).
 */
export function computeMethaneGeometry(scaleFactor = 1): MethaneGeometryData {
  const bondDist = METHANE_CONSTANTS.BOND_LENGTH_A * scaleFactor;
  const cosTheta = -1 / 3;
  const sinTheta = Math.sqrt(1 - cosTheta * cosTheta); // 2 * sqrt(2) / 3

  const rad120 = (120 * Math.PI) / 180;
  const rad240 = (240 * Math.PI) / 180;

  const h0: Vec3Tuple = { x: 0, y: bondDist, z: 0 };
  const h1: Vec3Tuple = {
    x: sinTheta * bondDist,
    y: cosTheta * bondDist,
    z: 0,
  };
  const h2: Vec3Tuple = {
    x: sinTheta * Math.cos(rad120) * bondDist,
    y: cosTheta * bondDist,
    z: sinTheta * Math.sin(rad120) * bondDist,
  };
  const h3: Vec3Tuple = {
    x: sinTheta * Math.cos(rad240) * bondDist,
    y: cosTheta * bondDist,
    z: sinTheta * Math.sin(rad240) * bondDist,
  };

  return {
    carbonRadiusAngstrom: METHANE_CONSTANTS.CARBON_RADIUS_A,
    hydrogenRadiusAngstrom: METHANE_CONSTANTS.HYDROGEN_RADIUS_A,
    bondLengthAngstrom: METHANE_CONSTANTS.BOND_LENGTH_A,
    bondAngleDegrees: METHANE_CONSTANTS.BOND_ANGLE_DEG,
    carbonPosition: { x: 0, y: 0, z: 0 },
    hydrogenPositions: [h0, h1, h2, h3],
  };
}

/**
 * Computes angle in degrees between two vectors from Carbon origin.
 */
export function calculateBondAngleDegrees(a: Vec3Tuple, b: Vec3Tuple): number {
  const dot = a.x * b.x + a.y * b.y + a.z * b.z;
  const magA = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
  const magB = Math.sqrt(b.x * b.x + b.y * b.y + b.z * b.z);
  if (magA === 0 || magB === 0) return 0;
  const clamped = Math.max(-1, Math.min(1, dot / (magA * magB)));
  return (Math.acos(clamped) * 180) / Math.PI;
}

export interface CompareItem {
  id: string;
  statement: string;
  correctTech: CompareCategory;
  explanation: string;
}

export const COMPARE_ITEMS: readonly CompareItem[] = [
  {
    id: 'cmp-uv-layers',
    statement: 'Solidifica resina fotopolimérica con luz UV en capas finas de 25 a 100 µm.',
    correctTech: 'SLA',
    explanation: 'SLA polimeriza capas micrométricas de 25–100 µm mediante fuente óptica UV.',
  },
  {
    id: 'cmp-microchannels',
    statement: 'Deposita termoplástico en capas de 0.1 a 0.3 mm generando microcanales de 0.5 mm.',
    correctTech: 'FDM',
    explanation: 'En FDM los cordones extruidos producen microcanales de hasta 0.5 mm (artefactos de proceso, no rasgos moleculares).',
  },
  {
    id: 'cmp-staircase-supports',
    statement: 'Requiere soportes estructurales y muestra efecto escalera en caras horizontales.',
    correctTech: 'SLA',
    explanation: 'SLA exige soportes especialmente en orientación horizontal y evidencia escalonamiento en pendientes bajas.',
  },
  {
    id: 'cmp-tactile-contrast',
    statement: 'Sus surcos entre capas superan ampliamente de 100 a 500 veces el umbral táctil humano (1–5 µm).',
    correctTech: 'FDM',
    explanation: 'Con capas de 100–300 µm y microcanales de 500 µm (0.5 mm), la textura de FDM es muy notoria al tacto frente a los 1–5 µm detectables por el dedo humano.',
  },
];

export function evaluateStation01Quiz(selectedOption: string): {
  correct: boolean;
  points: number;
  feedback: string;
} {
  if (selectedOption === 'capas_uv_vs_extrusion') {
    return {
      correct: true,
      points: 2,
      feedback:
        'Correcto (+2 pts): FDM deposita material fundido capa por capa (0.1–0.3 mm), mientras que SLA solidifica resina líquida con luz UV en capas de 25–100 µm para reproducir el metano tetraédrico (109.5°).',
    };
  }
  return {
    correct: false,
    points: 0,
    feedback:
      'Revisa el principio físico: FDM aplica capas por extrusión térmica y SLA solidifica capas de resina usando luz ultravioleta (UV). Los surcos entre capas son artefactos de fabricación, no enlaces químicos.',
  };
}

export function evaluateStation02FDM(selectedAngle: string): {
  correct: boolean;
  points: number;
  feedback: string;
} {
  if (selectedAngle === '45') {
    return {
      correct: true,
      points: 2,
      feedback:
        'Correcto (+2 pts): Orientar la pieza a 45° distribuye el escalonamiento entre los ejes y minimiza la concentración de microcanales de 0.5 mm sobre los enlaces C-H (1.09 Å), reduciendo confusiones táctiles con la estructura molecular.',
    };
  }
  if (selectedAngle === '0') {
    return {
      correct: false,
      points: 0,
      feedback:
        'A 0° (plano horizontal), las cimas esféricas de los átomos de carbono (0.77 Å) e hidrógeno (0.37 Å) concentran anillos concéntricos y microcanales de 0.5 mm muy marcados al tacto. Prueba con una inclinación oblicua.',
    };
  }
  return {
    correct: false,
    points: 0,
    feedback:
      'A 90° o 180°, uno de los enlaces C-H queda alineado de forma crítica con los planos de deposición o voladizos pronunciados. La orientación de 45° equilibra mejor la resolución superficial en FDM.',
  };
}

export function evaluateStation03SLA(selectedOrientation: SlaOrientation | ''): {
  correct: boolean;
  points: number;
  feedback: string;
} {
  if (selectedOrientation === 'horizontal') {
    return {
      correct: true,
      points: 2,
      feedback:
        'Correcto (+2 pts): La orientación horizontal presenta la mayor sección proyectada en voladizo paralela a la plataforma, por lo que requiere más soportes y acentúa el efecto escalera en las superficies superiores casi planas.',
    };
  }
  if (selectedOrientation === '45') {
    return {
      correct: false,
      points: 0,
      feedback:
        'La orientación a 45° en SLA reduce el área por capa, disminuye soportes críticos y suaviza el efecto escalera. La pregunta busca qué orientación demanda MÁS soportes.',
    };
  }
  return {
    correct: false,
    points: 0,
    feedback:
      'La orientación vertical presenta menor área transversal suspendida que la horizontal. Analiza en cuál posición quedan más enlaces y átomos extendidos paralelamente a la base.',
  };
}

export function evaluateStation04Compare(
  answers: Record<string, CompareCategory | undefined>
): {
  points: number;
  totalItems: number;
  itemResults: Record<string, boolean>;
} {
  let points = 0;
  const itemResults: Record<string, boolean> = {};
  for (const item of COMPARE_ITEMS) {
    const isCorrect = answers[item.id] === item.correctTech;
    itemResults[item.id] = isCorrect;
    if (isCorrect) {
      points += 1;
    }
  }
  return {
    points,
    totalItems: COMPARE_ITEMS.length,
    itemResults,
  };
}

export const CHALLENGE_CORRECT_ANSWERS = {
  technology: 'SLA' as TechChoice,
  q2a: '25-100 µm (SLA)',
  q2b: '45°',
  q3a: [
    'Carbono más grande (radio 0.77Å vs 0.37Å)',
    'Textura rugosa en carbono, liso en hidrógeno',
  ] as const,
  q3b: 'Rotulación Braille',
} as const;

export const CHALLENGE_QUESTION_OPTIONS = {
  q2a: [
    '0.1-0.3 mm con microcanales de 0.5 mm (FDM)',
    '25-100 µm (SLA)',
    'Capas de 1.2 mm de extrusión rápida',
  ],
  q2b: ['0° (Horizontal)', '45°', '90° (Vertical)'],
  q3a: [
    'Carbono más grande (radio 0.77Å vs 0.37Å)',
    'Textura rugosa en carbono, liso en hidrógeno',
    'Dejar soportes sin lijar sobre los átomos',
    'Imprimir carbono e hidrógeno del mismo tamaño y textura',
  ],
  q3b: [
    'Etiqueta impresa únicamente en tinta a color',
    'Rotulación Braille',
    'Sin rotulación ni referencia en la base',
  ],
} as const;

export interface ChallengeInput {
  technology: TechChoice;
  q2a: string;
  q2b: string;
  q3a: string[];
  q3b: string;
  comments: string;
}

export interface ChallengeRubricResult {
  techPoints: number;
  justificationPoints: number;
  accessibilityPoints: number;
  totalPoints: number;
  passedChallenge: boolean;
  q2aCorrect: boolean;
  q2bCorrect: boolean;
  q3aCorrect: boolean;
  q3bCorrect: boolean;
  feedbackTech: string;
  feedbackJustification: string;
  feedbackAccessibility: string;
}

export function evaluateStation05Challenge(input: ChallengeInput): ChallengeRubricResult {
  // Criterion 1: Technology choice (0-2 pts)
  let techPoints = 0;
  let feedbackTech = '';
  if (input.technology === 'SLA') {
    techPoints = 2;
    feedbackTech =
      '1. Tecnología (2/2 pts): Correcto. SLA logra superficies suaves (25–100 µm) sin los microcanales de 0.5 mm de FDM.';
  } else if (input.technology === 'ambas') {
    techPoints = 1;
    feedbackTech =
      '1. Tecnología (1/2 pts): Parcial. El enfoque híbrido es viable para la base, pero SLA es la tecnología principal óptima para los átomos táctiles.';
  } else if (input.technology === 'FDM') {
    techPoints = 0;
    feedbackTech =
      '1. Tecnología (0/2 pts): FDM genera microcanales de 0.5 mm (500 µm), muy superiores al umbral táctil humano (1–5 µm). Se recomienda SLA.';
  } else {
    techPoints = 0;
    feedbackTech = '1. Tecnología (0/2 pts): Selecciona una tecnología (SLA recomendada).';
  }

  // Criterion 2: Technical justification via structured 2A (1 pt) + 2B (1 pt) = 2 pts
  const q2aCorrect = input.q2a === CHALLENGE_CORRECT_ANSWERS.q2a;
  const q2bCorrect = input.q2b === CHALLENGE_CORRECT_ANSWERS.q2b;
  const justificationPoints = (q2aCorrect ? 1 : 0) + (q2bCorrect ? 1 : 0);

  const feedbackJustification = `2. Justificación técnica (${justificationPoints}/2 pts): 2A ${
    q2aCorrect ? 'Correcto (25-100 µm SLA)' : 'Incorrecto (respuesta: "25-100 µm (SLA)")'
  } · 2B ${q2bCorrect ? 'Correcto (orientación 45°)' : 'Incorrecto (respuesta: "45°")'}.`;

  // Criterion 3: Tactile accessibility via structured 3A (1 pt) + 3B (1 pt) = 2 pts
  const selectedSet = new Set(input.q3a);
  const q3aCorrect =
    selectedSet.size === CHALLENGE_CORRECT_ANSWERS.q3a.length &&
    CHALLENGE_CORRECT_ANSWERS.q3a.every((ans) => selectedSet.has(ans));
  const q3bCorrect = input.q3b === CHALLENGE_CORRECT_ANSWERS.q3b;
  const accessibilityPoints = (q3aCorrect ? 1 : 0) + (q3bCorrect ? 1 : 0);

  const feedbackAccessibility = `3. Accesibilidad táctil (${accessibilityPoints}/2 pts): 3A ${
    q3aCorrect
      ? 'Correcto (proporción de radios 0.77Å vs 0.37Å y contraste rugoso/liso)'
      : 'Revisa 3A (marca exactamente las 2 adaptaciones táctiles correctas C vs H)'
  } · 3B ${q3bCorrect ? 'Correcto (Rotulación Braille)' : 'Incorrecto (respuesta: "Rotulación Braille")'}.`;

  // Optional comments do NOT affect score
  const totalPoints = techPoints + justificationPoints + accessibilityPoints;

  return {
    techPoints,
    justificationPoints,
    accessibilityPoints,
    totalPoints,
    passedChallenge: totalPoints >= 4,
    q2aCorrect,
    q2bCorrect,
    q3aCorrect,
    q3bCorrect,
    feedbackTech,
    feedbackJustification,
    feedbackAccessibility,
  };
}

export interface GlobalScoreBreakdown {
  station01: number;
  station02: number;
  station03: number;
  station04: number;
  station05: number;
  accumulated01to03: number;
  totalScore: number;
  maxScore: number;
  passedChallenge: boolean;
  passedGlobal: boolean;
}

export function calculateGlobalResults(scores: {
  station01: number;
  station02: number;
  station03: number;
  station04: number;
  station05: number;
}): GlobalScoreBreakdown {
  const s1 = Math.max(0, Math.min(2, scores.station01));
  const s2 = Math.max(0, Math.min(2, scores.station02));
  const s3 = Math.max(0, Math.min(2, scores.station03));
  const s4 = Math.max(0, Math.min(4, scores.station04));
  const s5 = Math.max(0, Math.min(6, scores.station05));

  const accumulated01to03 = s1 + s2 + s3;
  const totalScore = accumulated01to03 + s4 + s5;
  const passedChallenge = s5 >= 4;
  const passedGlobal = totalScore >= 11 && passedChallenge;

  return {
    station01: s1,
    station02: s2,
    station03: s3,
    station04: s4,
    station05: s5,
    accumulated01to03,
    totalScore,
    maxScore: 16,
    passedChallenge,
    passedGlobal,
  };
}

export interface ParticipantData {
  fullName: string;
  email: string;
  institution: string;
}

export interface FormValidationErrors {
  fullName?: string;
  email?: string;
  institution?: string;
}

export function validateParticipantForm(data: ParticipantData): {
  valid: boolean;
  errors: FormValidationErrors;
} {
  const errors: FormValidationErrors = {};
  const trimmedName = data.fullName.trim();
  const trimmedEmail = data.email.trim();
  const trimmedInst = data.institution.trim();

  if (trimmedName.length < 3) {
    errors.fullName = 'Ingresa tu nombre completo (mínimo 3 caracteres).';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmedEmail)) {
    errors.email = 'Ingresa un correo electrónico válido (ejemplo: estudiante@universidad.edu).';
  }
  if (trimmedInst.length < 2) {
    errors.institution = 'Ingresa tu institución educativa u organización.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Generates unique certificate ID = timestamp + simple deterministic hash of participant name.
 */
export function generateCertificateId(fullName: string, timestampMs: number): string {
  const normalized = fullName.trim().toLowerCase();
  let hash = 5381;
  for (let i = 0; i < normalized.length; i++) {
    hash = ((hash << 5) + hash + normalized.charCodeAt(i)) >>> 0;
  }
  const hashHex = hash.toString(16).toUpperCase().padStart(8, '0').slice(0, 6);
  return `CH4-${timestampMs}-${hashHex}`;
}
