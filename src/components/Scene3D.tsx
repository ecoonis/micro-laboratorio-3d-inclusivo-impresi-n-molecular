import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Canvas, ThreeEvent, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useLabStore } from '../stores/useLabStore';
import { STATIONS_META, StationId } from '../utils/scienceAndRubric';
import { isSoftwareGl, scheduleAfterDraw } from '../utils/webglGuard';
import { Avatar } from './Avatar';
import { MethaneModel } from './MethaneModel';

/**
 * Configures ACESFilmicToneMapping and RoomEnvironment PBR studio reflections once.
 */
const StudioEnvironmentSetup: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    gl.localClippingEnabled = true;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.08;

    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    return () => {
      envTex.dispose();
    };
  }, [gl, scene]);

  return null;
};

/**
 * Resets camera position cleanly when switching between Lobby and dedicated Micro-scenarios.
 */
const MicroScenarioCameraRig: React.FC<{
  vistaModo: 'microescenario' | 'lobby';
  estacionActual: StationId;
}> = ({ vistaModo, estacionActual }) => {
  const { camera, invalidate } = useThree();

  useEffect(() => {
    if (vistaModo === 'microescenario') {
      if (estacionActual === 4) {
        camera.position.set(0, 3.1, 6.8);
      } else {
        camera.position.set(0, 3.0, 5.4);
      }
      camera.lookAt(0, 1.9, 0);
      invalidate();
    }
  }, [vistaModo, estacionActual, camera, invalidate]);

  return null;
};

/**
 * Software-WebGL safe frame pacer + Intro Layer animation driver.
 */
const LabLoopController: React.FC = () => {
  const { gl, invalidate } = useThree();
  const avatarTarget = useLabStore((s) => s.avatarTarget);
  const estacionActual = useLabStore((s) => s.estacionActual);
  const vistaModo = useLabStore((s) => s.vistaModo);
  const introAnimMode = useLabStore((s) => s.introAnimMode);
  const prefersReducedMotion = useLabStore((s) => s.prefersReducedMotion);

  const fdmLayerMm = useLabStore((s) => s.fdmLayerMm);
  const fdmOrientationDeg = useLabStore((s) => s.fdmOrientationDeg);
  const slaLayerUm = useLabStore((s) => s.slaLayerUm);
  const slaOrientation = useLabStore((s) => s.slaOrientation);
  const introTechPreview = useLabStore((s) => s.introTechPreview);
  const introLayerProgress = useLabStore((s) => s.introLayerProgress);
  const highContrast = useLabStore((s) => s.highContrast);

  useEffect(() => {
    invalidate();
  }, [
    estacionActual,
    vistaModo,
    avatarTarget,
    fdmLayerMm,
    fdmOrientationDeg,
    slaLayerUm,
    slaOrientation,
    introTechPreview,
    introLayerProgress,
    introAnimMode,
    highContrast,
    prefersReducedMotion,
    invalidate,
  ]);

  useEffect(() => {
    if (!isSoftwareGl) return;
    const needsLoop =
      !prefersReducedMotion &&
      ((vistaModo === 'lobby' && avatarTarget !== null) ||
        (estacionActual === 1 && introAnimMode !== 'idle'));
    if (!needsLoop) return;

    let cancelNext: (() => void) | null = null;
    let active = true;

    const step = () => {
      if (!active) return;
      invalidate();
      cancelNext = scheduleAfterDraw(gl, step);
    };

    cancelNext = scheduleAfterDraw(gl, step);
    return () => {
      active = false;
      if (cancelNext) cancelNext();
    };
  }, [
    gl,
    invalidate,
    vistaModo,
    avatarTarget,
    estacionActual,
    introAnimMode,
    prefersReducedMotion,
  ]);

  return null;
};

function useLabFloorTexture(highContrast: boolean): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = highContrast ? '#0F172A' : '#E2E8F0';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = highContrast ? '#334155' : '#CBD5E1';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, 256, 256);
      ctx.strokeStyle = highContrast ? '#1E293B' : '#DAE3ED';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(128, 0);
      ctx.lineTo(128, 256);
      ctx.moveTo(0, 128);
      ctx.lineTo(256, 128);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 11);
    return tex;
  }, [highContrast]);
}

