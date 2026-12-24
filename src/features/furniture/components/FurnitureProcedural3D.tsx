import { CanvasTexture, RepeatWrapping } from "three";
import { RoundedBox } from "@react-three/drei";
import type { FurnitureDefinition, FurnitureInstance } from "@/types";
import {
  furnitureMaterialProfile,
  materialDetailProfile,
} from "@/features/editor3d/materialProfiles";

type PartMaterial =
  | "primary"
  | "secondary"
  | "fabric"
  | "wood"
  | "metal"
  | "glass"
  | "porcelain";
type Vector3Tuple = [number, number, number];

// Small, shared procedural height maps. They do not change the user's colors.
// At most three GPU textures are retained for the lifetime of this module.
type MicroSurface = "fabric" | "wood" | "leather";
const microMaps = new Map<MicroSurface, CanvasTexture>();

function microSurfaceMap(kind: MicroSurface): CanvasTexture | null {
  const existing = microMaps.get(kind);
  if (existing) return existing;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const data = ctx.createImageData(128, 128);
  let seed = 4219;
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 4294967296 - 0.5;
      const u = (x / 128) * Math.PI * 2;
      const v = (y / 128) * Math.PI * 2;
      const pattern =
        kind === "fabric"
          ? Math.cos(u * 24) * Math.cos(v * 24) * 35
          : kind === "wood"
            ? Math.sin(u * 12 + Math.sin(v * 2) * 1.5) * 24 +
              Math.sin(u * 29) * 8
            : Math.sin(u * 18 + Math.sin(v * 13)) * Math.cos(v * 19) * 20;
      const value = Math.round(128 + pattern + noise * 18);
      const i = (y * 128 + x) * 4;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = value;
      data.data[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  const map = new CanvasTexture(canvas);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = 8;
  microMaps.set(kind, map);
  return map;
}

function boundedCount(
  value: number,
  fallback: number,
  min: number,
  max: number,
) {
  return Math.max(
    min,
    Math.min(max, Number.isFinite(value) ? Math.round(value) : fallback),
  );
}

function Part({
  item,
  position,
  size,
  color,
  material = "primary",
  radius,
  rotation = [0, 0, 0],
}: {
  item: FurnitureInstance;
  position: Vector3Tuple;
  size: Vector3Tuple;
  color?: string;
  material?: PartMaterial;
  radius?: number;
  rotation?: Vector3Tuple;
}) {
  const base = furnitureMaterialProfile(
    item,
    color ?? (material === "secondary" ? item.secondaryColor : item.color),
  );
  const finish =
    material === "fabric"
      ? { roughness: 0.94, metalness: 0, clearcoat: 0, clearcoatRoughness: 1 }
      : material === "wood"
        ? {
            roughness: 0.62,
            metalness: 0,
            clearcoat: 0.1,
            clearcoatRoughness: 0.5,
          }
        : material === "metal"
          ? {
              roughness: 0.26,
              metalness: 0.86,
              clearcoat: 0.25,
              clearcoatRoughness: 0.18,
            }
          : material === "porcelain"
            ? {
                roughness: 0.22,
                metalness: 0,
                clearcoat: 0.68,
                clearcoatRoughness: 0.12,
              }
            : base;
  if (!size.every((value) => Number.isFinite(value) && value > 0)) return null;
  const detail = materialDetailProfile(item.material);
  const surface: MicroSurface | null =
    material === "fabric"
      ? detail.textureFamily === "leather"
        ? "leather"
        : "fabric"
      : material === "wood" &&
          (detail.textureFamily === "wood" ||
            detail.textureFamily === "generic")
        ? "wood"
        : (material === "primary" || material === "secondary") &&
            (detail.textureFamily === "wood" ||
              detail.textureFamily === "fabric" ||
              detail.textureFamily === "leather")
          ? detail.textureFamily
          : null;
  const bumpMap = surface ? microSurfaceMap(surface) : null;
  const corner = Math.min(
    radius ?? Math.max(0.004, Math.min(...size) * 0.12),
    Math.min(...size) * 0.45,
  );
  if (material === "glass")
    return (
      <mesh castShadow receiveShadow position={position} rotation={rotation}>
        <boxGeometry args={size} />
        <meshPhysicalMaterial
          color={color ?? "#b8d1d3"}
          roughness={0.06}
          transmission={0.92}
          opacity={1}
          thickness={Math.min(...size)}
          ior={1.52}
          metalness={0}
        />
      </mesh>
    );
  return (
    <RoundedBox
      castShadow
      receiveShadow
      position={position}
      rotation={rotation}
      args={size}
      radius={corner}
      smoothness={3}
    >
      <meshPhysicalMaterial
        color={color ?? base.color}
        roughness={finish.roughness}
        metalness={finish.metalness}
        clearcoat={finish.clearcoat}
        clearcoatRoughness={finish.clearcoatRoughness}
        bumpMap={bumpMap}
        bumpScale={
          surface === "fabric"
            ? 0.0006
            : surface === "wood"
              ? 0.0004
              : surface === "leather"
                ? 0.0003
                : 0
        }
        sheen={surface === "fabric" ? Math.max(0.32, detail.sheen) : surface === "leather" ? 0.12 : 0}
        sheenRoughness={surface === "fabric" ? 0.82 : 0.65}
        sheenColor={color ?? base.color}
      />
    </RoundedBox>
  );
}

function Piping({
  position,
  length,
  color = "#e7ddd0",
  vertical = false,
}: {
  position: Vector3Tuple;
  length: number;
  color?: string;
  vertical?: boolean;
}) {
  return (
    <mesh
      castShadow
      position={position}
      rotation={vertical ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]}
    >
      <cylinderGeometry args={[0.008, 0.008, length, 10]} />
      <meshStandardMaterial color={color} roughness={0.88} />
    </mesh>
  );
}

function PanelGap({
  position,
  size,
}: {
  position: Vector3Tuple;
  size: Vector3Tuple;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#1f2825" roughness={0.82} />
    </mesh>
  );
}

function MetalHandle({
  position,
  vertical = true,
  length = 0.16,
}: {
  position: Vector3Tuple;
  vertical?: boolean;
  length?: number;
}) {
  return (
    <mesh
      castShadow
      position={position}
      rotation={vertical ? [0, 0, 0] : [0, 0, Math.PI / 2]}
    >
      <cylinderGeometry args={[0.009, 0.009, length, 10]} />
      <meshStandardMaterial color="#2d3331" roughness={0.24} metalness={0.9} />
    </mesh>
  );
}

function FurnitureFeet({
  item,
  width,
  depth,
  height = 0.075,
}: {
  item: FurnitureInstance;
  width: number;
  depth: number;
  height?: number;
}) {
  return (
    <>
      {[-0.42, 0.42].flatMap((x) =>
        [-0.38, 0.38].map((z) => (
          <Part
            key={`${x}-${z}`}
            item={item}
            position={[x * width, height / 2, z * depth]}
            size={[0.045, height, 0.045]}
            color="#4b4139"
            material="wood"
            radius={0.008}
          />
        )),
      )}
    </>
  );
}

function SofaModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const id = item.definitionId;
  const armchair = id.includes("armchair") || w < 1.1;
  const chaise = /sofa-(l|u|chaise)/.test(id);
  const tufted = /chester|classica|clássica/.test(
    `${id} ${item.name.toLowerCase()}`,
  );
  const seats = armchair ? 1 : boundedCount(w / 0.72, 3, 2, 12);
  const innerWidth = w * 0.79;
  const seatWidth = innerWidth / seats;
  return (
    <group>
      <FurnitureFeet item={item} width={w} depth={d} />
      <Part
        item={item}
        position={[0, h * 0.22, 0]}
        size={[w * 0.88, h * 0.28, d * 0.78]}
        material="fabric"
      />
      {Array.from({ length: seats }, (_, index) => {
        const x = -innerWidth / 2 + seatWidth * (index + 0.5);
        const isChaise = chaise && index === seats - 1;
        return (
          <group key={index}>
            <Part
              item={item}
              position={[x, h * 0.4, isChaise ? -d * 0.06 : d * 0.01]}
              size={[
                seatWidth * 0.92,
                h * 0.17,
                isChaise ? d * 0.88 : d * 0.58,
              ]}
              material="fabric"
              radius={0.055}
            />
            <Piping
              position={[x, h * 0.47, isChaise ? -d * 0.5 : -d * 0.34]}
              length={seatWidth * 0.82}
              color={item.secondaryColor}
            />
            <Part
              item={item}
              position={[x, h * 0.69, d * 0.29]}
              size={[seatWidth * 0.88, h * 0.42, d * 0.16]}
              color={item.secondaryColor}
              material="fabric"
              radius={0.07}
              rotation={[-0.08, 0, 0]}
            />
            {!armchair && (
              <Part
                item={item}
                position={[x, h * 0.69, d * 0.17]}
                size={[seatWidth * 0.62, h * 0.28, d * 0.1]}
                color={index % 2 ? "#d7c7b4" : item.color}
                material="fabric"
                radius={0.08}
                rotation={[-0.12, 0, 0]}
              />
            )}
          </group>
        );
      })}
      <Part
        item={item}
        position={[-w * 0.455, h * 0.43, 0]}
        size={[w * 0.09, h * 0.51, d * 0.9]}
        color={item.secondaryColor}
        material="fabric"
        radius={0.08}
      />
      <Part
        item={item}
        position={[w * 0.455, h * 0.43, 0]}
        size={[w * 0.09, h * 0.51, d * 0.9]}
        color={item.secondaryColor}
        material="fabric"
        radius={0.08}
      />
      {tufted &&
        Array.from({ length: Math.max(4, seats * 4) }, (_, index) => {
          const columns = Math.max(2, seats * 2),
            column = index % columns,
            row = Math.floor(index / columns);
          return (
            <mesh
              key={index}
              castShadow
              position={[
                -innerWidth * 0.43 +
                  column * ((innerWidth * 0.86) / Math.max(1, columns - 1)),
                h * (0.61 + row * 0.14),
                d * 0.385,
              ]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <sphereGeometry args={[0.022, 12, 8]} />
              <meshStandardMaterial color={item.color} roughness={0.9} />
            </mesh>
          );
        })}
      {id.includes("retractable") && (
        <Part
          item={item}
          position={[0, h * 0.32, -d * 0.47]}
          size={[w * 0.72, h * 0.08, d * 0.28]}
          color="#74685f"
          material="metal"
          radius={0.015}
        />
      )}
    </group>
  );
}

