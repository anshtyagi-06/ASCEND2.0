"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function Dust({ count = 420 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.015;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.4;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial size={0.05} color="#5B8CFF" transparent opacity={0.42} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/** Lightweight ambient particle field used behind the whole application shell. */
export default function AmbientField() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(!reduce && window.innerWidth >= 900);
  }, []);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 opacity-70" aria-hidden>
      <Canvas dpr={[1, 1.2]} gl={{ antialias: false, alpha: true }} camera={{ position: [0, 0, 9], fov: 55 }} frameloop="always">
        <Dust />
      </Canvas>
    </div>
  );
}