interface StationPodiumProps {
  id: StationId;
  code: string;
  shortTitle: string;
  description: string;
  position: [number, number, number];
  isActive: boolean;
  isNearby: boolean;
  isCompleted: boolean;
  highContrast: boolean;
  onEnter: (id: StationId) => void;
}

const StationPodium: React.FC<StationPodiumProps> = ({
  id,
  code,
  shortTitle,
  description,
  position,
  isActive,
  isNearby,
  isCompleted,
  highContrast,
  onEnter,
}) => {
  const [hovered, setHovered] = useState(false);

  const accentColor = isNearby || isActive
    ? highContrast
      ? '#FACC15'
      : '#0284C7'
    : isCompleted
      ? '#059669'
      : '#64748B';

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onEnter(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Portal floor ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.98, 1.18, 32]} />
        <meshBasicMaterial color={accentColor} side={THREE.DoubleSide} />
      </mesh>

      {/* Portal Arch / Capsule Pillars so each station feels like an entry booth */}
      <mesh position={[-0.78, 1.15, -0.25]} castShadow>
        <boxGeometry args={[0.14, 2.3, 0.14]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.78, 1.15, -0.25]} castShadow>
        <boxGeometry args={[0.14, 2.3, 0.14]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.25, -0.25]}>
        <boxGeometry args={[1.72, 0.16, 0.18]} />
        <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.45} />
      </mesh>

      {/* Podium Console */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.6, 0.9, 24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.68} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.96, 0]} rotation={[0.3, 0, 0]} castShadow>
        <boxGeometry args={[0.74, 0.12, 0.52]} />
        <meshStandardMaterial color={accentColor} roughness={0.28} metalness={0.4} />
      </mesh>

      <Html position={[0, 2.58, -0.25]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`podium-badge ${isActive || isNearby ? 'podium-badge-active' : ''}`}>
          <span className="podium-code">{code}</span>
          <span>{shortTitle}</span>
          {isCompleted && <span aria-label="Completada">✓</span>}
        </div>
      </Html>

      {hovered && (
        <Html position={[0, 3.1, 0]} center zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
          <div role="tooltip" className="scene-3d-tooltip">
            <strong>Cabina {code} · {shortTitle}:</strong> {description} (Clic para entrar al micro-escenario)
          </div>
        </Html>
      )}
    </group>
  );
};

/**
 * Static Explorer Avatar standing beside the bench inside an isolated Micro-scenario.
 */
const BenchObserverAvatar: React.FC<{ highContrast: boolean; position?: [number, number, number] }> = ({
  highContrast,
  position = [-2.85, 0, -0.65],
}) => {
  const coatColor = highContrast ? '#38BDF8' : '#0284C7';
  const visorColor = highContrast ? '#FACC15' : '#0F172A';
  return (
    <group position={position} rotation={[0, 0.85, 0]}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 24]} />
        <meshBasicMaterial color="#0F172A" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow>
        <capsuleGeometry args={[0.25, 0.56, 8, 16]} />
        <meshStandardMaterial color={coatColor} roughness={0.45} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.3, 0]} castShadow>
        <sphereGeometry args={[0.21, 20, 16]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.32, 0.16]}>
        <boxGeometry args={[0.26, 0.08, 0.1]} />
        <meshStandardMaterial color={visorColor} roughness={0.15} metalness={0.6} />
      </mesh>
    </group>
  );
};

/**
 * Isolated, distraction-free 3D Micro-scenario tailored to the active station!
 */
