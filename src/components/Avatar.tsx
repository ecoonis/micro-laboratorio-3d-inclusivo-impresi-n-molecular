import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useLabStore } from '../stores/useLabStore';
import { STATIONS_META, StationId } from '../utils/scienceAndRubric';

const LAB_BOUND_X = 10.6;
const LAB_BOUND_Z = 9.6;
const MOVE_SPEED = 5.4;
const PROXIMITY_RADIUS = 2.65;

// Pre-allocated scratch vectors (zero per-frame GC)
const _nextPos = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();

function isTypingInFormControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

export const Avatar: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const keysPressed = useRef<Record<string, boolean>>({});
  const facingYaw = useRef<number>(Math.PI);
  const lastProximityId = useRef<StationId | null>(null);
  const lastStoreSyncTime = useRef<number>(0);

  const avatarPos = useLabStore((s) => s.avatarPos);
  const avatarTarget = useLabStore((s) => s.avatarTarget);
  const prefersReducedMotion = useLabStore((s) => s.prefersReducedMotion);
  const highContrast = useLabStore((s) => s.highContrast);

  const setAvatarPos = useLabStore((s) => s.setAvatarPos);
  const setAvatarTarget = useLabStore((s) => s.setAvatarTarget);
  const setEstacionCercana = useLabStore((s) => s.setEstacionCercana);
  const irAEstacion = useLabStore((s) => s.irAEstacion);

  const { camera, invalidate } = useThree();

  // Sync group position when store teleports avatar directly
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.set(avatarPos[0], 0, avatarPos[2]);
      // Face toward center (0,0,0) when teleported
      facingYaw.current = Math.atan2(-avatarPos[0], -avatarPos[2]);
      groupRef.current.rotation.y = facingYaw.current;
      invalidate();
    }
  }, [avatarPos, invalidate]);

  // Keyboard navigation: WASD + Arrow keys. Instant step mode when prefersReducedMotion is enabled!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingInFormControl(e.target)) return;

      const code = e.code;
      if (code === 'KeyE') {
        const nearby = useLabStore.getState().estacionCercana;
        if (nearby !== null) {
          irAEstacion(nearby, false);
        }
        return;
      }

      const isNavKey =
        code === 'KeyW' ||
        code === 'KeyS' ||
        code === 'KeyA' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight';

      if (!isNavKey) return;

      if (prefersReducedMotion) {
        // Instant discrete teleport step without continuous animation
        const step = 1.1;
        let dx = 0;
        let dz = 0;
        if (code === 'KeyW' || code === 'ArrowUp') dz -= step;
        if (code === 'KeyS' || code === 'ArrowDown') dz += step;
        if (code === 'KeyA' || code === 'ArrowLeft') dx -= step;
        if (code === 'KeyD' || code === 'ArrowRight') dx += step;

        const current = useLabStore.getState().avatarPos;
        const nx = THREE.MathUtils.clamp(current[0] + dx, -LAB_BOUND_X, LAB_BOUND_X);
        const nz = THREE.MathUtils.clamp(current[2] + dz, -LAB_BOUND_Z, LAB_BOUND_Z);
        // Prevent walking inside the central molecule pedestal (radius 2.0m)
        const distCenter = Math.hypot(nx, nz);
        if (distCenter < 2.15 && distCenter > 0.001) {
          const push = 2.15 / distCenter;
          setAvatarPos([Number((nx * push).toFixed(2)), 0, Number((nz * push).toFixed(2))]);
        } else {
          setAvatarPos([Number(nx.toFixed(2)), 0, Number(nz.toFixed(2))]);
        }
        setAvatarTarget(null);
        invalidate();
        return;
      }

      keysPressed.current[code] = true;
      setAvatarTarget(null);
      invalidate();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
    };

    const handleBlur = () => {
      keysPressed.current = {};
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [prefersReducedMotion, setAvatarPos, setAvatarTarget, irAEstacion, invalidate]);

  useFrame((state, rawDelta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(rawDelta, 0.1);
    _nextPos.copy(grp.position);

    let moved = false;
    const keys = keysPressed.current;
    const inputX =
      (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
      (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
    const inputZ =
      (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) -
      (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0);

    if (!prefersReducedMotion && (inputX !== 0 || inputZ !== 0)) {
      _moveDir.set(inputX, 0, inputZ).normalize();
      _nextPos.addScaledVector(_moveDir, MOVE_SPEED * dt);
      facingYaw.current = Math.atan2(_moveDir.x, _moveDir.z);
      moved = true;
    } else if (avatarTarget) {
      _targetVec.set(avatarTarget[0], 0, avatarTarget[2]);
      if (prefersReducedMotion) {
        // Instant teleport without animation
        _nextPos.copy(_targetVec);
        facingYaw.current = Math.atan2(-_nextPos.x, -_nextPos.z);
        setAvatarTarget(null);
        setAvatarPos([_nextPos.x, 0, _nextPos.z]);
        moved = true;
      } else {
        const dist = _nextPos.distanceTo(_targetVec);
        if (dist > 0.08) {
          _moveDir.subVectors(_targetVec, _nextPos).normalize();
          const step = Math.min(dist, MOVE_SPEED * 1.15 * dt);
          _nextPos.addScaledVector(_moveDir, step);
          facingYaw.current = Math.atan2(_moveDir.x, _moveDir.z);
          moved = true;
        } else {
          _nextPos.copy(_targetVec);
          facingYaw.current = Math.atan2(-_nextPos.x, -_nextPos.z);
          setAvatarTarget(null);
          setAvatarPos([Number(_nextPos.x.toFixed(2)), 0, Number(_nextPos.z.toFixed(2))]);
        }
      }
    }

    // Clamp to indoor lab bounds & avoid colliding with central molecular platform
    _nextPos.x = THREE.MathUtils.clamp(_nextPos.x, -LAB_BOUND_X, LAB_BOUND_X);
    _nextPos.z = THREE.MathUtils.clamp(_nextPos.z, -LAB_BOUND_Z, LAB_BOUND_Z);
    const centerDist = Math.hypot(_nextPos.x, _nextPos.z);
    if (centerDist < 2.15 && centerDist > 0.0001) {
      const scaleOut = 2.15 / centerDist;
      _nextPos.x *= scaleOut;
      _nextPos.z *= scaleOut;
    }

    grp.position.copy(_nextPos);
    if (prefersReducedMotion) {
      grp.rotation.y = facingYaw.current;
    } else {
      grp.rotation.y = THREE.MathUtils.damp(grp.rotation.y, facingYaw.current, 10, dt);
    }

    // Proximity check against the 9 station podiums
    let closestStation: StationId | null = null;
    let minDist = PROXIMITY_RADIUS;
    for (const st of STATIONS_META) {
      const d = Math.hypot(_nextPos.x - st.podiumPosition[0], _nextPos.z - st.podiumPosition[2]);
      if (d < minDist) {
        minDist = d;
        closestStation = st.id;
      }
    }

    if (closestStation !== lastProximityId.current) {
      lastProximityId.current = closestStation;
      setEstacionCercana(closestStation);
    }

    // Throttle store position sync during continuous WASD movement (<= 4Hz)
    const now = state.clock.elapsedTime;
    if (moved && now - lastStoreSyncTime.current > 0.3) {
      lastStoreSyncTime.current = now;
      setAvatarPos([Number(_nextPos.x.toFixed(2)), 0, Number(_nextPos.z.toFixed(2))]);
    }

    // Third-person camera inside the unobstructed Left 3D Viewport
    const camTargetX = THREE.MathUtils.clamp(_nextPos.x * 0.7, -9.5, 9.5);
    const camTargetZ = THREE.MathUtils.clamp(_nextPos.z + 6.8, -6.5, 13.8);
    _desiredCamPos.set(camTargetX, 4.6, camTargetZ);
    _desiredLookAt.set(_nextPos.x * 0.35, 1.75, _nextPos.z * 0.3 - 0.9);

    if (prefersReducedMotion) {
      camera.position.copy(_desiredCamPos);
      camera.lookAt(_desiredLookAt);
    } else {
      const alpha = 1 - Math.exp(-6.5 * dt);
      camera.position.lerp(_desiredCamPos, alpha);
      camera.lookAt(_desiredLookAt);
    }
  });

  const coatColor = highContrast ? '#38BDF8' : '#0284C7';
  const visorColor = highContrast ? '#FACC15' : '#0F172A';

  return (
    <group ref={groupRef} position={[avatarPos[0], 0, avatarPos[2]]}>
      {/* Contact shadow disc on floor (disjoint y = 0.015 to prevent Z-fighting) */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.48, 24]} />
        <meshBasicMaterial color="#0F172A" transparent opacity={0.35} depthWrite={false} />
      </mesh>

      {/* Navigation orientation ring */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.44, 0.52, 28]} />
        <meshBasicMaterial color={coatColor} side={THREE.DoubleSide} />
      </mesh>

      {/* Primary Silhouette: Lab Explorer Capsule Body (bottom-center grounded) */}
      <mesh position={[0, 0.68, 0]} castShadow>
        <capsuleGeometry args={[0.26, 0.58, 8, 16]} />
        <meshStandardMaterial color={coatColor} roughness={0.45} metalness={0.1} />
      </mesh>

      {/* Secondary Read: Head + Lab Collar */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.22, 20, 16]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.35} metalness={0.05} />
      </mesh>

      {/* Accent Detail 1: Directional Visor (+Z forward in local group) */}
      <mesh position={[0, 1.34, 0.17]}>
        <boxGeometry args={[0.28, 0.09, 0.1]} />
        <meshStandardMaterial color={visorColor} roughness={0.15} metalness={0.6} />
      </mesh>

      {/* Accent Detail 2: Rear Scientific Telemetry Pack */}
      <mesh position={[0, 0.76, -0.24]} castShadow>
        <boxGeometry args={[0.3, 0.38, 0.14]} />
        <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.25} />
      </mesh>

      {/* Subtle visual badge strictly in 3D z-layer */}
      <Html position={[0, 1.72, 0]} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
        <div className="avatar-tag" aria-hidden="true">
          Explorador
        </div>
      </Html>
    </group>
  );
};
