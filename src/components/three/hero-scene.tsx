"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function useParallax() {
  const target = useRef({ x: 0, y: 0 });
  if (typeof window !== "undefined") {
    // pointer target is updated by the listener installed in the parent canvas via useFrame state.pointer
  }
  return target;
}

function ParticleField({ count = 1500, radius = 14 }: { count?: number; radius?: number }) {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = radius * (0.35 + Math.random() * 0.65);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, [count, radius]);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.03;
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.08) * 0.12;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        size={0.035}
        color="#4285FF"
        transparent
        opacity={0.75}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function OrbitRing({
  radius,
  tilt,
  color,
  speed,
  scrollRef,
}: {
  radius: number;
  tilt: [number, number, number];
  color: string;
  speed: number;
  scrollRef?: React.RefObject<number>;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.z += delta * speed;
  });
  return (
    <group rotation={tilt}>
      <mesh>
        <torusGeometry args={[radius, 0.006, 6, 160]} />
        <meshBasicMaterial color={color} transparent opacity={0.75} blending={THREE.AdditiveBlending} />
      </mesh>
      <group ref={group}>
        <mesh position={[radius, 0, 0]}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      </group>
    </group>
  );
}

function CoreEmblem({ scrollRef }: { scrollRef?: React.RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y += delta * 0.25;
      group.current.rotation.x = Math.sin(t * 0.25) * 0.18;
      const scroll = scrollRef?.current ?? 0;
      group.current.scale.setScalar(1 + scroll * 0.35);
    }
    if (shell.current) {
      shell.current.rotation.y -= delta * 0.15;
      shell.current.rotation.z += delta * 0.08;
    }
    if (light.current) {
      light.current.position.x = Math.sin(t * 0.6) * 3;
      light.current.position.z = Math.cos(t * 0.6) * 3;
      light.current.intensity = 18 + Math.sin(t * 2) * 6;
    }
  });

  return (
    <group ref={group}>
      <pointLight ref={light} position={[3, 2, 3]} intensity={18} color="#4285FF" distance={20} />
      <pointLight position={[-3, -1, -2]} intensity={12} color="#8657FF" distance={18} />
      <ambientLight intensity={0.35} />
      <mesh>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color="#0a0f1e" metalness={0.95} roughness={0.2} emissive="#4285FF" emissiveIntensity={0.55} />
      </mesh>
      <mesh ref={shell} scale={1.35}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshBasicMaterial color="#7fe6ff" wireframe transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.8, 1.84, 96]} />
        <meshBasicMaterial color="#C05BFF" transparent opacity={0.55} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

function SceneContent({ scrollRef }: { scrollRef?: React.RefObject<number> }) {
  const cameraRig = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    const scroll = scrollRef?.current ?? 0;
    const { camera, pointer } = state;
    const targetX = pointer.x * 1.6;
    const targetY = pointer.y * 1.0;
    camera.position.x += (targetX - camera.position.x) * Math.min(1, delta * 2.2);
    camera.position.y += (targetY + 0.4 - camera.position.y) * Math.min(1, delta * 2.2);
    camera.position.z += (8.4 + scroll * 3.2 - camera.position.z) * Math.min(1, delta * 2.2);
    camera.lookAt(0, 0, 0);
    if (cameraRig.current) cameraRig.current.rotation.y += delta * 0.02;
  });

  return (
    <group ref={cameraRig}>
      <ParticleField />
      <CoreEmblem scrollRef={scrollRef} />
      <OrbitRing radius={3.1} tilt={[1.15, 0.2, 0]} color="#26D9FF" speed={0.22} scrollRef={scrollRef} />
      <OrbitRing radius={4.0} tilt={[1.35, -0.4, 0.6]} color="#8657FF" speed={-0.16} scrollRef={scrollRef} />
      <OrbitRing radius={4.9} tilt={[0.75, 0.5, -0.3]} color="#4285FF" speed={0.1} scrollRef={scrollRef} />
    </group>
  );
}

export default function HeroScene({ scrollProgress = 0 }: { scrollProgress?: number }) {
  const scrollRef = useRef(0);
  const parallax = useParallax();
  scrollRef.current = scrollProgress;

  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0.5, 8.4], fov: 46 }}
      style={{ position: "absolute", inset: 0 }}
      data-parallax={parallax.current.x}
    >
      <fog attach="fog" args={["#05060b", 9, 22]} />
      <SceneContent scrollRef={scrollRef} />
    </Canvas>
  );
}
