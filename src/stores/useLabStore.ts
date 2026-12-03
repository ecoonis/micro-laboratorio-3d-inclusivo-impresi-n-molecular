import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  StationId,
  SlaOrientation,
  CompareCategory,
  TechChoice,
  ParticipantData,
  STATIONS_META,
  calculateGlobalResults,
  generateCertificateId,
} from '../utils/scienceAndRubric';

export type TextScaleMode = 'normal' | 'large' | 'xlarge';

export interface StationScores {
  station01: number;
  station02: number;
  station03: number;
  station04: number;
  station05: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  type: 'info' | 'success' | 'warning';
}

export interface LabState {
  // Navigation & Progress
  estacionActual: StationId;
  vistaModo: 'microescenario' | 'lobby';
  panelEstacionAbierto: boolean;
  estacionCercana: StationId | null;
  estacionesCompletadas: StationId[];
  acuerdoAceptado: boolean;

  // Avatar 3D position & target (x, y, z)
  avatarPos: [number, number, number];
  avatarTarget: [number, number, number] | null;
  avatarTargetMode: 'station' | 'walk' | null;

  // Interactive 3D Lab Parameters
  introTechPreview: 'FDM' | 'SLA';
  introLayerProgress: number; // 0.05..1
  introAnimMode: 'idle' | 'single' | 'cycle';
  fdmLayerMm: number; // 0.1 - 0.3
  fdmOrientationDeg: number; // 0 - 360
  slaLayerUm: number; // 25 - 100
  slaOrientation: SlaOrientation;

  // Answers & Station State
  scores: StationScores;
  station01Answer: string;
  station02Answer: string;
  station03Answer: SlaOrientation | '';
  station04Answers: Record<string, CompareCategory | undefined>;
  station05Challenge: {
    technology: TechChoice;
    q2a: string;
    q2b: string;
    q3a: string[];
    q3b: string;
    comments: string;
    submitted: boolean;
  };
  participant: ParticipantData;
  certificateIssuedAt: string | null;
  certificateId: string | null;

  // Accessibility (WCAG 2.1 AA)
  highContrast: boolean;
  textScale: TextScaleMode;
  prefersReducedMotion: boolean;
  hudMinimized: boolean;

  // Inline Toast Notification (replaces alert)
  toast: ToastMessage | null;

  // Actions
  setAcuerdoAceptado: (accepted: boolean) => void;
  iniciarLaboratorio: () => void;
  irAEstacion: (id: StationId, teleportAvatar?: boolean) => void;
  setVistaModo: (modo: 'microescenario' | 'lobby') => void;
  setPanelEstacionAbierto: (open: boolean) => void;
  setEstacionCercana: (id: StationId | null) => void;
  marcarCompletada: (id: StationId) => void;

  setAvatarPos: (pos: [number, number, number]) => void;
  setAvatarTarget: (target: [number, number, number] | null, mode?: 'station' | 'walk' | null) => void;
  teletransportarAPodio: (id: StationId) => void;

  setIntroTechPreview: (tech: 'FDM' | 'SLA') => void;
  setIntroLayerProgress: (val: number) => void;
  setIntroAnimMode: (mode: 'idle' | 'single' | 'cycle') => void;
  simularCapasTecnologia: (tech: 'FDM' | 'SLA') => void;
  alternarCicloCapas: () => void;
  ajustarCapasManual: (val: number) => void;
  setFdmLayerMm: (mm: number) => void;
  setFdmOrientationDeg: (deg: number) => void;
  setSlaLayerUm: (um: number) => void;
  setSlaOrientation: (ori: SlaOrientation) => void;

  guardarRespuesta01: (answer: string, points: number) => void;
  guardarRespuesta02: (answer: string, points: number) => void;
  guardarRespuesta03: (answer: SlaOrientation, points: number) => void;
  asignarComparativa04: (itemId: string, category: CompareCategory | undefined) => void;
  guardarPuntuacion04: (points: number) => void;
  actualizarReto05: (
    patch: Partial<{
      technology: TechChoice;
      q2a: string;
      q2b: string;
      q3a: string[];
      q3b: string;
      comments: string;
    }>
  ) => void;
  evaluarYGuardarReto05: (points: number) => void;

