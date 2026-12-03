import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  METHANE_CONSTANTS,
  SlaOrientation,
  computeMethaneGeometry,
} from '../utils/scienceAndRubric';
import { useLabStore } from '../stores/useLabStore';

export interface MethaneModelProps {
  mode: 'clean' | 'intro' | 'fdm' | 'sla';
  introTech?: 'FDM' | 'SLA';
  position?: [number, number, number];
  scale?: number;
  fdmLayerMm?: number; // 0.1 - 0.3
  fdmOrientationDeg?: number; // 0 - 360
  slaLayerUm?: number; // 25 - 100
  slaOrientation?: SlaOrientation;
  layerBuildProgress?: number; // 0.05 - 1.0
  highContrast?: boolean;
  labelBadge?: string;
  showTooltips?: boolean;
}

interface BondTransform {
  id: string;
  midpoint: [number, number, number];
  quaternion: THREE.Quaternion;
  length: number;
  hydrogenPos: [number, number, number];
}

const UP_VEC = new THREE.Vector3(0, 1, 0);

export const MethaneModel: React.FC<MethaneModelProps> = ({
  mode,
  introTech = 'FDM',
  position = [0, 2.2, 0],
  scale = 1.15,
  fdmLayerMm = 0.2,
  fdmOrientationDeg = 0,
  slaLayerUm = 50,
  slaOrientation = '45',
  layerBuildProgress = 1,
  highContrast = false,
  labelBadge,
  showTooltips = true,
}) => {
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);
  const uvLightRef = useRef<THREE.PointLight>(null);
  const uvScanDiscRef = useRef<THREE.MeshBasicMaterial>(null);

  const geoData = useMemo(() => computeMethaneGeometry(scale), [scale]);

  const carbonRadius = METHANE_CONSTANTS.CARBON_RADIUS_A * scale * 0.72;
  const hydrogenRadius = METHANE_CONSTANTS.HYDROGEN_RADIUS_A * scale * 0.85;
  const bondRadius = 0.11 * scale;

  const minBuildY = -1.25 * scale;
  const maxBuildY = 1.48 * scale;
  const buildFrontY = THREE.MathUtils.lerp(minBuildY, maxBuildY, layerBuildProgress);

  // Horizontal world-space clipping plane so CH4 materializes bottom-to-top without squashing 109.5° angles
  const introClipPlanes = useMemo(() => {
    if (mode !== 'intro') return undefined;
    return [new THREE.Plane(new THREE.Vector3(0, -1, 0), position[1] + buildFrontY)];
  }, [mode, position, buildFrontY]);

  const bonds = useMemo<BondTransform[]>(() => {
    return geoData.hydrogenPositions.map((h, idx) => {
      const target = new THREE.Vector3(h.x, h.y, h.z);
      const len = target.length();
      const dir = target.clone().normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, dir);
      const mid = target.clone().multiplyScalar(0.5);
      return {
        id: `H${idx + 1}`,
        midpoint: [mid.x, mid.y, mid.z],
        quaternion: quat,
        length: len,
        hydrogenPos: [h.x, h.y, h.z],
      };
    });
  }, [geoData]);

  // R3F useFrame animation for Station 01 (bottom-to-top FDM #FF9500 / SLA #00D4FF + auto FDM->SLA cycle)
  useFrame((state, delta) => {
    if (mode !== 'intro') return;

    const lab = useLabStore.getState();
    if (lab.estacionActual === 1 && lab.introAnimMode !== 'idle' && !lab.prefersReducedMotion) {
      const stepDelta = Math.min(delta, 0.14) * 0.58;
      const next = lab.introLayerProgress + stepDelta;

      if (next >= 1) {
        if (lab.introAnimMode === 'cycle') {
          const nextTech = lab.introTechPreview === 'FDM' ? 'SLA' : 'FDM';
          lab.setIntroTechPreview(nextTech);
          lab.setIntroLayerProgress(0.05);
        } else {
          lab.setIntroLayerProgress(1);
          lab.setIntroAnimMode('idle');
        }
      } else {
        lab.setIntroLayerProgress(next);
      }
    }

    // UV laser glow modulation when SLA is active in Station 01
    if (introTech === 'SLA') {
      const pulse = 0.85 + 0.25 * Math.sin(state.clock.elapsedTime * 7);
      if (uvLightRef.current) {
        uvLightRef.current.intensity = 2.8 * pulse;
      }
      if (uvScanDiscRef.current) {
        uvScanDiscRef.current.opacity = 0.22 * pulse;
      }
    }
  });

  // Compute rotation Euler from mode
  const modelRotation = useMemo<[number, number, number]>(() => {
    if (mode === 'fdm') {
      const rad = THREE.MathUtils.degToRad(fdmOrientationDeg);
      return [rad * 0.7, rad * 0.35, rad];
    }
    if (mode === 'sla') {
      if (slaOrientation === 'vertical') return [0, 0, 0];
      if (slaOrientation === '45') return [THREE.MathUtils.degToRad(45), 0, THREE.MathUtils.degToRad(35)];
      return [THREE.MathUtils.degToRad(90), 0, 0];
    }
    return [0.18, 0.45, 0];
  }, [mode, fdmOrientationDeg, slaOrientation]);

  // Station 02 FDM layer rings & 0.5mm microchannel artifacts hugging the spherical Carbon contour
  const fdmSlices = useMemo(() => {
    if (mode !== 'fdm') return [];
    const normalizedStep = THREE.MathUtils.mapLinear(fdmLayerMm, 0.1, 0.3, 0.085, 0.18);
    const maxR = carbonRadius * 1.02;
    const slices: { y: number; radius: number; isMicrochannel: boolean }[] = [];
    let idx = 0;
    for (let y = -maxR * 0.92; y <= maxR * 0.92; y += normalizedStep) {
      const clampedRatio = Math.min(0.96, Math.abs(y) / maxR);
      const sphereContourR = Math.sqrt(Math.max(0.04, 1 - clampedRatio * clampedRatio)) * maxR;
      slices.push({
        y,
        radius: sphereContourR,
        isMicrochannel: idx % 2 === 1,
      });
      idx += 1;
    }
    return slices;
  }, [mode, fdmLayerMm, carbonRadius]);

  // Station 01 Intro bottom-to-top animated layer slices hugging the tetrahedral CH4 contour
  const introAnimatedLayers = useMemo(() => {
    if (mode !== 'intro') return [];
    const totalCount = introTech === 'SLA' ? 28 : 18;
    const stepY = (maxBuildY - minBuildY) / totalCount;

    const items: { y: number; radius: number; opacity: number }[] = [];
    for (let i = 0; i <= totalCount; i++) {
      const y = minBuildY + i * stepY;
      if (y > buildFrontY + 0.01) break;

      const normH = (y - minBuildY) / (maxBuildY - minBuildY); // 0..1
      const profileR =
        normH < 0.32
          ? THREE.MathUtils.lerp(1.06, 0.72, normH / 0.32) * scale
          : normH < 0.66
            ? THREE.MathUtils.lerp(0.72, 0.58, (normH - 0.32) / 0.34) * scale
            : THREE.MathUtils.lerp(0.52, 0.32, (normH - 0.66) / 0.34) * scale;

      // Progressive opacity: increases smoothly as layers solidify upward
      const layerAge = Math.max(0, (buildFrontY - y) / (maxBuildY - minBuildY));
      const progressiveAlpha = THREE.MathUtils.clamp(
        0.28 + layerAge * 0.45 + layerBuildProgress * 0.25,
        0.28,
        0.92
      );

      items.push({
        y,
        radius: profileR,
        opacity: Number(progressiveAlpha.toFixed(3)),
      });
    }
    return items;
  }, [mode, introTech, scale, minBuildY, maxBuildY, buildFrontY, layerBuildProgress]);

  // Procedural SLA fine slices & support structures (Station 03)
  const slaSupportPillars = useMemo(() => {
    if (mode !== 'sla') return [];
    if (slaOrientation === 'vertical') {
      return [
        [-0.55 * scale, 0],
        [0.55 * scale, 0],
        [0, 0.55 * scale],
      ];
    }
    if (slaOrientation === '45') {
      return [
        [-0.75 * scale, -0.45 * scale],
        [0.75 * scale, -0.45 * scale],
        [0, 0.75 * scale],
        [-0.35 * scale, 0.35 * scale],
        [0.35 * scale, -0.15 * scale],
      ];
    }
    return [
      [-1.05 * scale, -0.65 * scale],
      [-0.55 * scale, -0.85 * scale],
      [0, -0.95 * scale],
      [0.55 * scale, -0.85 * scale],
      [1.05 * scale, -0.65 * scale],
      [-0.85 * scale, 0.55 * scale],
      [-0.3 * scale, 0.85 * scale],
      [0.35 * scale, 0.85 * scale],
      [0.9 * scale, 0.55 * scale],
      [0, 0],
    ];
  }, [mode, slaOrientation, scale]);

  const carbonColor = highContrast ? '#94A3B8' : '#4B5563';
  const hydrogenColor = '#F8FAFC';
  const bondColor = highContrast ? '#E2E8F0' : '#CBD5E1';
  const artifactColor = highContrast ? '#FACC15' : '#F59E0B';
  const slaResinAccent = highContrast ? '#38BDF8' : '#0284C7';

  // Exact colors required for Station 01: FDM = #FF9500 (amber), SLA = #00D4FF (cyan UV)
  const introLayerHex = introTech === 'SLA' ? '#00D4FF' : '#FF9500';
  const introSolidAlpha =
    mode === 'intro' ? THREE.MathUtils.lerp(0.48, 1.0, layerBuildProgress) : 1.0;

  // Angle minimization visual cue for FDM 45°
  const fdmMicrochannelIntensity = useMemo(() => {
    const mod90 = ((fdmOrientationDeg % 90) + 90) % 90;
    const distFrom45 = Math.abs(mod90 - 45) / 45;
    return 0.35 + distFrom45 * 0.65;
  }, [fdmOrientationDeg]);

  return (
    <group position={position}>
      {/* Build platform base below molecule */}
      <group position={[0, -1.65 * scale, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[1.65 * scale, 1.8 * scale, 0.18 * scale, 32]} />
          <meshStandardMaterial color="#1E293B" roughness={0.65} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.1 * scale, 0]}>
          <cylinderGeometry args={[1.5 * scale, 1.5 * scale, 0.03 * scale, 32]} />
          <meshStandardMaterial
            color={
              mode === 'intro'
                ? introLayerHex
                : mode === 'sla'
                  ? '#0EA5E9'
                  : '#334155'
            }
            emissive={mode === 'intro' && introTech === 'SLA' ? '#00D4FF' : '#000000'}
            emissiveIntensity={mode === 'intro' && introTech === 'SLA' ? 0.55 : 0}
            roughness={0.25}
            metalness={0.5}
          />
        </mesh>
      </group>

      {/* SLA Support Pillars rising from build plate (Station 03) */}
      {mode === 'sla' &&
        slaSupportPillars.map(([sx, sz], idx) => (
          <group
            key={`sup-${idx}`}
            position={[sx, -1.02 * scale, sz]}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (showTooltips) {
                setHoveredPart(
                  `Soporte SLA (${slaOrientation}): estructura auxiliar que sostiene voladizos durante el curado UV. Al retirarse deja micro-marcas táctiles (>5 µm).`
                );
              }
            }}
            onPointerOut={() => setHoveredPart(null)}
          >
            <mesh>
              <cylinderGeometry args={[0.025 * scale, 0.048 * scale, 1.15 * scale, 8]} />
              <meshStandardMaterial color={slaResinAccent} roughness={0.3} metalness={0.1} />
            </mesh>
            <mesh position={[0, 0.6 * scale, 0]}>
              <coneGeometry args={[0.05 * scale, 0.14 * scale, 8]} />
              <meshStandardMaterial color={artifactColor} roughness={0.4} />
            </mesh>
          </group>
        ))}

      {/* Faint Ghost Preview of Unprinted Upper Volume in Station 01 */}
      {mode === 'intro' && layerBuildProgress < 0.98 && (
        <group rotation={modelRotation}>
          <mesh>
            <sphereGeometry args={[carbonRadius, 20, 16]} />
            <meshBasicMaterial color={introLayerHex} wireframe transparent opacity={0.12} />
          </mesh>
          {bonds.map((bond) => (
            <mesh key={`ghost-${bond.id}`} position={bond.hydrogenPos}>
              <sphereGeometry args={[hydrogenRadius, 16, 12]} />
              <meshBasicMaterial color={introLayerHex} wireframe transparent opacity={0.14} />
            </mesh>
          ))}
        </group>
      )}

      {/* True 109.5° Tetrahedral CH4 Assembly (Clipped cleanly from bottom to top in Station 01) */}
      <group rotation={modelRotation}>
        {/* Central Carbon Atom (C = 0.77 Å, gray) */}
        <mesh
          castShadow
          onPointerOver={(e) => {
            e.stopPropagation();
            if (showTooltips) {
              setHoveredPart(
                'Átomo central de Carbono (C): color gris, radio covalente 0.77 Å, centro de simetría tetraédrica (109.5°).'
              );
            }
          }}
          onPointerOut={() => setHoveredPart(null)}
        >
          <sphereGeometry args={[carbonRadius, 32, 24]} />
          <meshStandardMaterial
            color={carbonColor}
            emissive={mode === 'intro' ? introLayerHex : '#000000'}
            emissiveIntensity={mode === 'intro' ? (introTech === 'SLA' ? 0.32 : 0.18) : 0}
            roughness={mode === 'sla' || (mode === 'intro' && introTech === 'SLA') ? 0.18 : 0.52}
            metalness={0.15}
            transparent={mode === 'intro'}
            opacity={introSolidAlpha}
            clippingPlanes={introClipPlanes}
          />
        </mesh>

        {/* 4 C-H Covalent Bonds (1.09 Å) & 4 Hydrogen Atoms (H = 0.37 Å, white) */}
        {bonds.map((bond, index) => (
          <React.Fragment key={bond.id}>
            <mesh
              position={bond.midpoint}
              quaternion={bond.quaternion}
              castShadow
              onPointerOver={(e) => {
                e.stopPropagation();
                if (showTooltips) {
                  setHoveredPart(
                    `Enlace covalente C–${bond.id}: longitud 1.09 Å, ángulo H–C–H exacto de 109.5°.`
                  );
                }
              }}
              onPointerOut={() => setHoveredPart(null)}
            >
              <cylinderGeometry args={[bondRadius, bondRadius, bond.length, 20]} />
              <meshStandardMaterial
                color={bondColor}
                emissive={mode === 'intro' && introTech === 'SLA' ? '#00D4FF' : '#000000'}
                emissiveIntensity={mode === 'intro' && introTech === 'SLA' ? 0.24 : 0}
                roughness={mode === 'sla' ? 0.22 : 0.58}
                metalness={0.1}
                transparent={mode === 'intro'}
                opacity={introSolidAlpha}
                clippingPlanes={introClipPlanes}
              />
            </mesh>

            <mesh
              position={bond.hydrogenPos}
              castShadow
              onPointerOver={(e) => {
                e.stopPropagation();
                if (showTooltips) {
                  setHoveredPart(
                    `Átomo de Hidrógeno (${bond.id}, #${index + 1}): color blanco, radio 0.37 Å, vértice tetraédrico.`
                  );
                }
              }}
              onPointerOut={() => setHoveredPart(null)}
            >
              <sphereGeometry args={[hydrogenRadius, 28, 20]} />
              <meshStandardMaterial
                color={hydrogenColor}
                emissive={mode === 'intro' ? introLayerHex : '#000000'}
                emissiveIntensity={mode === 'intro' ? (introTech === 'SLA' ? 0.38 : 0.16) : 0}
                roughness={mode === 'sla' ? 0.16 : 0.48}
                metalness={0.05}
                transparent={mode === 'intro'}
                opacity={introSolidAlpha}
                clippingPlanes={introClipPlanes}
              />
            </mesh>
          </React.Fragment>
        ))}
      </group>

      {/* Station 01 Animated Layer Contours (FDM Amber #FF9500 vs SLA Cyan UV #00D4FF) */}
      {mode === 'intro' && (
        <group>
          {introAnimatedLayers.map((layer, idx) => (
            <mesh
              key={`intro-layer-${idx}`}
              position={[0, layer.y, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry
                args={[
                  layer.radius,
                  introTech === 'SLA' ? 0.015 * scale : 0.028 * scale,
                  8,
                  36,
                ]}
              />
              <meshStandardMaterial
                color={introLayerHex}
                emissive={introLayerHex}
                emissiveIntensity={introTech === 'SLA' ? 1.35 : 0.42}
                roughness={introTech === 'SLA' ? 0.14 : 0.42}
                transparent
                opacity={layer.opacity}
              />
            </mesh>
          ))}

          {/* Sleek Active Print Ring / UV Laser Scan Halo (Never occludes the molecule!) */}
          <group position={[0, buildFrontY, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.02 * scale, 1.18 * scale, 44]} />
              <meshBasicMaterial
                color={introLayerHex}
                side={THREE.DoubleSide}
                transparent
                opacity={layerBuildProgress < 0.99 ? 0.9 : 0.35}
              />
            </mesh>

            {introTech === 'SLA' && (
              <>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                  <circleGeometry args={[1.12 * scale, 40]} />
                  <meshBasicMaterial
                    ref={uvScanDiscRef}
                    color="#00D4FF"
                    side={THREE.DoubleSide}
                    transparent
                    opacity={0.22}
                    depthWrite={false}
                  />
                </mesh>
                <pointLight
                  ref={uvLightRef}
                  color="#00D4FF"
                  intensity={2.8}
                  distance={5.2}
                  decay={2}
                />
              </>
            )}
          </group>
        </group>
      )}

      {/* Station 02 FDM Layer Contours & 0.5mm Microchannel Artifacts */}
      {mode === 'fdm' &&
        fdmSlices.map((slice, idx) => (
          <mesh
            key={`slice-${idx}`}
            position={[0, slice.y, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (showTooltips && slice.isMicrochannel) {
                setHoveredPart(
                  `Microcanal FDM (0.5 mm / espesor capa ${fdmLayerMm.toFixed(2)} mm): ARTEFACTO de extrusión entre capas, NO parte de la molécula CH4.`
                );
              }
            }}
            onPointerOut={() => setHoveredPart(null)}
          >
            <torusGeometry
              args={[
                slice.radius,
                slice.isMicrochannel ? 0.022 * fdmMicrochannelIntensity : 0.01,
                8,
                32,
              ]}
            />
            <meshStandardMaterial
              color={slice.isMicrochannel ? artifactColor : '#94A3B8'}
              roughness={0.4}
              transparent
              opacity={slice.isMicrochannel ? 0.85 : 0.45}
            />
          </mesh>
        ))}

      {/* Station 03 SLA Staircase effect indicator on horizontal / high-layer surfaces */}
      {mode === 'sla' && (
        <group position={[0, 0.55 * scale, 0]}>
          {[0, 1, 2, 3].map((stepIdx) => {
            const stepScale = THREE.MathUtils.mapLinear(slaLayerUm, 25, 100, 0.008, 0.024);
            const stairBoost = slaOrientation === 'horizontal' ? 1.65 : slaOrientation === '45' ? 0.75 : 1.0;
            return (
              <mesh
                key={`sla-stair-${stepIdx}`}
                position={[0, stepIdx * 0.09 * scale, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  if (showTooltips) {
                    setHoveredPart(
                      `Capas SLA (${slaLayerUm} µm): en orientación ${slaOrientation} aparece efecto escalera; el tacto humano percibe desde 1–5 µm.`
                    );
                  }
                }}
                onPointerOut={() => setHoveredPart(null)}
              >
                <torusGeometry
                  args={[(0.48 - stepIdx * 0.1) * scale, stepScale * stairBoost, 8, 32]}
                />
                <meshStandardMaterial color={slaResinAccent} roughness={0.2} transparent opacity={0.75} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Optional Floating Pedestal Label */}
      {labelBadge && (
        <Html
          position={[0, -1.98 * scale, 0]}
          center
          zIndexRange={[5, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="scene-pedestal-label">{labelBadge}</div>
        </Html>
      )}

      {/* Accessible 3D Tooltip on Hover */}
      {showTooltips && hoveredPart && (
        <Html
          position={[0, 1.75 * scale, 0]}
          center
          zIndexRange={[8, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div role="tooltip" className="scene-3d-tooltip">
            {hoveredPart}
          </div>
        </Html>
      )}
    </group>
  );
};
