import React, { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";

type Props = {
  worldPosRef: React.MutableRefObject<THREE.Vector3>;
};

export default function Trail({ worldPosRef }: Props) {
  const pts = useRef<THREE.Vector3[]>([]);
  const max = 42;

  useFrame(() => {
    pts.current.unshift(worldPosRef.current.clone());
    if (pts.current.length > max) pts.current.pop();
  });

  if (pts.current.length < 2) return null;

  return (
    <Line
      points={pts.current}
      color="#B8C2FF"
      lineWidth={2}
      transparent
      opacity={0.28}
    />
  );
}