"use client";

import dynamic from "next/dynamic";
import type { CoreSlice } from "@/components/three/progress-core";

const ProgressCore = dynamic(() => import("@/components/three/progress-core"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] items-center justify-center">
      <div className="anim-pulse-glow h-32 w-32 rounded-full border border-electric/40 bg-electric/10" />
    </div>
  ),
});

export default function ProgressCorePanel({
  percent,
  slices,
  height = 380,
}: {
  percent: number;
  slices: CoreSlice[];
  height?: number;
}) {
  return <ProgressCore percent={percent} slices={slices} height={height} />;
}