const DedicatedMicroScenario: React.FC<{ stationId: StationId }> = ({ stationId }) => {
  const highContrast = useLabStore((s) => s.highContrast);
  const introTechPreview = useLabStore((s) => s.introTechPreview);
  const introLayerProgress = useLabStore((s) => s.introLayerProgress);
  const fdmLayerMm = useLabStore((s) => s.fdmLayerMm);
  const fdmOrientationDeg = useLabStore((s) => s.fdmOrientationDeg);
  const slaLayerUm = useLabStore((s) => s.slaLayerUm);
  const slaOrientation = useLabStore((s) => s.slaOrientation);

  const accent = highContrast ? '#FACC15' : '#0284C7';

  return (
    <group>
      {/* Dedicated Lab Workbench Pedestal */}
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.85, 0.32, 48]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.38, 2.52, 48]} />
        <meshBasicMaterial color={accent} side={THREE.DoubleSide} />
      </mesh>

      <BenchObserverAvatar
        highContrast={highContrast}
        position={stationId === 4 ? [-3.4, 0, -0.9] : [-2.85, 0, -0.7]}
      />

      {/* Station 01: Additive Layer Chamber */}
      {stationId === 1 && (
        <group>
          {/* 4 Glass Chamber Corner Posts */}
          {[
            [-1.55, -1.55],
            [1.55, -1.55],
            [-1.55, 1.55],
            [1.55, 1.55],
          ].map(([cx, cz], i) => (
            <mesh key={`ch1-${i}`} position={[cx, 2.1, cz]}>
              <cylinderGeometry args={[0.05, 0.05, 3.6, 12]} />
              <meshStandardMaterial color="#64748B" roughness={0.3} metalness={0.7} />
            </mesh>
          ))}
          <MethaneModel
            mode="intro"
            introTech={introTechPreview}
            position={[0, 2.25, 0]}
            scale={1.12}
            fdmLayerMm={0.2}
            layerBuildProgress={introLayerProgress}
            highContrast={highContrast}
            labelBadge={`Simulación ${introTechPreview} (${introTechPreview === 'SLA' ? 'UV #00D4FF' : 'Extrusión #FF9500'}) · ${Math.round(introLayerProgress * 100)}%`}
          />
        </group>
      )}

      {/* Station 02: Dedicated FDM Extrusion Printer Gantry */}
      {stationId === 2 && (
        <group>
          {/* Gantry Columns & Top X-Bridge */}
          <mesh position={[-1.75, 2.2, 0]} castShadow>
            <boxGeometry args={[0.14, 3.8, 0.18]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.65} />
          </mesh>
          <mesh position={[1.75, 2.2, 0]} castShadow>
            <boxGeometry args={[0.14, 3.8, 0.18]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.65} />
          </mesh>
          <mesh position={[0, 4.05, 0]} castShadow>
            <boxGeometry args={[3.7, 0.16, 0.22]} />
            <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.7} />
          </mesh>
          {/* Extruder Carriage & Brass Nozzle */}
          <mesh position={[0, 3.82, 0]}>
            <boxGeometry args={[0.42, 0.34, 0.34]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0, 3.58, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.09, 0.2, 16]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.25} metalness={0.85} />
          </mesh>

          <MethaneModel
            mode="fdm"
            position={[0, 2.2, 0]}
            scale={1.12}
            fdmLayerMm={fdmLayerMm}
            fdmOrientationDeg={fdmOrientationDeg}
            highContrast={highContrast}
            labelBadge={`Cabina FDM · Capa ${fdmLayerMm.toFixed(2)} mm · ${fdmOrientationDeg}°`}
          />
        </group>
      )}

      {/* Station 03: Dedicated SLA UV Photopolymer Resin Vat */}
      {stationId === 3 && (
        <group>
          {/* Translucent Resin Tank */}
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[1.95, 1.9, 0.44, 36]} />
            <meshStandardMaterial
              color="#0284C7"
              roughness={0.18}
              metalness={0.1}
              transparent
              opacity={0.42}
            />
          </mesh>
          {/* Rear Z-Axis Elevator Tower */}
          <mesh position={[0, 2.35, -1.85]} castShadow>
            <boxGeometry args={[0.32, 4.1, 0.28]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.55} />
          </mesh>
          <mesh position={[0, 4.15, -0.9]} castShadow>
            <boxGeometry args={[0.28, 0.14, 2.0]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.5} />
          </mesh>

          <MethaneModel
            mode="sla"
            position={[0, 2.25, 0]}
            scale={1.12}
            slaLayerUm={slaLayerUm}
            slaOrientation={slaOrientation}
            highContrast={highContrast}
            labelBadge={`Cabina SLA UV · ${slaLayerUm} µm · Orientación ${slaOrientation}`}
          />
        </group>
      )}

      {/* Station 04: Dual Side-by-Side Comparison Bench */}
      {stationId === 4 && (
        <group>
          <mesh position={[0, 0.36, 0]} receiveShadow>
            <boxGeometry args={[5.4, 0.12, 2.8]} />
            <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.25} />
          </mesh>
          <MethaneModel
            mode="fdm"
            position={[-1.65, 2.15, 0]}
            scale={0.92}
            fdmLayerMm={0.25}
            fdmOrientationDeg={0}
            highContrast={highContrast}
            labelBadge="FDM · 0.1–0.3 mm (Microcanales 0.5 mm)"
          />
          <MethaneModel
            mode="sla"
            position={[1.65, 2.15, 0]}
            scale={0.92}
            slaLayerUm={50}
            slaOrientation="45"
            highContrast={highContrast}
            labelBadge="SLA · 25–100 µm (Curado UV)"
          />
        </group>
      )}

      {/* Station 05: Inclusive Tactile & Braille Prototyping Table */}
      {stationId === 5 && (
        <group>
          {/* Ergonomic Tactile Inspection Base + Raised Braille Reference Dots */}
          <mesh position={[0, 0.4, 0]} receiveShadow>
            <boxGeometry args={[3.2, 0.14, 2.6]} />
            <meshStandardMaterial color="#0F172A" roughness={0.7} metalness={0.15} />
          </mesh>
          {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((bx, idx) => (
            <mesh key={`braille-${idx}`} position={[bx, 0.5, 1.05]}>
              <sphereGeometry args={[0.045, 12, 12]} />
              <meshStandardMaterial color={accent} roughness={0.3} />
            </mesh>
          ))}
          <MethaneModel
            mode="sla"
            position={[0, 2.25, 0]}
            scale={1.15}
            slaLayerUm={25}
            slaOrientation="45"
            highContrast={highContrast}
            labelBadge="Prototipo Táctil CH4 · Umbral humano 1–5 µm"
          />
        </group>
      )}

      {/* Stations 00, 06, 07, 08: Clean Showcase Stage */}
      {(stationId === 0 || stationId >= 6) && (
        <MethaneModel
          mode="clean"
          position={[0, 2.25, 0]}
          scale={1.15}
          highContrast={highContrast}
          labelBadge="Modelo Molecular CH4 · 109.5°"
        />
      )}

      {/* Interactive 360° OrbitControls exclusive to isolated Micro-scenarios */}
      <OrbitControls
        makeDefault
        target={[0, 1.9, 0]}
        enablePan={false}
        enableDamping={!isSoftwareGl}
        minDistance={2.8}
        maxDistance={10.5}
        maxPolarAngle={Math.PI / 2 - 0.04}
      />
    </group>
  );
};

