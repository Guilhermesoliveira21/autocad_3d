import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry, Vector3 } from "three";
import type { FurnitureInstance } from "../../../types";
import type { GraphicsQuality } from "../../editor3d/types";
import { usePlanStore } from "../../../store";
import { grassProperties } from "../utils/grassProperties";
import { hashString, seeded } from "../utils/grassDistribution";
import { createGrassTexture } from "../materials/grassMaterial";

const INSTANCES_PER_M2: Record<GraphicsQuality, number> = { performance: 0, balanced: 90, high: 210, ultra: 420 };
const INSTANCE_LIMIT: Record<GraphicsQuality, number> = { performance: 0, balanced: 3500, high: 9000, ultra: 18000 };
const qualityOrder: GraphicsQuality[] = ["performance", "balanced", "high", "ultra"];

export function GrassModel({ item }: { item: FurnitureInstance }) {
  const editorQuality = usePlanStore(state => state.graphicsQuality), properties = grassProperties(item);
  const quality: GraphicsQuality = properties.quality === "inherit" ? editorQuality : properties.quality;
  const mesh = useRef<InstancedMesh>(null), time = useRef({ value: 0 }), strength = useRef({ value: properties.wind ? properties.windStrength : 0 }), frame = useRef(0);
  const count = Math.min(INSTANCE_LIMIT[quality], Math.round(item.width * item.depth * INSTANCES_PER_M2[quality] * properties.density));
  const geometry = useMemo(() => { const value = new PlaneGeometry(1, 1, 1, 3); value.translate(0, .5, 0); return value; }, []);
  const texture = useMemo(() => createGrassTexture(item.color, item.secondaryColor, properties.textureScale, properties.textureRotation, item.width, item.depth), [item.color, item.secondaryColor, item.width, item.depth, properties.textureScale, properties.textureRotation]);
  const configureShader: MeshStandardMaterial["onBeforeCompile"] = shader => {
    shader.uniforms.grassTime = time.current; shader.uniforms.grassWind = strength.current;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float grassTime;\nuniform float grassWind;").replace("#include <begin_vertex>", `#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat grassPhase = instanceMatrix[3].x * 2.17 + instanceMatrix[3].z * 1.73;\n#else\nfloat grassPhase = 0.0;\n#endif\nfloat grassTip = smoothstep(0.0, 1.0, uv.y);\ntransformed.x += sin(grassTime * 1.35 + grassPhase) * grassWind * 0.055 * grassTip * grassTip;`);
  };
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => texture?.dispose(), [texture]);
  useEffect(() => {
    const target = mesh.current; if (!target || !count) return;
    const random = seeded(hashString(`${item.id}:${item.definitionId}`)), helper = new Object3D(), primary = new Color(item.color), secondary = new Color(item.secondaryColor), dry = new Color("#b5a064");
    for (let index = 0; index < count; index++) {
      let x = (random() - .5) * item.width, z = (random() - .5) * item.depth;
      if (properties.naturalEdges) { const edge = Math.min(x + item.width/2, item.width/2 - x, z + item.depth/2, item.depth/2 - z); if (edge < .08 && random() > edge / .08) { x *= .96; z *= .96; } }
      const variation = 1 + (random() - .5) * properties.irregularity * .8, bladeHeight = properties.bladeHeight * variation, bladeWidth = properties.bladeWidth * (.7 + random() * .6);
      helper.position.set(x, .012, z); helper.rotation.set((random() - .5) * .15 * properties.irregularity, random() * Math.PI, (random() - .5) * .32 * properties.irregularity); helper.scale.set(bladeWidth, bladeHeight, 1); helper.updateMatrix(); target.setMatrixAt(index, helper.matrix);
      const color = primary.clone().lerp(secondary, random() * properties.toneVariation); if (random() * 100 < properties.dryPercentage) color.lerp(dry, .8); target.setColorAt(index, color);
    }
    target.count = count; target.instanceMatrix.needsUpdate = true; if (target.instanceColor) target.instanceColor.needsUpdate = true;
  }, [count, item.id, item.definitionId, item.width, item.depth, item.color, item.secondaryColor, properties.bladeHeight, properties.bladeWidth, properties.irregularity, properties.toneVariation, properties.dryPercentage, properties.naturalEdges]);
  useFrame((state, delta) => {
    if (properties.wind) time.current.value += delta;
    if (!mesh.current || ++frame.current % 18) return;
    const position = mesh.current.getWorldPosition(new Vector3()), distance = state.camera.position.distanceTo(position), factor = distance > 32 ? .18 : distance > 18 ? .38 : distance > 10 ? .68 : 1;
    mesh.current.count = Math.max(0, Math.floor(count * factor));
  });
  return <>
    <mesh position={[0,.006,0]} rotation={[-Math.PI/2,0,0]} receiveShadow={properties.receiveShadow}><planeGeometry args={[item.width,item.depth]}/><meshStandardMaterial map={texture ?? undefined} color={item.color} roughness={properties.roughness} normalScale={[properties.relief,properties.relief]}/></mesh>
    {quality !== "performance" && properties.showBlades && count > 0 && <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled castShadow={properties.castShadow && qualityOrder.indexOf(quality) >= 2} receiveShadow={properties.receiveShadow}>
      <meshStandardMaterial color="#ffffff" roughness={properties.roughness} side={DoubleSide} vertexColors onBeforeCompile={configureShader} customProgramCacheKey={() => "arqplan-grass-wind-v1"}/>
    </instancedMesh>}
  </>;
}