function StandardBed({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const box = item.definitionId.includes("box");
  return (
    <group>
      <FurnitureFeet
        item={item}
        width={w}
        depth={d}
        height={box ? 0.04 : 0.08}
      />
      <Part
        item={item}
        position={[0, h * 0.2, 0]}
        size={[w, h * 0.25, d]}
        color={item.secondaryColor}
        material={box ? "fabric" : "wood"}
        radius={0.045}
      />
      <Part
        item={item}
        position={[0, h * 0.42, 0]}
        size={[w * 0.96, h * 0.22, d * 0.94]}
        color="#f4f1ea"
        material="fabric"
        radius={0.065}
      />
      <Part
        item={item}
        position={[0, h * 0.57, d * 0.13]}
        size={[w * 0.94, h * 0.075, d * 0.67]}
        material="fabric"
        radius={0.03}
      />
      <Part
        item={item}
        position={[0, h * 0.6, d * 0.15]}
        size={[w * 0.96, h * 0.035, d * 0.5]}
        color="#e6ded2"
        material="fabric"
        radius={0.018}
      />
      <Part
        item={item}
        position={[0, h * 0.7, -d * 0.46]}
        size={[w, h * 0.72, d * 0.08]}
        color={item.secondaryColor}
        material={item.definitionId.includes("upholstered") ? "fabric" : "wood"}
        radius={0.055}
      />
      {[-0.24, 0.24].map((x) => (
        <Part
          key={x}
          item={item}
          position={[x * w, h * 0.66, -d * 0.28]}
          size={[w * 0.4, h * 0.13, d * 0.23]}
          color="#fbfaf6"
          material="fabric"
          radius={0.065}
          rotation={[-0.08, 0, 0]}
        />
      ))}
      <Part
        item={item}
        position={[0, h * 0.62, d * 0.32]}
        size={[w * 0.94, h * 0.045, d * 0.24]}
        color="#c7a985"
        material="fabric"
        radius={0.02}
      />
    </group>
  );
}

function BunkBed({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  return (
    <group>
      {[-0.46, 0.46].flatMap((x) =>
        [-0.43, 0.43].map((z) => (
          <Part
            key={`${x}-${z}`}
            item={item}
            position={[x * w, h / 2, z * d]}
            size={[0.06, h, 0.06]}
            color={item.secondaryColor}
            material="wood"
          />
        )),
      )}
      {[0.25, 0.72].map((level) => (
        <group key={level}>
          <Part
            item={item}
            position={[0, h * level, 0]}
            size={[w * 0.96, 0.12, d * 0.94]}
            color={item.secondaryColor}
            material="wood"
          />
          <Part
            item={item}
            position={[0, h * (level + 0.06), 0]}
            size={[w * 0.9, 0.12, d * 0.88]}
            color="#f2efe8"
            material="fabric"
            radius={0.04}
          />
        </group>
      ))}
      {[-0.38, -0.19, 0, 0.19, 0.38].map((y) => (
        <Part
          key={y}
          item={item}
          position={[w * 0.54, h * (0.48 + y), -d * 0.42]}
          size={[0.34, 0.035, 0.035]}
          color="#5d493a"
          material="wood"
        />
      ))}
      <Part
        item={item}
        position={[w * 0.42, h * 0.5, -d * 0.42]}
        size={[0.035, h * 0.78, 0.035]}
        color="#5d493a"
        material="wood"
        rotation={[0, 0, -0.08]}
      />
      <Part
        item={item}
        position={[w * 0.65, h * 0.5, -d * 0.42]}
        size={[0.035, h * 0.78, 0.035]}
        color="#5d493a"
        material="wood"
        rotation={[0, 0, -0.08]}
      />
    </group>
  );
}

function Crib({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  return (
    <group>
      <Part
        item={item}
        position={[0, h * 0.25, 0]}
        size={[w * 0.94, 0.12, d * 0.92]}
        color="#f6f2e9"
        material="fabric"
      />
      {[-0.47, 0.47].map((x) => (
        <Part
          key={x}
          item={item}
          position={[x * w, h * 0.52, 0]}
          size={[0.05, h * 0.9, d]}
          color={item.secondaryColor}
          material="wood"
        />
      ))}
      {[-0.46, 0.46].map((z) => (
        <group key={z}>
          {Array.from({ length: 10 }, (_, i) => (
            <Part
              key={i}
              item={item}
              position={[-w * 0.42 + i * w * 0.093, h * 0.55, z * d]}
              size={[0.025, h * 0.72, 0.025]}
              color={item.secondaryColor}
              material="wood"
            />
          ))}
        </group>
      ))}
    </group>
  );
}

function BedModel({ item }: { item: FurnitureInstance }) {
  if (item.definitionId === "bunk-bed") return <BunkBed item={item} />;
  if (item.definitionId === "crib") return <Crib item={item} />;
  return <StandardBed item={item} />;
}

function WardrobeModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const id = item.definitionId;
  const open = id.includes("closet-open");
  const sliding = id.includes("sliding");
  const mirrored = id.includes("mirror");
  const parsed = Number(id.match(/wardrobe-(\d)/)?.[1]);
  const doors = boundedCount(
    Number(
      item.customProperties?.doors ??
        (Number.isFinite(parsed) ? parsed : id === "wardrobe" ? 6 : 3),
    ),
    3,
    2,
    24,
  );
  const panel = Math.min(0.035, Math.max(0.018, w * 0.018));
  return (
    <group>
      <Part
        item={item}
        position={[-w / 2 + panel / 2, h / 2, 0]}
        size={[panel, h, d]}
        material="wood"
        radius={0.008}
      />
      <Part
        item={item}
        position={[w / 2 - panel / 2, h / 2, 0]}
        size={[panel, h, d]}
        material="wood"
        radius={0.008}
      />
      <Part
        item={item}
        position={[0, panel / 2, 0]}
        size={[w - panel * 2, panel, d]}
        material="wood"
        radius={0.008}
      />
      <Part
        item={item}
        position={[0, h - panel / 2, 0]}
        size={[w - panel * 2, panel, d]}
        material="wood"
        radius={0.008}
      />
      <Part
        item={item}
        position={[0, h / 2, -d / 2 + panel / 2]}
        size={[w - panel * 2, h - panel * 2, panel]}
        color="#c8bca9"
        material="wood"
        radius={0.006}
      />
      {open ? (
        <>
          {[-0.47, 0, 0.47].map((x) => (
            <Part
              key={x}
              item={item}
              position={[x * w, h * 0.52, d * 0.5]}
              size={[0.035, h * 0.86, d * 0.05]}
              color={item.secondaryColor}
              material="wood"
            />
          ))}
          {[0.18, 0.48, 0.82].map((y) => (
            <Part
              key={y}
              item={item}
              position={[0, y * h, d * 0.51]}
              size={[w * 0.9, 0.035, d * 0.06]}
              color={item.secondaryColor}
              material="wood"
            />
          ))}
          <mesh
            position={[0, h * 0.7, d * 0.56]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.012, 0.012, w * 0.82, 10]} />
            <meshStandardMaterial
              color="#323836"
              metalness={0.85}
              roughness={0.25}
            />
          </mesh>
        </>
      ) : (
        Array.from({ length: sliding ? 2 : doors }, (_, index) => {
          const count = sliding ? 2 : doors;
          const x = -w / 2 + (w / count) * (index + 0.5);
          const panelWidth = (w / count) * (sliding ? 1.02 : 0.95);
          const glass = mirrored && index === count - 1;
          return (
            <group key={index} position={[0, 0, sliding && index ? 0.025 : 0]}>
              <Part
                item={item}
                position={[x, h * 0.55, d * 0.515]}
                size={[panelWidth, h * 0.84, 0.035]}
                color={index % 2 ? item.secondaryColor : item.color}
                material={glass ? "metal" : "wood"}
                radius={0.012}
              />
              <PanelGap
                position={[x - panelWidth * 0.49, h * 0.55, d * 0.538]}
                size={[0.008, h * 0.78, 0.008]}
              />
              {!sliding && (
                <MetalHandle
                  position={[
                    x +
                      (index < count / 2
                        ? panelWidth * 0.32
                        : -panelWidth * 0.32),
                    h * 0.55,
                    d * 0.55,
                  ]}
                  length={h * 0.2}
                />
              )}
            </group>
          );
        })
      )}
      <Part
        item={item}
        position={[0, h * 0.12, d * 0.535]}
        size={[w * 0.91, h * 0.17, 0.04]}
        color={item.secondaryColor}
        material="wood"
        radius={0.012}
      />
      {Array.from({ length: Math.min(3, doors) }, (_, index) => (
        <MetalHandle
          key={index}
          position={[-w * 0.3 + index * w * 0.3, h * 0.12, d * 0.57]}
          vertical={false}
          length={w * 0.14}
        />
      ))}
      <FurnitureFeet item={item} width={w} depth={d} height={0.06} />
    </group>
  );
}

function RackOrStorage({
  item,
  definition,
}: {
  item: FurnitureInstance;
  definition: FurnitureDefinition;
}) {
  const { width: w, depth: d, height: h } = item;
  const id = item.definitionId;
  if (id.includes("panel-slatted") || id.includes("headboard-slatted"))
    return (
      <group>
        {Array.from({ length: boundedCount(w / 0.09, 8, 8, 128) }, (_, i) => (
          <Part
            key={i}
            item={item}
            position={[
              -w / 2 + ((i + 0.5) * w) / boundedCount(w / 0.09, 8, 8, 128),
              h / 2,
              0,
            ]}
            size={[(w / boundedCount(w / 0.09, 8, 8, 128)) * 0.56, h, d]}
            color={i % 2 ? item.color : item.secondaryColor}
            material="wood"
            radius={0.008}
          />
        ))}
      </group>
    );
  if (id.startsWith("headboard-"))
    return (
      <group>
        {Array.from({ length: id.includes("upholstered") ? 5 : 1 }, (_, i) => (
          <Part
            key={i}
            item={item}
            position={[
              -w / 2 + ((i + 0.5) * w) / (id.includes("upholstered") ? 5 : 1),
              h / 2,
              0,
            ]}
            size={[w / (id.includes("upholstered") ? 5.2 : 1), h, d]}
            material={id.includes("upholstered") ? "fabric" : "wood"}
            radius={0.055}
          />
        ))}
      </group>
    );
  const rack = /rack|tv-panel/.test(id) || definition.subcategory === "Racks";
  if (rack)
    return (
      <group>
        {id.includes("tv-panel") && (
          <Part
            item={item}
            position={[0, h * 0.55, 0]}
            size={[w, h, d]}
            material="wood"
            radius={0.018}
          />
        )}
        {!id.includes("tv-panel") && (
          <>
            <Part
              item={item}
              position={[0, h * 0.48, 0]}
              size={[w, h * 0.72, d]}
              material="wood"
              radius={0.025}
            />
            <FurnitureFeet item={item} width={w} depth={d} />
          </>
        )}
        <Part
          item={item}
          position={[-w * 0.31, h * 0.49, d * 0.51]}
          size={[w * 0.31, h * 0.5, 0.025]}
          color={item.secondaryColor}
          material="wood"
        />
        <Part
          item={item}
          position={[0, h * 0.49, d * 0.51]}
          size={[w * 0.27, h * 0.5, 0.025]}
          color="#353c39"
          material="wood"
        />
        <Part
          item={item}
          position={[w * 0.31, h * 0.49, d * 0.51]}
          size={[w * 0.31, h * 0.5, 0.025]}
          material="wood"
        />
        {[-w * 0.31, w * 0.31].map((x) => (
          <MetalHandle
            key={x}
            position={[x, h * 0.49, d * 0.55]}
            vertical={false}
            length={w * 0.12}
          />
        ))}
      </group>
    );
  const drawers = /dresser|nightstand|drawer|gaveteiro/.test(id);
  return (
    <group>
      <Part
        item={item}
        position={[0, h / 2, 0]}
        size={[w, h, d]}
        material="wood"
        radius={0.025}
      />
      {drawers ? (
        [0, 1, 2].map((index) => (
          <group key={index}>
            <Part
              item={item}
              position={[0, h * (0.22 + index * 0.27), d * 0.515]}
              size={[w * 0.91, h * 0.22, 0.03]}
              color={index % 2 ? item.secondaryColor : item.color}
              material="wood"
            />
            <MetalHandle
              position={[0, h * (0.22 + index * 0.27), d * 0.55]}
              vertical={false}
              length={w * 0.18}
            />
          </group>
        ))
      ) : (
        <>
          <Part
            item={item}
            position={[-w * 0.24, h * 0.58, d * 0.515]}
            size={[w * 0.46, h * 0.67, 0.03]}
            material="wood"
          />
          <Part
            item={item}
            position={[w * 0.24, h * 0.58, d * 0.515]}
            size={[w * 0.46, h * 0.67, 0.03]}
            color={item.secondaryColor}
            material="wood"
          />
          <MetalHandle position={[-0.04, h * 0.58, d * 0.55]} />
          <MetalHandle position={[0.04, h * 0.58, d * 0.55]} />
        </>
      )}
      <FurnitureFeet item={item} width={w} depth={d} />
    </group>
  );
}

function CabinetModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const id = item.definitionId;
  const drawers = /drawer|gaveta/.test(id);
  const glass = id.includes("glass");
  const island = /island|peninsula|counter/.test(id);
  const tall = /fridge-cabinet|hot-tower|pantry|oven-cabinet/.test(id);
  const slatted = /ripad/.test(`${id} ${item.name.toLowerCase()}`);
  const niche = /nicho|open/.test(`${id} ${item.name.toLowerCase()}`);
  const doors = tall ? 2 : boundedCount(w / 0.6, 2, 2, 24);
  const panel = Math.min(0.032, Math.max(0.016, w * 0.018)),
    frontZ = d / 2 + 0.014;
  return (
    <group>
      <Part
        item={item}
        position={[-w / 2 + panel / 2, h / 2, 0]}
        size={[panel, h, d]}
        material="wood"
        radius={0.007}
      />
      <Part
        item={item}
        position={[w / 2 - panel / 2, h / 2, 0]}
        size={[panel, h, d]}
        material="wood"
        radius={0.007}
      />
      <Part
        item={item}
        position={[0, panel / 2, 0]}
        size={[w - panel * 2, panel, d]}
        material="wood"
        radius={0.007}
      />
      <Part
        item={item}
        position={[0, h - panel / 2, 0]}
        size={[w - panel * 2, panel, d]}
        material="wood"
        radius={0.007}
      />
      <Part
        item={item}
        position={[0, h / 2, -d / 2 + panel / 2]}
        size={[w - panel * 2, h - panel * 2, panel]}
        color={item.secondaryColor}
        material="wood"
        radius={0.006}
      />
      {(island || (item.placementType !== "wall" && !tall)) && (
        <Part
          item={item}
          position={[0, h + 0.03, 0]}
          size={[w * 1.04, 0.06, d * 1.05]}
          color={item.secondaryColor}
          material="porcelain"
          radius={0.016}
        />
      )}
      {niche && (
        <>
          <Part
            item={item}
            position={[0, h * 0.52, frontZ]}
            size={[w * 0.88, h * 0.58, 0.018]}
            color="#715d4b"
            material="wood"
            radius={0.006}
          />
          <Part
            item={item}
            position={[0, h * 0.8, frontZ + 0.01]}
            size={[w * 0.9, panel, d * 0.82]}
            color={item.secondaryColor}
            material="wood"
            radius={0.006}
          />
        </>
      )}
      {!niche &&
        (drawers
          ? Array.from({ length: 4 }, (_, i) => (
              <group key={i}>
                <Part
                  item={item}
                  position={[0, h * (0.18 + i * 0.2), d * 0.51]}
                  size={[w * 0.93, h * 0.17, 0.025]}
                  color={i % 2 ? item.secondaryColor : item.color}
                  material="wood"
                />
                <PanelGap
                  position={[0, h * (0.09 + i * 0.2), d * 0.535]}
                  size={[w * 0.88, 0.009, 0.008]}
                />
                <MetalHandle
                  position={[0, h * (0.18 + i * 0.2), d * 0.55]}
                  vertical={false}
                  length={w * 0.2}
                />
              </group>
            ))
          : Array.from({ length: doors }, (_, i) => {
              const dw = w / doors,
                x = -w / 2 + dw * (i + 0.5);
              return (
                <group key={i}>
                  <Part
                    item={item}
                    position={[x, h * 0.53, d * 0.51]}
                    size={[dw * 0.94, h * 0.82, 0.03]}
                    color={i % 2 ? item.secondaryColor : item.color}
                    material={glass ? "glass" : "wood"}
                    radius={0.01}
                  />
                  {slatted &&
                    Array.from({ length: 5 }, (_, slat) => (
                      <Part
                        key={slat}
                        item={item}
                        position={[
                          x - dw * 0.36 + slat * dw * 0.18,
                          h * 0.53,
                          d * 0.535,
                        ]}
                        size={[dw * 0.055, h * 0.74, 0.014]}
                        color={item.secondaryColor}
                        material="wood"
                        radius={0.004}
                      />
                    ))}
                  <MetalHandle
                    position={[
                      x + (i < doors / 2 ? dw * 0.3 : -dw * 0.3),
                      h * 0.53,
                      d * 0.55,
                    ]}
                    length={h * 0.17}
                  />
                </group>
              );
            }))}
      {item.placementType !== "wall" && (
        <Part
          item={item}
          position={[0, 0.035, 0]}
          size={[w * 0.94, 0.07, d * 0.92]}
          color="#49433d"
          material="wood"
        />
      )}
    </group>
  );
}

function TableModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const label = item.definitionId + " " + item.name.toLowerCase(),
    round = /round|redond|bistr|oval/.test(label),
    glass = /vidro|glass/.test(label),
    stone = /mármore|marble|quartzo/.test(label),
    central = /base central|bistr|redond|oval/.test(label),
    industrial = /industrial|metal/.test(label);
  const side = /side-table|bedside/.test(item.definitionId);
  const topMaterial: PartMaterial = glass
    ? "glass"
    : stone
      ? "porcelain"
      : "wood";
  if (round)
    return (
      <group>
        <mesh
          castShadow
          receiveShadow
          position={[0, h, 0]}
          scale={[1, 1, d / w]}
        >
          <cylinderGeometry args={[w * 0.5, w * 0.5, 0.065, 48]} />
          <meshPhysicalMaterial
            color={glass ? "#a9c7c9" : item.color}
            roughness={glass ? 0.07 : stone ? 0.24 : 0.56}
            transmission={glass ? 0.5 : 0}
            opacity={1}
            clearcoat={stone ? 0.65 : 0.18}
          />
        </mesh>
        <mesh castShadow position={[0, h * 0.5, 0]}>
          <cylinderGeometry
            args={[side ? 0.055 : 0.09, side ? 0.08 : w * 0.14, h, 24]}
          />
          <meshStandardMaterial
            color={item.secondaryColor}
            roughness={0.26}
            metalness={industrial ? 0.88 : 0.48}
          />
        </mesh>
        <mesh castShadow position={[0, 0.035, 0]}>
          <cylinderGeometry args={[w * 0.27, w * 0.31, 0.07, 36]} />
          <meshStandardMaterial
            color={item.secondaryColor}
            roughness={0.34}
            metalness={0.55}
          />
        </mesh>
      </group>
    );
  return (
    <group>
      <Part
        item={item}
        position={[0, h, 0]}
        size={[w, 0.075, d]}
        color={glass ? "#a9c7c9" : item.color}
        material={topMaterial}
        radius={0.028}
      />
      {central ? (
        <>
          <Part
            item={item}
            position={[0, h * 0.5, 0]}
            size={[w * 0.18, h, d * 0.22]}
            color={item.secondaryColor}
            material={industrial ? "metal" : "wood"}
            radius={0.03}
          />
          <Part
            item={item}
            position={[0, 0.04, 0]}
            size={[w * 0.5, 0.08, d * 0.5]}
            color={item.secondaryColor}
            material="metal"
            radius={0.025}
          />
        </>
      ) : (
        [-0.43, 0.43].flatMap((x) =>
          [-0.39, 0.39].map((z) => (
            <Part
              key={`${x}-${z}`}
              item={item}
              position={[x * w, h * 0.5, z * d]}
              size={[0.055, h, 0.055]}
              color={item.secondaryColor}
              material={industrial ? "metal" : "wood"}
              radius={0.015}
              rotation={[0, 0, x * 0.06]}
            />
          )),
        )
      )}
      <Part
        item={item}
        position={[0, h * 0.9, 0]}
        size={[w * 0.82, 0.045, d * 0.08]}
        color={item.secondaryColor}
        material={industrial ? "metal" : "wood"}
        radius={0.01}
      />
    </group>
  );
}

function ChairModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const label = item.definitionId + " " + item.name.toLowerCase(),
    office = /office|gamer|escrit|executiva/.test(label),
    arms = /braços|poltrona|executiva/.test(label),
    wood = /madeira|palhinha|escandin/.test(label);
  if (office)
    return (
      <group>
        <Part
          item={item}
          position={[0, h * 0.52, 0]}
          size={[w * 0.86, h * 0.11, d * 0.78]}
          material="fabric"
          radius={0.06}
        />
        <Part
          item={item}
          position={[0, h * 0.78, d * 0.33]}
          size={[w * 0.82, h * 0.42, d * 0.11]}
          color={item.secondaryColor}
          material="fabric"
          radius={0.08}
          rotation={[-0.08, 0, 0]}
        />
        <mesh castShadow position={[0, h * 0.27, 0]}>
          <cylinderGeometry args={[0.035, 0.045, h * 0.35, 12]} />
          <meshStandardMaterial
            color="#2d3331"
            metalness={0.82}
            roughness={0.25}
          />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <Part
            key={i}
            item={item}
            position={[
              Math.cos(i * Math.PI * 0.4) * w * 0.35,
              0.05,
              Math.sin(i * Math.PI * 0.4) * d * 0.35,
            ]}
            size={[0.28, 0.035, 0.04]}
            color="#2d3331"
            material="metal"
            rotation={[0, -i * Math.PI * 0.4, 0]}
          />
        ))}
      </group>
    );
  return (
    <group>
      <Part
        item={item}
        position={[0, h * 0.48, 0]}
        size={[w * 0.9, h * 0.1, d * 0.84]}
        material={wood ? "wood" : "fabric"}
        radius={0.055}
      />
      {wood ? (
        <group>
          {[-0.32, -0.16, 0, 0.16, 0.32].map((x) => (
            <Part
              key={x}
              item={item}
              position={[x * w, h * 0.76, d * 0.36]}
              size={[w * 0.08, h * 0.45, d * 0.08]}
              color={item.secondaryColor}
              material="wood"
              radius={0.018}
              rotation={[-0.08, 0, 0]}
            />
          ))}
        </group>
      ) : (
        <Part
          item={item}
          position={[0, h * 0.76, d * 0.36]}
          size={[w * 0.88, h * 0.46, d * 0.1]}
          color={item.secondaryColor}
          material="fabric"
          radius={0.06}
          rotation={[-0.08, 0, 0]}
        />
      )}{" "}
      {arms &&
        [-0.48, 0.48].map((x) => (
          <group key={x}>
            <Part
              item={item}
              position={[x * w, h * 0.62, 0]}
              size={[0.045, h * 0.36, 0.045]}
              color={item.secondaryColor}
              material="wood"
            />
            <Part
              item={item}
              position={[x * w, h * 0.78, -d * 0.02]}
              size={[0.055, 0.045, d * 0.7]}
              color={item.secondaryColor}
              material="wood"
              radius={0.018}
            />
          </group>
        ))}
      {[-0.38, 0.38].flatMap((x) =>
        [-0.34, 0.34].map((z) => (
          <Part
            key={`${x}-${z}`}
            item={item}
            position={[x * w, h * 0.22, z * d]}
            size={[0.045, h * 0.44, 0.045]}
            color="#594737"
            material="wood"
            radius={0.01}
            rotation={[0, 0, x * 0.08]}
          />
        )),
      )}
    </group>
  );
}

function PlantModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  return (
    <group>
      <mesh castShadow position={[0, h * 0.16, 0]}>
        <cylinderGeometry args={[w * 0.25, w * 0.19, h * 0.32, 24]} />
        <meshPhysicalMaterial
          color={item.secondaryColor}
          roughness={0.72}
          clearcoat={0.1}
        />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const angle = (i * Math.PI * 2) / 9;
        return (
          <mesh
            key={i}
            castShadow
            position={[
              Math.cos(angle) * w * 0.16,
              h * (0.48 + (i % 3) * 0.1),
              Math.sin(angle) * d * 0.16,
            ]}
            rotation={[Math.sin(angle) * 0.65, angle, Math.cos(angle) * 0.75]}
            scale={[0.62, 1.35, 0.22]}
          >
            <sphereGeometry
              args={[Math.min(w, d, h) * (i % 2 ? 0.16 : 0.21), 16, 10]}
            />
            <meshStandardMaterial
              color={i % 3 === 0 ? "#78916d" : item.color}
              roughness={0.88}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function DecorModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const name = item.name.toLowerCase();
  if (/livro/.test(name))
    return (
      <group>
        {[0, 1, 2, 3].map((i) => (
          <Part
            key={i}
            item={item}
            position={[((i % 2) - 0.5) * w * 0.15, h * (0.12 + i * 0.18), 0]}
            size={[w * (0.72 - i * 0.05), h * 0.16, d * 0.85]}
            color={["#8c6048", "#c4a879", "#536b62", "#d5c6ab"][i]}
            material="wood"
            radius={0.008}
            rotation={[0, i % 2 ? -0.05 : 0.06, 0]}
          />
        ))}
      </group>
    );
  if (/almofada/.test(name))
    return (
      <Part
        item={item}
        position={[0, h / 2, 0]}
        size={[w, h, d]}
        material="fabric"
        radius={Math.min(w, h) * 0.32}
      />
    );
  if (/quadro|moldura|retrato/.test(name))
    return (
      <group>
        <Part
          item={item}
          position={[0, h / 2, 0]}
          size={[w, h, d]}
          color="#4a4038"
          material="wood"
          radius={0.012}
        />
        <Part
          item={item}
          position={[0, h / 2, d * 0.55]}
          size={[w * 0.88, h * 0.86, 0.012]}
          color="#d5bfa4"
          material="fabric"
          radius={0.005}
        />
      </group>
    );
  return (
    <group>
      <mesh castShadow position={[0, h * 0.38, 0]}>
        <cylinderGeometry args={[w * 0.28, w * 0.18, h * 0.7, 28]} />
        <meshPhysicalMaterial
          color={item.color}
          roughness={0.3}
          clearcoat={0.5}
        />
      </mesh>
      <mesh position={[0, h * 0.76, 0]}>
        <torusGeometry args={[w * 0.17, w * 0.035, 12, 28]} />
        <meshStandardMaterial
          color={item.secondaryColor}
          metalness={0.55}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

function RefrigeratorModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const id = item.definitionId;
  const french = /side|french/.test(id);
  const inverse = id.includes("inverse");
  const upperBottom = inverse ? 0.34 : 0.24;
  return (
    <group>
      <Part
        item={item}
        position={[0, h / 2, 0]}
        size={[w, h, d]}
        color={item.color}
        material="metal"
        radius={0.045}
      />
      {french ? (
        [-0.25, 0.25].map((x, index) => (
          <group key={x}>
            <Part
              item={item}
              position={[x * w, h * 0.65, d * 0.505]}
              size={[w * 0.48, h * 0.62, 0.025]}
              color={index ? item.secondaryColor : item.color}
              material="metal"
              radius={0.018}
            />
            <MetalHandle
              position={[x * w + (index ? -0.08 : 0.08), h * 0.65, d * 0.55]}
              length={h * 0.32}
            />
          </group>
        ))
      ) : (
        <>
          <Part
            item={item}
            position={[0, h * (0.5 + upperBottom / 2), d * 0.505]}
            size={[w * 0.97, h * (1 - upperBottom) - 0.035, 0.025]}
            color={item.color}
            material="metal"
            radius={0.018}
          />
          <MetalHandle
            position={[w * 0.37, h * 0.64, d * 0.55]}
            length={h * 0.32}
          />
        </>
      )}
      <Part
        item={item}
        position={[0, (h * upperBottom) / 2, d * 0.505]}
        size={[w * 0.97, h * upperBottom - 0.025, 0.025]}
        color={item.secondaryColor}
        material="metal"
        radius={0.018}
      />
      {french && (
        <group>
          <Part
            item={item}
            position={[w * 0.24, h * 0.5, d * 0.535]}
            size={[w * 0.18, h * 0.16, 0.018]}
            color="#263331"
            material="glass"
            radius={0.012}
          />
          <Part
            item={item}
            position={[w * 0.24, h * 0.45, d * 0.55]}
            size={[w * 0.08, 0.015, 0.025]}
            color="#9fb3b1"
            material="metal"
          />
        </group>
      )}
    </group>
  );
}

function StoveModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const cooktop = item.definitionId.includes("cooktop");
  const burners = item.definitionId.includes("6")
    ? 6
    : item.definitionId.includes("5")
      ? 5
      : 4;
  const columns = burners > 4 ? 3 : 2;
  return (
    <group>
      {!cooktop && (
        <>
          <Part
            item={item}
            position={[0, h * 0.43, 0]}
            size={[w, h * 0.86, d]}
            material="metal"
            radius={0.025}
          />
          <Part
            item={item}
            position={[0, h * 0.43, d * 0.51]}
            size={[w * 0.76, h * 0.43, 0.025]}
            color="#283534"
            material="glass"
            radius={0.018}
          />
          {Array.from({ length: 5 }, (_, i) => (
            <mesh
              key={i}
              castShadow
              position={[-w * 0.3 + i * w * 0.15, h * 0.75, d * 0.54]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.022, 0.022, 0.025, 16]} />
              <meshStandardMaterial
                color="#202725"
                metalness={0.65}
                roughness={0.3}
              />
            </mesh>
          ))}
        </>
      )}
      <Part
        item={item}
        position={[0, cooktop ? h * 0.5 : h * 0.91, 0]}
        size={[w, 0.045, d]}
        color="#202827"
        material="glass"
        radius={0.012}
      />
      {Array.from({ length: burners }, (_, i) => {
        const row = Math.floor(i / columns),
          column = i % columns;
        const x = (column - (columns - 1) / 2) * w * 0.31,
          z = (row - (Math.ceil(burners / columns) - 1) / 2) * d * 0.38;
        return (
          <group key={i}>
            <mesh position={[x, cooktop ? h * 0.83 : h * 0.95, z]}>
              <cylinderGeometry
                args={[
                  Math.min(w, d) * (i % 2 ? 0.1 : 0.13),
                  Math.min(w, d) * (i % 2 ? 0.1 : 0.13),
                  0.018,
                  24,
                ]}
              />
              <meshStandardMaterial
                color="#151b1a"
                metalness={0.65}
                roughness={0.35}
              />
            </mesh>
            <mesh
              position={[x, cooktop ? h * 0.85 : h * 0.97, z]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <torusGeometry
                args={[Math.min(w, d) * (i % 2 ? 0.07 : 0.09), 0.009, 8, 20]}
              />
              <meshStandardMaterial
                color="#68716e"
                metalness={0.85}
                roughness={0.25}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function SinkModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const faucet = item.definitionId.includes("faucet");
  if (faucet)
    return (
      <group>
        <mesh castShadow position={[0, h * 0.55, 0]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[w * 0.85, w * 0.1, 12, 30, Math.PI]} />
          <meshStandardMaterial
            color="#67706d"
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
        <mesh castShadow position={[-w * 0.42, h * 0.2, 0]}>
          <cylinderGeometry args={[w * 0.11, w * 0.14, h * 0.4, 18]} />
          <meshStandardMaterial
            color="#67706d"
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
      </group>
    );
  const double = item.definitionId.includes("double");
  return (
    <group>
      <Part
        item={item}
        position={[0, h * 0.42, 0]}
        size={[w, h * 0.84, d]}
        material="wood"
        radius={0.018}
      />
      <Part
        item={item}
        position={[0, h * 0.88, 0]}
        size={[w * 1.03, 0.075, d * 1.03]}
        color={item.secondaryColor}
        material="porcelain"
        radius={0.018}
      />
      {Array.from({ length: double ? 2 : 1 }, (_, i) => {
        const x = double ? (i ? -0.25 : 0.25) * w : 0;
        return (
          <group key={i}>
            <Part
              item={item}
              position={[x, h * 0.91, 0]}
              size={[w * (double ? 0.38 : 0.58), 0.055, d * 0.55]}
              color="#82918f"
              material="metal"
              radius={0.04}
            />
            <mesh position={[x, h * 0.945, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <torusGeometry
                args={[Math.min(w, d) * (double ? 0.13 : 0.19), 0.012, 10, 32]}
              />
              <meshStandardMaterial
                color="#d8dfdd"
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
          </group>
        );
      })}
      <mesh castShadow position={[0, h * 1.1, -d * 0.25]}>
        <torusGeometry args={[Math.min(w, d) * 0.16, 0.018, 10, 28, Math.PI]} />
        <meshStandardMaterial
          color="#606966"
          metalness={0.9}
          roughness={0.18}
        />
      </mesh>
    </group>
  );
}

function RugModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d } = item;
  const round = item.name.toLowerCase().includes("redond");
  if (round)
    return (
      <group>
        <mesh
          receiveShadow
          position={[0, 0.012, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[w * 0.5, 48]} />
          <meshStandardMaterial color={item.color} roughness={1} />
        </mesh>
        <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[w * 0.39, w * 0.44, 48]} />
          <meshStandardMaterial color={item.secondaryColor} roughness={1} />
        </mesh>
      </group>
    );
  return (
    <group>
      <Part
        item={item}
        position={[0, 0.015, 0]}
        size={[w, 0.03, d]}
        material="fabric"
        radius={0.025}
      />
      <Part
        item={item}
        position={[0, 0.032, 0]}
        size={[w * 0.88, 0.008, d * 0.88]}
        color={item.secondaryColor}
        material="fabric"
        radius={0.02}
      />
      {[-0.25, 0.25].map((x) => (
        <Part
          key={x}
          item={item}
          position={[x * w, 0.038, 0]}
          size={[0.018, 0.006, d * 0.78]}
          color="#efe2ce"
          material="fabric"
          radius={0.003}
        />
      ))}
    </group>
  );
}

function LightModel({ item }: { item: FurnitureInstance }) {
  const { width: w, height: h } = item;
  const ceiling = item.placementType === "ceiling";
  const table = item.placementType === "surface";
  const stemHeight = ceiling ? h * 0.45 : table ? h * 0.55 : h * 0.68;
  return (
    <group>
      <mesh castShadow position={[0, ceiling ? h * 0.75 : stemHeight / 2, 0]}>
        <cylinderGeometry args={[0.018, 0.024, stemHeight, 12]} />
        <meshStandardMaterial
          color={item.color}
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>
      <mesh castShadow position={[0, ceiling ? h * 0.32 : h * 0.8, 0]}>
        <coneGeometry args={[w * 0.45, h * 0.3, 32, 1, true]} />
        <meshPhysicalMaterial
          color={item.secondaryColor}
          roughness={0.72}
          side={2}
        />
      </mesh>
      <mesh position={[0, ceiling ? h * 0.27 : h * 0.76, 0]}>
        <sphereGeometry args={[w * 0.12, 18, 12]} />
        <meshStandardMaterial
          color="#fff0bd"
          emissive="#ffc95a"
          emissiveIntensity={0.65}
          roughness={0.35}
        />
      </mesh>
      {!ceiling && (
        <mesh castShadow position={[0, 0.025, 0]}>
          <cylinderGeometry args={[w * 0.34, w * 0.38, 0.05, 28]} />
          <meshStandardMaterial
            color={item.color}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>
      )}
    </group>
  );
}

function ApplianceModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item;
  const id = item.definitionId,
    microwave = /microwave|micro-ondas|oven|forno/.test(id),
    hood = /hood|coifa|extractor|depurador/.test(id);
  if (hood)
    return (
      <group>
        <Part
          item={item}
          position={[0, h * 0.18, 0]}
          size={[w, h * 0.34, d]}
          material="metal"
          radius={0.025}
        />
        <Part
          item={item}
          position={[0, h * 0.61, d * 0.12]}
          size={[w * 0.24, h * 0.72, d * 0.3]}
          material="metal"
          radius={0.018}
        />
        {[-0.22, 0.22].map((x) => (
          <mesh key={x} position={[x * w, h * 0.08, d * 0.28]}>
            <cylinderGeometry args={[w * 0.06, w * 0.06, 0.018, 20]} />
            <meshStandardMaterial
              color="#fff1bd"
              emissive="#ffd06a"
              emissiveIntensity={0.7}
            />
          </mesh>
        ))}
      </group>
    );
  if (microwave)
    return (
      <group>
        <Part
          item={item}
          position={[0, h / 2, 0]}
          size={[w, h, d]}
          material="metal"
          radius={0.035}
        />
        <Part
          item={item}
          position={[-w * 0.1, h * 0.53, d * 0.505]}
          size={[w * 0.68, h * 0.67, 0.025]}
          color="#26302f"
          material="glass"
          radius={0.025}
        />
        <Part
          item={item}
          position={[w * 0.36, h * 0.54, d * 0.52]}
          size={[w * 0.17, h * 0.62, 0.025]}
          color="#394240"
          material="metal"
          radius={0.012}
        />
        {[-0.08, 0.08].map((y) => (
          <mesh key={y} position={[w * 0.36, h * (0.54 + y), d * 0.55]}>
            <cylinderGeometry args={[w * 0.025, w * 0.025, 0.018, 16]} />
            <meshStandardMaterial
              color="#c7d0cd"
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        ))}
        <MetalHandle
          position={[w * 0.22, h * 0.52, d * 0.56]}
          length={h * 0.45}
        />
      </group>
    );
  const round = /coffee|cafeteira|blender|liquidificador|kettle|chaleira/.test(
    id,
  );
  return round ? (
    <group>
      <mesh castShadow position={[0, h * 0.45, 0]}>
        <cylinderGeometry args={[w * 0.34, w * 0.42, h * 0.72, 24]} />
        <meshPhysicalMaterial
          color={item.color}
          roughness={0.32}
          clearcoat={0.45}
        />
      </mesh>
      <Part
        item={item}
        position={[0, h * 0.83, 0]}
        size={[w * 0.72, h * 0.16, d * 0.72]}
        color={item.secondaryColor}
        material="metal"
        radius={0.035}
      />
    </group>
  ) : (
    <group>
      <Part
        item={item}
        position={[0, h / 2, 0]}
        size={[w, h, d]}
        material="metal"
        radius={0.04}
      />
      <Part
        item={item}
        position={[0, h * 0.55, d * 0.51]}
        size={[w * 0.7, h * 0.34, 0.02]}
        color="#26302f"
        material="glass"
        radius={0.018}
      />
    </group>
  );
}

function SanitaryModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item,
    suspended = item.definitionId.includes("suspenso"),
    smart = /smart|inteligente/.test(item.definitionId);
  return (
    <group>
      <mesh
        castShadow
        receiveShadow
        position={[0, h * 0.3, d * 0.08]}
        scale={[1, 1, 1.25]}
      >
        <cylinderGeometry args={[w * 0.42, w * 0.32, h * 0.48, 32]} />
        <meshPhysicalMaterial
          color={item.color}
          roughness={0.18}
          clearcoat={0.72}
        />
      </mesh>
      <mesh
        castShadow
        position={[0, h * 0.53, d * 0.12]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[w * 0.34, w * 0.075, 14, 36]} />
        <meshPhysicalMaterial color="#f4f3ee" roughness={0.2} clearcoat={0.7} />
      </mesh>
      <Part
        item={item}
        position={[0, h * 0.57, d * 0.12]}
        size={[w * 0.68, 0.035, d * 0.62]}
        color="#f2f1ec"
        material="porcelain"
        radius={0.06}
      />
      {!suspended && (
        <Part
          item={item}
          position={[0, h * 0.72, d * 0.33]}
          size={[w * 0.78, h * 0.52, d * 0.28]}
          material="porcelain"
          radius={0.055}
        />
      )}
      <mesh
        position={[
          0,
          h * (suspended ? 0.72 : 0.9),
          d * (suspended ? 0.3 : 0.48),
        ]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[w * 0.055, w * 0.055, 0.02, 20]} />
        <meshStandardMaterial
          color={smart ? "#84b8c2" : "#aeb6b3"}
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function WasherModel({ item }: { item: FurnitureInstance }) {
  const { width: w, depth: d, height: h } = item,
    stacked = item.definitionId.includes("empilh");
  const doors = stacked ? 2 : 1;
  return (
    <group>
      <Part
        item={item}
        position={[0, h / 2, 0]}
        size={[w, h, d]}
        color={item.color}
        material="metal"
        radius={0.045}
      />
      {Array.from({ length: doors }, (_, i) => {
        const y = h * (doors === 2 ? (i ? 0.73 : 0.28) : 0.48);
        return (
          <group key={i}>
            <mesh position={[0, y, d * 0.51]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[w * 0.29, w * 0.29, 0.035, 36]} />
              <meshPhysicalMaterial
                color="#273534"
                roughness={0.08}
                transmission={0.3}
                transparent
                opacity={0.78}
              />
            </mesh>
            <mesh position={[0, y, d * 0.54]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[w * 0.3, w * 0.045, 14, 36]} />
              <meshStandardMaterial
                color="#aeb8b5"
                metalness={0.78}
                roughness={0.24}
              />
            </mesh>
          </group>
        );
      })}
      <Part
        item={item}
        position={[0, h * 0.88, d * 0.52]}
        size={[w * 0.8, h * 0.1, 0.02]}
        color="#333e3c"
        material="glass"
        radius={0.014}
      />
    </group>
  );
}

function ElectronicsModel({
  item,
  definition,
}: {
  item: FurnitureInstance;
  definition: FurnitureDefinition;
}) {
  const { width: w, depth: d, height: h } = item,
    tv =
      definition.kind === "tv" || /monitor|televis|tv-/.test(item.definitionId),
    wall = /quadro|painel|divisoria/.test(item.definitionId);
  if (tv || wall)
    return (
      <group>
        <Part
          item={item}
          position={[0, h / 2, 0]}
          size={[w, h, Math.max(0.025, d)]}
          color="#202827"
          material="glass"
          radius={0.025}
        />
        {tv && (
          <>
            <mesh castShadow position={[0, -h * 0.08, 0]}>
              <cylinderGeometry args={[0.025, 0.035, h * 0.22, 12]} />
              <meshStandardMaterial
                color="#303735"
                metalness={0.75}
                roughness={0.25}
              />
            </mesh>
            <Part
              item={item}
              position={[0, -h * 0.2, 0]}
              size={[w * 0.36, 0.025, d * 0.7]}
              color="#303735"
              material="metal"
              radius={0.01}
            />
          </>
        )}
      </group>
    );
  return (
    <group>
      <Part
        item={item}
        position={[0, h / 2, 0]}
        size={[w, h, d]}
        color={item.color}
        material="metal"
        radius={0.025}
      />
      <Part
        item={item}
        position={[0, h * 0.56, d * 0.51]}
        size={[w * 0.7, h * 0.32, 0.02]}
        color="#1e2928"
        material="glass"
        radius={0.012}
      />
      {[-0.25, 0, 0.25].map((x) => (
        <mesh key={x} position={[x * w, h * 0.2, d * 0.54]}>
          <cylinderGeometry args={[w * 0.025, w * 0.025, 0.015, 12]} />
          <meshStandardMaterial color="#a9b4b0" metalness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function MirrorOrCurtain({
  item,
  definition,
}: {
  item: FurnitureInstance;
  definition: FurnitureDefinition;
}) {
  const { width: w, depth: d, height: h } = item;
  if (definition.kind === "mirror")
    return (
      <group>
        <Part
          item={item}
          position={[0, h / 2, 0]}
          size={[w, h, Math.max(0.025, d)]}
          color="#50615d"
          material="metal"
          radius={
            item.name.toLowerCase().includes("redond")
              ? Math.min(w, h) * 0.45
              : 0.025
          }
        />
        <Part
          item={item}
          position={[0, h / 2, d * 0.58]}
          size={[w * 0.92, h * 0.94, 0.015]}
          material="glass"
          radius={0.02}
        />
      </group>
    );
  if (definition.kind === "shelf")
    return (
      <group>
        {[0.08, 0.36, 0.64, 0.92].map((y) => (
          <Part
            key={y}
            item={item}
            position={[0, h * y, 0]}
            size={[w, 0.045, d]}
            material="wood"
            radius={0.01}
          />
        ))}
        {[-0.47, 0.47].map((x) => (
          <Part
            key={x}
            item={item}
            position={[x * w, h * 0.5, 0]}
            size={[0.045, h, d]}
            color={item.secondaryColor}
            material="metal"
            radius={0.008}
          />
        ))}
      </group>
    );
  return (
    <group>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh
          key={i}
          castShadow
          position={[
            -w / 2 + ((i + 0.5) * w) / 12,
            h / 2,
            Math.sin(i) * d * 0.16,
          ]}
        >
          <boxGeometry args={[(w / 12) * 0.84, h, d]} />
          <meshStandardMaterial
            color={i % 2 ? item.color : item.secondaryColor}
            roughness={0.95}
          />
        </mesh>
      ))}
      <mesh castShadow position={[0, h, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, w * 1.08, 14]} />
        <meshStandardMaterial
          color="#3d4442"
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

export function FurnitureProcedural3D({
  item,
  definition,
}: {
  item: FurnitureInstance;
  definition: FurnitureDefinition;
}) {
  if (
    ![item.width, item.depth, item.height].every(
      (value) => Number.isFinite(value) && value > 0,
    )
  )
    return null;
  const kind = definition.kind;
  if (kind === "sofa") return <SofaModel item={item} />;
  if (kind === "bed") return <BedModel item={item} />;
  if (kind === "wardrobe") return <WardrobeModel item={item} />;
  if (kind === "cabinet") return <CabinetModel item={item} />;
  if (kind === "storage")
    return <RackOrStorage item={item} definition={definition} />;
  if (kind === "table" || kind === "desk") return <TableModel item={item} />;
  if (kind === "chair") return <ChairModel item={item} />;
  if (kind === "plant") return <PlantModel item={item} />;
  if (kind === "decor") return <DecorModel item={item} />;
  if (kind === "refrigerator") return <RefrigeratorModel item={item} />;
  if (kind === "stove") return <StoveModel item={item} />;
  if (kind === "sink") return <SinkModel item={item} />;
  if (kind === "rug") return <RugModel item={item} />;
  if (kind === "light") return <LightModel item={item} />;
  if (kind === "appliance") return <ApplianceModel item={item} />;
  if (kind === "sanitary") return <SanitaryModel item={item} />;
  if (kind === "washer") return <WasherModel item={item} />;
  if (kind === "electronics" || kind === "tv")
    return <ElectronicsModel item={item} definition={definition} />;
  if (kind === "mirror" || kind === "curtain" || kind === "shelf")
    return <MirrorOrCurtain item={item} definition={definition} />;
  return null;
}