const LabInterior: React.FC = () => {
  const estacionActual = useLabStore((s) => s.estacionActual);
  const vistaModo = useLabStore((s) => s.vistaModo);
  const estacionCercana = useLabStore((s) => s.estacionCercana);
  const estacionesCompletadas = useLabStore((s) => s.estacionesCompletadas);
  const highContrast = useLabStore((s) => s.highContrast);
  const prefersReducedMotion = useLabStore((s) => s.prefersReducedMotion);

  const setAvatarPos = useLabStore((s) => s.setAvatarPos);
  const setAvatarTarget = useLabStore((s) => s.setAvatarTarget);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const floorTex = useLabFloorTexture(highContrast);

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    if (vistaModo !== 'lobby') return;
    e.stopPropagation();
    const pt = e.point;
    const tx = THREE.MathUtils.clamp(pt.x, -10.4, 10.4);
    const tz = THREE.MathUtils.clamp(pt.z, -9.4, 9.4);
    if (prefersReducedMotion) {
      setAvatarPos([Number(tx.toFixed(2)), 0, Number(tz.toFixed(2))]);
      setAvatarTarget(null);
    } else {
      setAvatarTarget([Number(tx.toFixed(2)), 0, Number(tz.toFixed(2))], 'walk');
    }
  };

  const wallColor = highContrast ? '#0F172A' : '#F1F5F9';
  const beamColor = highContrast ? '#334155' : '#CBD5E1';
  const bgFogColor = highContrast ? '#090D16' : '#E2E8F0';

  return (
    <>
      <color attach="background" args={[bgFogColor]} />
      <fog attach="fog" args={[bgFogColor, 18, 42]} />

      <StudioEnvironmentSetup />
      <MicroScenarioCameraRig vistaModo={vistaModo} estacionActual={estacionActual} />
      <LabLoopController />

      {/* Warm Key Light + Cool Hemisphere Fill */}
      <hemisphereLight
        args={[highContrast ? '#BAE6FD' : '#E0F2FE', highContrast ? '#1E293B' : '#94A3B8', 0.85]}
      />
      <directionalLight
        position={[9, 14, 8]}
        intensity={1.35}
        color="#FFFBEB"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-8, 6, -9]} intensity={0.45} color="#BAE6FD" />

      {/* Laboratory Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onClick={handleFloorClick}
      >
        <planeGeometry args={[24, 22]} />
        <meshStandardMaterial map={floorTex} color="#FFFFFF" roughness={0.78} metalness={0.08} />
      </mesh>

      {/* Architectural Walls & Observation Windows */}
      <group>
        <mesh position={[0, 3.2, -11]} receiveShadow>
          <boxGeometry args={[24.4, 6.4, 0.4]} />
          <meshStandardMaterial color={wallColor} roughness={0.85} metalness={0.05} />
        </mesh>
        <mesh position={[-12, 3.2, 0]} receiveShadow>
          <boxGeometry args={[0.4, 6.4, 22]} />
          <meshStandardMaterial color={wallColor} roughness={0.85} metalness={0.05} />
        </mesh>
        <mesh position={[12, 3.2, 0]} receiveShadow>
          <boxGeometry args={[0.4, 6.4, 22]} />
          <meshStandardMaterial color={wallColor} roughness={0.85} metalness={0.05} />
        </mesh>
        {[-9, -3, 3, 9].map((xPos) => (
          <mesh key={`col-b-${xPos}`} position={[xPos, 3.2, -10.75]}>
            <boxGeometry args={[0.45, 6.4, 0.35]} />
            <meshStandardMaterial color={beamColor} roughness={0.6} metalness={0.2} />
          </mesh>
        ))}
        {[-6, 0, 6].map((wx) => (
          <group key={`win-${wx}`} position={[wx, 3.8, -10.76]}>
            <mesh>
              <boxGeometry args={[4.4, 2.1, 0.08]} />
              <meshStandardMaterial
                color={highContrast ? '#1E293B' : '#BAE6FD'}
                roughness={0.2}
                metalness={0.35}
              />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[4.55, 0.1, 0.06]} />
              <meshStandardMaterial color={beamColor} roughness={0.5} metalness={0.3} />
            </mesh>
          </group>
        ))}
      </group>

      {vistaModo === 'lobby' ? (
        /* MODE A: General 3D Lobby with Navigable Avatar & 9 Station Booths (NO accidental auto-switching!) */
        <>
          <group position={[0, 0, 0]}>
            <mesh position={[0, 0.14, 0]} receiveShadow>
              <cylinderGeometry args={[2.0, 2.25, 0.28, 40]} />
              <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.25} />
            </mesh>
            <MethaneModel
              mode="clean"
              position={[0, 2.65, 0]}
              scale={1.08}
              highContrast={highContrast}
              labelBadge="Vestíbulo Central · CH4 (109.5°)"
            />
          </group>

          {STATIONS_META.map((st) => (
            <StationPodium
              key={st.id}
              id={st.id}
              code={st.code}
              shortTitle={st.shortTitle}
              description={st.description}
              position={st.podiumPosition}
              isActive={estacionActual === st.id}
              isNearby={estacionCercana === st.id}
              isCompleted={estacionesCompletadas.includes(st.id)}
              highContrast={highContrast}
              onEnter={(id) => irAEstacion(id, true)}
            />
          ))}

          <Avatar />
        </>
      ) : (
        /* MODE B: Isolated, clean 3D Micro-scenario for the active station! */
        <DedicatedMicroScenario stationId={estacionActual} />
      )}
    </>
  );
};

