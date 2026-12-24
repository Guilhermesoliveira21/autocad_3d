import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  Mesh,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  SkinnedMesh,
  type Material,
} from "three";
import type { FurnitureInstance } from "@/types";
import { normalizeModel } from "../utils/normalizeModel";

interface FurnitureGLTFProps {
  item: FurnitureInstance;
  url: string;
  environmentIntensity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function clampUnit(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
}

function safeDimension(value: number): number {
  return Number.isFinite(value) ? Math.max(0.01, value) : 1;
}

function prepareMaterial(original: Material): Material {
  const material = original.clone();
  if (material instanceof MeshStandardMaterial) {
    material.roughness = clampUnit(material.roughness, 0.65);
    material.metalness = clampUnit(material.metalness, 0);
    if (material instanceof MeshPhysicalMaterial) {
      material.clearcoat = clampUnit(material.clearcoat, 0);
      material.clearcoatRoughness = clampUnit(material.clearcoatRoughness, 0);
      material.transmission = clampUnit(material.transmission, 0);
      material.sheen = clampUnit(material.sheen, 0);
      material.sheenRoughness = clampUnit(material.sheenRoughness, 1);
    }
  }
  // Preserve authored maps, alpha mode, UV transforms and material extensions.
  return material;
}

export function FurnitureGLTF({
  item,
  url,
  environmentIntensity = 1,
  castShadow = true,
  receiveShadow = true,
}: FurnitureGLTFProps) {
  const { scene } = useGLTF(url);

  const { instance, materials } = useMemo(() => {
    const instance = clone(scene);
    const materialCache = new Map<Material, Material>();
    const getMaterial = (original: Material) => {
      const existing = materialCache.get(original);
      if (existing) return existing;
      const prepared = prepareMaterial(original);
      materialCache.set(original, prepared);
      return prepared;
    };

    instance.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.material = Array.isArray(node.material)
        ? node.material.map(getMaterial)
        : getMaterial(node.material);
      // Animated/deformed meshes may extend beyond their original bounds.
      if (node instanceof SkinnedMesh || node.morphTargetInfluences?.length) {
        node.frustumCulled = false;
      }
      const surfaces = Array.isArray(node.material) ? node.material : [node.material];
      node.castShadow = castShadow && surfaces.some(surface => !surface.transparent || surface.opacity >= 0.85 || surface.alphaTest > 0);
      node.receiveShadow = receiveShadow;
    });
    const intensity = Number.isFinite(environmentIntensity)
      ? Math.max(0, environmentIntensity)
      : 1;
    for (const material of materialCache.values()) {
      if (material instanceof MeshStandardMaterial) material.envMapIntensity = intensity;
    }
    instance.updateMatrixWorld(true);
    return { instance, materials: [...materialCache.values()] };
  }, [scene, environmentIntensity, castShadow, receiveShadow]);

  const width = safeDimension(item.width);
  const height = safeDimension(item.height);
  const depth = safeDimension(item.depth);

  const transform = useMemo(
    () => normalizeModel(scene, width, height, depth),
    [scene, width, height, depth],
  );

  useEffect(() => {
    return () => {
      // Only dispose owned material clones, never cached geometry or maps.
      for (const material of materials) material.dispose();
    };
  }, [materials]);

  return (
    <group scale={transform.scale}>
      <group position={transform.offset}><primitive object={instance} dispose={null} /></group>
    </group>
  );
}