  guardarParticipante: (data: ParticipantData) => void;
  emitirCertificado: (data: ParticipantData) => void;

  setHighContrast: (enabled: boolean) => void;
  setTextScale: (scale: TextScaleMode) => void;
  setPrefersReducedMotion: (reduced: boolean) => void;
  setHudMinimized: (minimized: boolean) => void;
  mostrarToast: (text: string, type?: 'info' | 'success' | 'warning') => void;
  limpiarToast: () => void;
  reiniciarLaboratorio: () => void;
}

function detectInitialReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function detectAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

const initialAutostart = detectAutostartParam();
const initialReducedMotion = detectInitialReducedMotion();

const INITIAL_DATA = {
  estacionActual: (initialAutostart ? 1 : 0) as StationId,
  vistaModo: (initialAutostart ? 'microescenario' : 'lobby') as 'microescenario' | 'lobby',
  panelEstacionAbierto: true,
  estacionCercana: (initialAutostart ? 1 : 0) as StationId | null,
  estacionesCompletadas: (initialAutostart ? [0] : []) as StationId[],
  acuerdoAceptado: initialAutostart,
  avatarPos: (initialAutostart ? [-5.5, 0, 5.5] : [0, 0, 6.8]) as [number, number, number],
  avatarTarget: null as [number, number, number] | null,
  avatarTargetMode: null as 'station' | 'walk' | null,
  introTechPreview: 'FDM' as 'FDM' | 'SLA',
  introLayerProgress: initialReducedMotion ? 1 : 0.05,
  introAnimMode: (initialReducedMotion ? 'idle' : 'single') as 'idle' | 'single' | 'cycle',
  fdmLayerMm: 0.2,
  fdmOrientationDeg: 0,
  slaLayerUm: 50,
  slaOrientation: '45' as SlaOrientation,
  scores: {
    station01: 0,
    station02: 0,
    station03: 0,
    station04: 0,
    station05: 0,
  },
  station01Answer: '',
  station02Answer: '',
  station03Answer: '' as SlaOrientation | '',
  station04Answers: {} as Record<string, CompareCategory | undefined>,
  station05Challenge: {
    technology: '' as TechChoice,
    q2a: '',
    q2b: '',
    q3a: [] as string[],
    q3b: '',
    comments: '',
    submitted: false,
  },
  participant: {
    fullName: '',
    email: '',
    institution: '',
  },
  certificateIssuedAt: null as string | null,
  certificateId: null as string | null,
  highContrast: false,
  textScale: 'normal' as TextScaleMode,
  prefersReducedMotion: initialReducedMotion,
  hudMinimized: false,
  toast: null as ToastMessage | null,
};

function getSafeApproachPosition(stationId: StationId): [number, number, number] {
  const meta = STATIONS_META[stationId];
  const [px, , pz] = meta.podiumPosition;
  // Position avatar ~1.8m toward the center of the lab so the avatar faces the station cleanly without clipping
  const len = Math.sqrt(px * px + pz * pz) || 1;
  const factor = Math.max(0, (len - 1.9) / len);
  return [Number((px * factor).toFixed(2)), 0, Number((pz * factor).toFixed(2))];
}