export const Scene3D: React.FC = () => {
  const prefersReducedMotion = useLabStore((s) => s.prefersReducedMotion);
  const vistaModo = useLabStore((s) => s.vistaModo);
  const estacionActual = useLabStore((s) => s.estacionActual);
  const estacionCercana = useLabStore((s) => s.estacionCercana);
  const setVistaModo = useLabStore((s) => s.setVistaModo);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const [webglError, setWebglError] = useState(false);

  const currentMeta = STATIONS_META[estacionActual];
  const nearbyMeta = estacionCercana !== null ? STATIONS_META[estacionCercana] : null;

  if (webglError) {
    return (
      <div className="webgl-fallback" role="region" aria-label="Vista alternativa del laboratorio 3D">
        <div className="webgl-fallback-card">
          <h2>Modo Descriptivo Estructurado (Alternativa WebGL)</h2>
          <p>
            Laboratorio de fabricación aditiva con molécula central de metano (CH4) tetraédrica:
            ángulo H–C–H de 109.5°, carbono central gris (radio 0.77 Å), 4 hidrógenos blancos
            (radio 0.37 Å) y enlaces C–H de 1.09 Å. Utiliza el panel derecho para completar las
            actividades de cada estación.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="scene-canvas-wrapper"
      data-testid="lab-3d-viewport"
      aria-label="Visor 3D interactivo del microlaboratorio"
    >
      {/* Top-Left Contextual 3D Mode Bar inside the 3D Viewport */}
      <div className="viewport-overlay-bar">
        {vistaModo === 'microescenario' ? (
          <>
            <span className="viewport-mode-label">
              <strong>Micro-escenario {currentMeta.code}: {currentMeta.shortTitle}</strong> · Arrastra con el ratón para rotar 360° y usa la rueda para acercar
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setVistaModo('lobby')}
            >
              Salir al Lobby 3D (Avatar)
            </button>
          </>
        ) : (
          <>
            <span className="viewport-mode-label">
              <strong>Lobby General 3D</strong> · Camina libremente con WASD / clic en el suelo sin perder tu actividad derecha
            </span>
            {estacionActual > 0 && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setVistaModo('microescenario')}
              >
                Entrar a Micro-escenario {currentMeta.code}
              </button>
            )}
          </>
        )}
      </div>

      {/* Explicit Confirmation Prompt when Avatar approaches a Station Booth in Lobby (Zero accidental auto-switching!) */}
      {vistaModo === 'lobby' && nearbyMeta && nearbyMeta.id !== estacionActual && (
        <div className="viewport-portal-prompt" role="region" aria-label="Cabina cercana disponible">
          <span>
            Estás frente a <strong>Cabina {nearbyMeta.code}: {nearbyMeta.shortTitle}</strong>
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => irAEstacion(nearbyMeta.id, false)}
          >
            Entrar a Micro-escenario {nearbyMeta.code} (o tecla E)
          </button>
        </div>
      )}

      <Canvas
        frameloop={isSoftwareGl || prefersReducedMotion ? 'demand' : 'always'}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        shadows={!isSoftwareGl}
        camera={{ position: [0, 4.6, 12.8], fov: 48, near: 0.1, far: 80 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
        }}
        onCreated={({ gl }) => {
          const canvasEl = gl.domElement;
          canvasEl.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setWebglError(true);
          });
          canvasEl.addEventListener('webglcontextrestored', () => {
            setWebglError(false);
          });
        }}
      >
        <LabInterior />
      </Canvas>
    </div>
  );
};
