"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { JuroBrain } from "./brain";

/** The flag's size: the official 10:6. */
const LENGTH = 0.72;
const HEIGHT = LENGTH * 0.6;
/** The pole above his hand: beside his head, or long enough for the flag to clear it and fly over it. */
const POLE = { beside: 1.12, overHead: 1.68, below: 0.16, r: 0.016 };
/** How quickly the flag swings over to the other side (per second). */
const SWING_RATE = 4;

/** The flag of Bangladesh to its official spec: circle centred at 45% of the length, radius one fifth of it. */
function flagTexture() {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [500, 300];
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#006A4E";
  c.fillRect(0, 0, 500, 300);
  c.fillStyle = "#F42A41";
  c.beginPath();
  c.arc(225, 150, 100, 0, Math.PI * 2);
  c.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Moves the cloth to where it is at time `t`. Outside React so the mesh can be changed every frame. */
function wave(cloth: THREE.Mesh, t: number) {
  const { position, color } = cloth.geometry.attributes as Record<string, THREE.BufferAttribute>;
  for (let i = 0; i < position.count; i++) {
    const k = position.getX(i) / LENGTH; // 0 at the pole, where the cloth is held, to 1 at its free end
    const phase = k * 7.5 - t * 4.2;
    position.setZ(i, Math.sin(phase) * 0.09 * LENGTH * k);
    const shade = 1 - 0.16 * k * (0.5 + 0.5 * Math.cos(phase));
    color.setXYZ(i, shade, shade, shade);
  }
  position.needsUpdate = true;
  color.needsUpdate = true;
}

/**
 * The flag Juro holds during the Victory Day event, waving in the wind. The origin is where his
 * hand grips the pole. Unlit, with faint shading in the folds, so it keeps its official colours.
 */
export function JuroFlag({ brain, still }: { brain: React.RefObject<JuroBrain>; still: boolean }) {
  const pole = useRef<THREE.Mesh>(null);
  const top = useRef<THREE.Group>(null);
  const over = useRef<number | null>(null); // 0 = beside his head, 1 = over it

  const cloth = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(LENGTH, HEIGHT, 28, 4);
    geometry.translate(LENGTH / 2, -HEIGHT / 2, 0); // hangs from its top corner at the pole
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
    const material = new THREE.MeshBasicMaterial({ map: flagTexture(), vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    return new THREE.Mesh(geometry, material);
  }, []);
  useEffect(
    () => () => {
      cloth.geometry.dispose();
      const material = cloth.material as THREE.MeshBasicMaterial;
      material.map?.dispose();
      material.dispose();
    },
    [cloth],
  );

  useFrame(({ clock }, delta) => {
    wave(cloth, still ? 0 : clock.elapsedTime);
    if (!pole.current || !top.current) return;
    const target = brain.current.flagOverHead ? 1 : 0;
    over.current = over.current === null || still ? target : over.current + (target - over.current) * (1 - Math.exp(-SWING_RATE * Math.min(delta, 0.05)));
    const above = POLE.beside + (POLE.overHead - POLE.beside) * over.current;
    pole.current.scale.y = above + POLE.below;
    pole.current.position.y = (above - POLE.below) / 2;
    top.current.position.y = above;
    // Round the pole to the other side, showing the flag's back, as a real one would.
    top.current.rotation.y = -Math.PI * over.current;
  });

  return (
    <group>
      <mesh ref={pole}>
        <cylinderGeometry args={[POLE.r, POLE.r, 1, 12]} />
        <meshStandardMaterial color="#d8d4cf" metalness={0.5} roughness={0.35} />
      </mesh>
      <group ref={top}>
        <mesh>
          <sphereGeometry args={[0.032, 16, 12]} />
          <meshStandardMaterial color="#f57c48" emissive="#f57c48" emissiveIntensity={0.6} />
        </mesh>
        <primitive object={cloth} position={[POLE.r, -0.05, 0]} />
      </group>
    </group>
  );
}
