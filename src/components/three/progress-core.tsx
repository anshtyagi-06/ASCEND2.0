"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SceneBoundary, webglAvailable } from "@/components/three/scene-boundary";
import { ProgressRing } from "@/components/ui";

export type CoreSlice = { label: string; percent: number; accent: string };

function Satellites({ slices }: { slices: CoreSlice[] }) {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    const total = Math.max(1, slices.length);
    return slices.map((slice, index) => {
      const angle = (index / total) * Math.PI * 2;
      const radius = 2.4 + (1 - slice.percent / 100) * 1.5;
      return {
        ...slice,
        position: [Math.cos(angle) * radius, (slice.percent / 100) * 1.6 - 0.5, Math.sin(angle) * radius] as [number, number, number],
        size: 0.07 + (slice.percent / 100) * 0.09,
      };
    });
  }, [slices]);

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.12;
  });

  return (
    <group ref={group}>
      {items.map((item) => (
        <group key={item.label} position={item.position}>
          <mesh>
            <octahedronGeometry args={[item.size, 0]} />
            <meshBasicMaterial color={item.accent} />
          </mesh>
          <mesh position={[0, -item.position[1] / 2, 0]}>
            <cylinderGeometry args={[0.003, 0.003, Math.abs(item.position[1]) + 0.4, 4]} />
            <meshBasicMaterial color={item.accent} transparent opacity={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Core({ percent, slices }: { percent: number; slices: CoreSlice[] }) {
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  const cage = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Group>(null);
  const energy = Math.max(0.04, percent / 100);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const { pointer } = state;
    if (group.current) {
      group.current.rotation.y += delta * (0.15 + energy * 0.5);
      group.current.rotation.x += (pointer.y * 0.35 - group.current.rotation.x) * Math.min(1, delta * 3);
      group.current.rotation.z += (pointer.x * 0.25 - group.current.rotation.z) * Math.min(1, delta * 2);
      group.current.position.y = Math.sin(t * 0.8) * 0.12;
    }
    if (inner.current) {
      inner.current.scale.setScalar(0.82 + energy * 0.35 + Math.sin(t * 2.2) * 0.02);
    }
    if (cage.current) {
      cage.current.rotation.y -= delta * 0.3;
      cage.current.rotation.x += delta * 0.12;
    }
    if (ring.current) {
      ring.current.rotation.z += delta * (0.25 + energy * 0.6);
    }
  });

  const glow = new THREE.Color(percent > 70 ? "#26D9FF" : percent > 35 ? "#4285FF" : "#8657FF");

  return (
    <group ref={group}>
      <ambientLight intensity={0.4} />
      <pointLight position={[4, 3, 4]} intensity={22 + energy * 20} color="#4285FF" />
      <pointLight position={[-4, -2, -3]} intensity={14} color="#C05BFF" />

      <mesh ref={inner}>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial
          color="#080c17"
          metalness={0.92}
          roughness={0.24}
          emissive={glow}
          emissiveIntensity={0.35 + energy * 1.5}
        />
      </mesh>

      <mesh ref={cage} scale={1.3}>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshBasicMaterial color={glow} wireframe transparent opacity={0.2 + energy * 0.4} />
      </mesh>

      <group ref={ring} rotation={[Math.PI / 2.2, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.9, 0.01, 8, 180, Math.PI * 2 * Math.max(0.06, percent / 100)]} />
          <meshBasicMaterial color="#26D9FF" transparent opacity={0.9} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh>
          <torusGeometry args={[1.9, 0.004, 6, 180]} />
          <meshBasicMaterial color="#4285FF" transparent opacity={0.22} />
        </mesh>
      </group>

      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.9, 2.915, 128]} />
        <meshBasicMaterial color="#8657FF" side={THREE.DoubleSide} transparent opacity={0.4} blending={THREE.AdditiveBlending} />
      </mesh>

      <Satellites slices={slices} />
    </group>
  );
}

export default function ProgressCore({
  percent,
  slices,
  height = 380,
}: {
  percent: number;
  slices: CoreSlice[];
  height?: number;
}) {
  const [ready, setReady] = useState(false);
  const [supported, setSupported] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setSupported(webglAvailable());
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <div className="anim-pulse-glow h-32 w-32 rounded-full border border-electric/40 bg-electric/10" />
      </div>
    );
  }

  if (!supported || reduced) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-6" style={{ minHeight: 260 }}>
        <ProgressRing value={percent} size={170} accent="#4285FF" label="overall" />
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
          {slices.slice(0, 8).map((slice) => (
            <div key={slice.label} className="glass-soft rounded-xl px-3 py-2">
              <p className="text-[0.62rem] uppercase tracking-[0.14em] text-muted">{slice.label}</p>
              <p className="mt-1 text-sm font-semibold" style={{ color: slice.accent }}>
                {slice.percent}%
              </p>
            </div>
          ))}
        </div>
        <p className="text-center text-[0.68rem] text-muted">
          {supported ? "3D scene paused — reduced motion preference is active." : "WebGL unavailable — rendering the data ring fallback."}
        </p>
      </div>
    );
  }

  return (
    <SceneBoundary
      fallback={
        <div className="flex items-center justify-center py-6" style={{ minHeight: 280 }}>
          <ProgressRing value={percent} size={170} accent="#4285FF" label="overall" />
        </div>
      }
    >
      <div style={{ height, width: "100%" }}>
        <Canvas dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }} camera={{ position: [0, 1.4, 7.2], fov: 46 }}>
          <fog attach="fog" args={["#05060b", 8, 18]} />
          <Core percent={percent} slices={slices} />
        </Canvas>
      </div>
    </SceneBoundary>
  );
}