export const useLabStore = create<LabState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,

      setAcuerdoAceptado: (accepted) => set({ acuerdoAceptado: accepted }),

      iniciarLaboratorio: () => {
        const approach = getSafeApproachPosition(1);
        set((state) => ({
          acuerdoAceptado: true,
          estacionActual: 1,
          vistaModo: 'microescenario',
          panelEstacionAbierto: true,
          estacionCercana: 1,
          estacionesCompletadas: state.estacionesCompletadas.includes(0)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, 0],
          avatarPos: approach,
          avatarTarget: null,
          avatarTargetMode: null,
          toast: {
            id: Date.now(),
            text: 'Micro-escenario 01 abierto. A la izquierda exploras el modelo 3D y a la derecha tienes la actividad.',
            type: 'info',
          },
        }));
      },

      irAEstacion: (id, teleportAvatar = true) => {
        const state = get();
        if (id > 0 && !state.acuerdoAceptado) {
          set({
            estacionActual: 0,
            vistaModo: 'lobby',
            panelEstacionAbierto: true,
            toast: {
              id: Date.now(),
              text: 'Primero acepta el acuerdo pedagógico en la Estación 00 (Recepción).',
              type: 'warning',
            },
          });
          return;
        }
        if ((id === 7 || id === 8) && !calculateGlobalResults(state.scores).passedGlobal) {
          set({
            toast: {
              id: Date.now(),
              text: '07. Certificación requiere aprobar con al menos 11/16 puntos totales y 4/6 en el Reto Inclusivo.',
              type: 'warning',
            },
          });
          return;
        }
        const approach = getSafeApproachPosition(id);
        set({
          estacionActual: id,
          vistaModo: id === 0 ? 'lobby' : 'microescenario',
          panelEstacionAbierto: true,
          estacionCercana: id,
          ...(teleportAvatar
            ? { avatarPos: approach, avatarTarget: null, avatarTargetMode: null }
            : {}),
        });
      },

      setVistaModo: (modo) => set({ vistaModo: modo, avatarTarget: null, avatarTargetMode: null }),

      setPanelEstacionAbierto: (open) => set({ panelEstacionAbierto: open }),

      setEstacionCercana: (id) => set({ estacionCercana: id }),

      marcarCompletada: (id) =>
        set((state) => ({
          estacionesCompletadas: state.estacionesCompletadas.includes(id)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, id],
        })),

      setAvatarPos: (pos) => set({ avatarPos: pos }),

      setAvatarTarget: (target, mode = 'walk') =>
        set({ avatarTarget: target, avatarTargetMode: target ? mode : null }),

      teletransportarAPodio: (id) => {
        const approach = getSafeApproachPosition(id);
        const state = get();
        if (state.prefersReducedMotion) {
          set({
            avatarPos: approach,
            avatarTarget: null,
            avatarTargetMode: null,
            estacionCercana: id,
          });
        } else {
          set({
            avatarTarget: approach,
            avatarTargetMode: 'station',
            estacionCercana: id,
          });
        }
      },

      setIntroTechPreview: (tech) => set({ introTechPreview: tech }),
      setIntroLayerProgress: (val) => set({ introLayerProgress: Math.max(0.05, Math.min(1, val)) }),
      setIntroAnimMode: (mode) => set({ introAnimMode: mode }),
      simularCapasTecnologia: (tech) => {
        const reduced = get().prefersReducedMotion;
        set({
          introTechPreview: tech,
          introLayerProgress: reduced ? 1 : 0.05,
          introAnimMode: reduced ? 'idle' : 'single',
        });
      },
      alternarCicloCapas: () => {
        const state = get();
        if (state.prefersReducedMotion) {
          set({
            introTechPreview: state.introTechPreview === 'FDM' ? 'SLA' : 'FDM',
            introLayerProgress: 1,
            introAnimMode: 'idle',
          });
          return;
        }
        if (state.introAnimMode === 'cycle') {
          set({ introAnimMode: 'idle' });
        } else {
          set({
            introTechPreview: 'FDM',
            introLayerProgress: 0.05,
            introAnimMode: 'cycle',
          });
        }
      },
      ajustarCapasManual: (val) =>
        set({
          introAnimMode: 'idle',
          introLayerProgress: Math.max(0.05, Math.min(1, val)),
        }),
      setFdmLayerMm: (mm) => set({ fdmLayerMm: Math.max(0.1, Math.min(0.3, Number(mm.toFixed(2)))) }),
      setFdmOrientationDeg: (deg) => set({ fdmOrientationDeg: ((deg % 360) + 360) % 360 }),
      setSlaLayerUm: (um) => set({ slaLayerUm: Math.max(25, Math.min(100, Math.round(um))) }),
      setSlaOrientation: (ori) => set({ slaOrientation: ori }),

      guardarRespuesta01: (answer, points) =>
        set((state) => ({
          station01Answer: answer,
          scores: { ...state.scores, station01: Math.max(state.scores.station01, points) },
          estacionesCompletadas: state.estacionesCompletadas.includes(1)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, 1],
        })),

      guardarRespuesta02: (answer, points) =>
        set((state) => ({
          station02Answer: answer,
          scores: { ...state.scores, station02: Math.max(state.scores.station02, points) },
          estacionesCompletadas: state.estacionesCompletadas.includes(2)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, 2],
        })),

      guardarRespuesta03: (answer, points) =>
        set((state) => ({
          station03Answer: answer,
          scores: { ...state.scores, station03: Math.max(state.scores.station03, points) },
          estacionesCompletadas: state.estacionesCompletadas.includes(3)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, 3],
        })),

      asignarComparativa04: (itemId, category) =>
        set((state) => ({
          station04Answers: {
            ...state.station04Answers,
            [itemId]: category,
          },
        })),

      guardarPuntuacion04: (points) =>
        set((state) => ({
          scores: { ...state.scores, station04: Math.max(state.scores.station04, points) },
          estacionesCompletadas: state.estacionesCompletadas.includes(4)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, 4],
        })),

      actualizarReto05: (patch) =>
        set((state) => ({
          station05Challenge: {
            ...state.station05Challenge,
            ...patch,
          },
        })),

      evaluarYGuardarReto05: (points) =>
        set((state) => ({
          scores: { ...state.scores, station05: Math.max(state.scores.station05, points) },
          station05Challenge: {
            ...state.station05Challenge,
            submitted: true,
          },
          estacionesCompletadas: state.estacionesCompletadas.includes(5)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, 5],
        })),

      guardarParticipante: (data) =>
        set((state) => ({
          participant: data,
          estacionesCompletadas: state.estacionesCompletadas.includes(7)
            ? state.estacionesCompletadas
            : [...state.estacionesCompletadas, 7],
        })),

      emitirCertificado: (data) => {
        const now = Date.now();
        const isoDate = new Date(now).toLocaleDateString('es-ES', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
        const certId = generateCertificateId(data.fullName, now);
        set({
          participant: data,
          certificateIssuedAt: isoDate,
          certificateId: certId,
          estacionesCompletadas: Array.from(new Set([...get().estacionesCompletadas, 7, 8])) as StationId[],
        });
      },

      setHighContrast: (enabled) => set({ highContrast: enabled }),
      setTextScale: (scale) => set({ textScale: scale }),
      setPrefersReducedMotion: (reduced) =>
        set({
          prefersReducedMotion: reduced,
          introAnimMode: reduced ? 'idle' : get().introAnimMode,
          introLayerProgress: reduced ? 1 : get().introLayerProgress,
          avatarTarget: reduced ? null : get().avatarTarget,
        }),
      setHudMinimized: (minimized) => set({ hudMinimized: minimized }),

      mostrarToast: (text, type = 'info') =>
        set({
          toast: { id: Date.now(), text, type },
        }),

      limpiarToast: () => set({ toast: null }),

      reiniciarLaboratorio: () => {
        set({
          ...INITIAL_DATA,
          estacionActual: 0,
          acuerdoAceptado: false,
          estacionesCompletadas: [],
          avatarPos: [0, 0, 6.8],
          avatarTarget: null,
          highContrast: get().highContrast,
          textScale: get().textScale,
          prefersReducedMotion: get().prefersReducedMotion,
          toast: {
            id: Date.now(),
            text: 'Progreso del laboratorio reiniciado.',
            type: 'info',
          },
        });
      },
    }),
    {
      name: 'microlab-ch4-inclusive-session-v2',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        estacionActual: state.estacionActual,
        vistaModo: state.vistaModo,
        panelEstacionAbierto: state.panelEstacionAbierto,
        estacionesCompletadas: state.estacionesCompletadas,
        acuerdoAceptado: state.acuerdoAceptado,
        avatarPos: state.avatarPos,
        introTechPreview: state.introTechPreview,
        fdmLayerMm: state.fdmLayerMm,
        fdmOrientationDeg: state.fdmOrientationDeg,
        slaLayerUm: state.slaLayerUm,
        slaOrientation: state.slaOrientation,
        scores: state.scores,
        station01Answer: state.station01Answer,
        station02Answer: state.station02Answer,
        station03Answer: state.station03Answer,
        station04Answers: state.station04Answers,
        station05Challenge: state.station05Challenge,
        participant: state.participant,
        certificateIssuedAt: state.certificateIssuedAt,
        certificateId: state.certificateId,
        highContrast: state.highContrast,
        textScale: state.textScale,
        prefersReducedMotion: state.prefersReducedMotion,
      }),
    }
  )
);
