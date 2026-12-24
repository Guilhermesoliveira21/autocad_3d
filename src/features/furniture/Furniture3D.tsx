import { SceneModel } from "./components/SceneModel";
import { shapePieces } from "../geometry/roomShape";
import { VerticalGeometry } from "../vertical/VerticalGeometry";
import { vertical, openingsFor, type Rectangle } from "../vertical/model";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { EffectComposer } from "postprocessing";
import { RenderCapture, RenderStudioPanel, type RenderRequest, type RenderResult } from "../editor3d/studio/RenderStudio";
import { importLocalModel, LOCAL_MODEL_DEFINITION } from "../editor3d/studio/localModel";
import { useSurfaceMap } from "../materials/hooks/useSurfaceMap";
import { useMaterialAssetUrl } from "../materials/hooks/useMaterialAssetUrl";
import { Canvas, useFrame } from "@react-three/fiber";
import { SceneEffects } from "../editor3d/components/SceneEffects";
import { SceneLighting, StudioGround, DecorativeLights, type VisualLightingPreset } from "../editor3d/components/SceneLighting";
import { ModelFallback } from "./components/ModelFallback";
import {
  ContactShadows,
  Edges,
  Grid,
  OrbitControls,
  RoundedBox,
  TransformControls,
} from "@react-three/drei";
import {
  CanvasTexture,
  BoxGeometry,
  PlaneGeometry,
  Color,
  RepeatWrapping,
  Vector2,
  Shape,
  SRGBColorSpace,
  type Group,
} from "three";
import {
  activeProject,
  usePlanStore,
  DEFAULT_WALL_BASEBOARD,
  DEFAULT_WALL_TOP_CAP,
} from "../../store";
import type {
  ElectricalPoint,
  FurnitureInstance,
  Point,
  Project,
  Wall,
  WallOpening,
  WallSurfaceMaterial,
} from "../../types";
import { getDefinition } from "./catalog";
import { Dimensions3D } from "../dimensions/Dimensions3D";
import { findClosedWallPolygons } from "../walls/wallGeometry";
import { isRenderableOpening } from "../construction/openingGeometry";
import { PlannedFurnitureGeometry } from "../custom-furniture/models/PlannedFurnitureModel";
import { plannedConfigFromItem } from "../custom-furniture/utils/plannedConfig";
import {
  furnitureMaterialProfile,
  wallMaterialProfile,
  materialDetailProfile,
} from "../editor3d/materialProfiles";
import "../editor3d/editor3d.css";
import {
  projectRotationToScene,
  projectToScene,
  sceneRotationToProject,
  sceneToProject,
} from "../editor3d/utils/coordinateConverter";
import {
  Editor3DToolbar,
  type Editor3DTool,
} from "../editor3d/components/Editor3DToolbar";
import {
  GraphicsQualitySelector,
  getGraphicsQualityProfile,
} from "../editor3d/components/GraphicsQualitySelector";
import { useKeyboardShortcuts3D } from "../editor3d/hooks/useKeyboardShortcuts3D";
import { ObjectPlacementPreview } from "../editor3d/components/ObjectPlacementPreview";
import { useFurnitureDrag3D } from "./hooks/useFurnitureDrag3D";
import { FurnitureGLTF } from "./components/FurnitureGLTF";
import { FurnitureProcedural3D } from "./components/FurnitureProcedural3D";
import { PlannedFurniturePlacementPreview } from "../custom-furniture/components/PlannedFurniturePlacementPreview";
import { defaultFurnitureLayer, isEntityVisible } from "../layers/layerModel";
import { AreaGround3D } from "../areas/AreaGround3D";
import { calculateProjectBounds } from "../geometry/projectBounds";
import { SceneCameraController } from "../editor3d/components/SceneCameraController";
import { ScenePerformanceMonitor } from "../editor3d/components/ScenePerformanceMonitor";
import { SceneViewControls } from "../editor3d/components/SceneViewControls";
import type {
  CameraMode,
  SceneMetrics,
  WallDisplayMode,
} from "../editor3d/types";
import { getRendererConfig, GRAPHICS_SHADOWS } from "../editor3d/rendererConfig";
import { GraphicsErrorBoundary, GraphicsRecoveryPanel, WebGLContextGuard } from "../editor3d/components/GraphicsRecovery";

const EMPTY_ELECTRICAL_POINTS: ElectricalPoint[] = [];
const visibleProjectCache = new WeakMap<Project, Project>();
const visibleProject3D = (project: Project) => {
  const cached = visibleProjectCache.get(project);
  if (cached) return cached;
  const walls = project.walls.filter((item) =>
      isEntityVisible(project, item, "walls", "3d"),
    ),
    rooms = project.rooms.filter((item) =>
      isEntityVisible(project, item, "floors", "3d"),
    ),
    value = {
      ...project,
      walls,
      rooms,
      furniture: (project.furniture ?? []).filter((item) =>
        isEntityVisible(project, item, defaultFurnitureLayer(item), "3d"),
      ),
      openings: (project.openings ?? []).filter((item) =>
        isEntityVisible(
          project,
          item,
          item.kind === "door" ? "doors" : "windows",
          "3d",
        ),
      ),
    };
  visibleProjectCache.set(project, value);
  return value;
};
const PresentationContext = createContext(false);
const FurnitureMaterialContext = createContext({
  roughness: 0.64,
  metalness: 0,
  clearcoat: 0.08,
  clearcoatRoughness: 0.4,
});

function BoxPart({
  position,
  scale,
  color,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
}) {
  const radius = Math.max(0.004, Math.min(scale[0], scale[1], scale[2]) * 0.08),
    material = useContext(FurnitureMaterialContext);
  return (
    <RoundedBox
      castShadow
      receiveShadow
      position={position}
      args={scale}
      radius={radius}
      smoothness={3}
    >
      <meshPhysicalMaterial color={color} {...material} />
    </RoundedBox>
  );
}
function PolygonFloor({ points }: { points: Point[] }) {
  const shape = useMemo(() => {
    const value = new Shape();
    points.forEach((point, index) =>
      index ? value.lineTo(point.x, -point.y) : value.moveTo(point.x, -point.y),
    );
    value.closePath();
    return value;
  }, [points]);
  return (
    <mesh
      receiveShadow
      position={[0, -0.02, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <shapeGeometry args={[shape]} />
      <meshStandardMaterial color="#dce8e5" roughness={0.88} />
    </mesh>
  );
}
function RoomFloor({
  room, holes = [],
}: {
  room: ReturnType<typeof activeProject>["rooms"][number];
  holes?: Rectangle[];
}) {
  const presenting = useContext(PresentationContext);
  const selected = usePlanStore(
      (state) =>
        !presenting && state.selected?.type === "room" && state.selected.id === room.id,
    ),
    setSelected = usePlanStore((state) => state.setSelected),
    [hovered, setHovered] = useState(false);
  const texture = useMemo(() => {
    if (!room.floorFinish) return null;
    const floor = room.floorFinish,
      canvas = document.createElement("canvas"),
      context = canvas.getContext("2d");
    canvas.width = canvas.height = 256;
    if (!context) return null;
    context.scale(2, 2);
    context.fillStyle = floor.color;
    context.fillRect(0, 0, 128, 128);
    const family = `${floor.name} ${floor.materialId}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    let seed = 7919;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    // Subtle tonal variation, rather than a flat painted tile.
    for (let i = 0; i < 900; i++) {
      context.fillStyle = random() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.045)";
      context.fillRect(random()*128, random()*128, 1+random()*3, 1+random()*2);
    }
    if (/madeira|carvalho|freijo|laminado|vinil/.test(family)) {
      for(let i=0;i<75;i++) {const y=random()*128;context.strokeStyle=`rgba(35,20,9,${0.025+random()*0.095})`;context.lineWidth=0.3+random()*0.7;context.beginPath();context.moveTo(0,y);context.bezierCurveTo(40,y+random()*5-2.5,90,y+random()*5-2.5,128,y);context.stroke();}
    } else if (/marmore|carrara|calacata/.test(family)) {
      for(let i=0;i<6;i++) {const x=random()*160-16;context.strokeStyle="rgba(70,74,78,0.13)";context.lineWidth=0.3+random()*1.1;context.beginPath();context.moveTo(x,0);context.bezierCurveTo(x+35,35,x-30,90,x+20,128);context.stroke();}
    }
    context.strokeStyle = floor.groutColor;
    context.lineWidth = Math.max(
      1,
      (floor.groutWidth / Math.max(0.01, floor.tileWidth)) * 128,
    );
    context.strokeRect(0, 0, 128, 128);
    context.beginPath();
    if (floor.pattern === "brick" || floor.pattern === "alternating") {
      context.moveTo(64, 0);
      context.lineTo(64, 3);
      context.moveTo(64, 125);
      context.lineTo(64, 128);
      if (floor.pattern === "alternating") {
        context.moveTo(0, 64);
        context.lineTo(128, 64);
      }
    }
    if (floor.pattern === "herringbone") {
      for (let offset = -128; offset < 256; offset += 32) {
        context.moveTo(offset, 128);
        context.lineTo(offset + 128, 0);
        context.moveTo(offset, 0);
        context.lineTo(offset + 128, 128);
      }
    }
    if (floor.pattern === "chevron") {
      for (let y = 0; y <= 128; y += 32) {
        context.moveTo(0, y + 16);
        context.lineTo(64, y - 16);
        context.lineTo(128, y + 16);
      }
    }
    context.stroke();
    const value = new CanvasTexture(canvas);
    value.colorSpace = SRGBColorSpace;
    value.wrapS = value.wrapT = RepeatWrapping;
    value.anisotropy = 8;
    value.repeat.set(
      room.width / Math.max(0.01, floor.tileWidth),
      room.length / Math.max(0.01, floor.tileLength),
    );
    value.rotation =
      ((floor.rotation + (floor.pattern === "diagonal" ? 45 : 0)) * Math.PI) /
      180;
    value.center.set(0.5, 0.5);
    return value;
  }, [room.floorFinish, room.width, room.length]);
  useEffect(() => () => texture?.dispose(), [texture]);
  const floor = room.floorFinish;
  const floorMap = useSurfaceMap(floor?.textureAssetId, texture, true);
  const floorNormal = useSurfaceMap(floor?.normalAssetId, texture);
  const floorRoughness = useSurfaceMap(floor?.roughnessAssetId, texture);
  const floorNormalScale = floor?.pbr?.normalScale ?? 1;
  const polished = /polido/i.test(room.floorFinish?.finish ?? "");
  const pieces=useMemo(()=>shapePieces(room,holes).map(r=>{const geometry=new PlaneGeometry(r.width,r.length);const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(r.x-room.x+uv.getX(i)*r.width)/room.width,1-(r.y-room.y+(1-uv.getY(i))*r.length)/room.length);return {r,geometry};}),[room,holes]);
  useEffect(()=>()=>pieces.forEach(p=>p.geometry.dispose()),[pieces]);
  return <>{pieces.map(({r,geometry},i)=>(
    <mesh key={i} geometry={geometry}
      receiveShadow
      position={[r.x + r.width / 2, 0.001, r.y + r.length / 2]}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={(event) => {
        event.stopPropagation();
        if (!presenting) setSelected({ type: "room", id: room.id });
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        if (!presenting) setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <meshPhysicalMaterial
        map={floorMap ?? texture}
        normalMap={floorNormal}
        normalScale={new Vector2(floorNormalScale, floorNormalScale)}
        roughnessMap={floorRoughness}
        metalness={floor?.pbr?.metalness ?? 0}
        color={room.floorFinish ? "#ffffff" : room.color}
        roughness={floorRoughness ? 1 : Math.max(0.12, Math.min(1, room.floorFinish?.roughness ?? 0.88))}
        bumpMap={floorNormal ? null : (floorMap ?? texture)}
        bumpScale={Math.min(.02, floor?.pbr?.bumpScale ?? (polished ? 0.00012 : 0.00065))}
        clearcoat={floor?.pbr?.clearcoat ?? (polished ? 0.7 : 0.08)}
        clearcoatRoughness={floor?.pbr?.clearcoatRoughness ?? (polished ? 0.12 : 0.5)}
        emissive={selected ? "#168b67" : !presenting && hovered ? "#315248" : "#000000"}
        emissiveIntensity={selected ? 0.16 : !presenting && hovered ? 0.06 : 0}
      />
      {selected && <Edges color="#1ac58b" lineWidth={2} />}
    </mesh>
  ))}</>;
}
function FurnitureModel({
  item,
  transformMode = "translate",
  active = true,
  directDrag = false,
  onDraggingChange = () => undefined,
}: {
  item: FurnitureInstance;
  transformMode?: "translate" | "rotate" | "scale";
  active?: boolean;
  directDrag?: boolean;
  onDraggingChange?: (dragging: boolean) => void;
}) {
  const presenting = useContext(PresentationContext);
  const selected = usePlanStore(
      (state) =>
        !presenting && state.selected?.type === "furniture" && state.selected.id === item.id,
    ),
    translationSnap = usePlanStore((state) => state.transformSnap),
    rotationSnap = usePlanStore((state) => state.rotationSnap),
    setSelected = usePlanStore((state) => state.setSelected),
    beginInteraction = usePlanStore((state) => state.beginInteraction),
    previewTransform = usePlanStore((state) => state.previewFurnitureTransform),
    commitInteraction = usePlanStore((state) => state.commitInteraction),
    update = usePlanStore((state) => state.updateFurniture),
    group = useRef<Group>(null);
  const definition = getDefinition(item.definitionId),
    kind = definition?.kind,
    w = item.width,
    d = item.depth,
    h = item.height;
  const doors = Math.max(
    1,
    Number(item.customProperties?.doors ?? (kind === "wardrobe" ? 4 : 2)),
  );
  const config = plannedConfigFromItem(item),
    materialProfile = furnitureMaterialProfile(item),
    profile = {
      roughness: materialProfile.roughness,
      metalness: materialProfile.metalness,
      clearcoat: materialProfile.clearcoat,
      clearcoatRoughness: materialProfile.clearcoatRoughness,
    };
  const dragHandlers = useFurnitureDrag3D({
    item,
    objectRef: group,
    enabled: directDrag,
    onDraggingChange,
  });
  const proceduralContent = (() => {
    if (definition?.category === "Cenários") return <SceneModel item={item}/>;
    if (item.definitionId === LOCAL_MODEL_DEFINITION) return <BoxPart position={[0,h/2,0]} scale={[w,h,d]} color={item.color}/>;
    if (item.customProperties?.planned === true)
      return (
        <PlannedFurnitureGeometry
          config={config}
          onToggleDoors={() =>
            update(item.id, {
              customProperties: {
                ...item.customProperties,
                doorOpen:
                  Number(item.customProperties?.doorOpen ?? 0) > 0 ? 0 : 95,
              },
            })
          }
          onToggleDrawers={() =>
            update(item.id, {
              customProperties: {
                ...item.customProperties,
                drawerOpen:
                  Number(item.customProperties?.drawerOpen ?? 0) > 0 ? 0 : 0.65,
              },
            })
          }
        />
      );
    if (
      definition &&
      [
        "sofa",
        "bed",
        "wardrobe",
        "cabinet",
        "storage",
        "table",
        "desk",
        "chair",
        "plant",
        "decor",
        "refrigerator",
        "stove",
        "sink",
        "rug",
        "light",
      ].includes(definition.kind)
    )
      return <FurnitureProcedural3D item={item} definition={definition} />;
    if (kind === "sofa") {
      const seats = Math.max(1, Math.round(w / 0.75)),
        seatWidth = (w * 0.78) / seats;
      return (
        <>
          <BoxPart
            position={[0, h * 0.2, 0]}
            scale={[w * 0.88, h * 0.28, d * 0.8]}
            color={item.color}
          />
          {Array.from({ length: seats }, (_, i) => {
            const x = -w * 0.39 + seatWidth * (i + 0.5);
            return (
              <group key={i}>
                <BoxPart
                  position={[x, h * 0.39, -d * 0.06]}
                  scale={[seatWidth * 0.92, h * 0.18, d * 0.62]}
                  color={item.color}
                />
                <BoxPart
                  position={[x, h * 0.66, d * 0.29]}
                  scale={[seatWidth * 0.9, h * 0.42, d * 0.16]}
                  color={item.secondaryColor}
                />
              </group>
            );
          })}
          <BoxPart
            position={[-w * 0.455, h * 0.43, 0]}
            scale={[w * 0.09, h * 0.5, d * 0.9]}
            color={item.secondaryColor}
          />
          <BoxPart
            position={[w * 0.455, h * 0.43, 0]}
            scale={[w * 0.09, h * 0.5, d * 0.9]}
            color={item.secondaryColor}
          />
          {[-0.38, 0.38].flatMap((x) =>
            [-0.3, 0.3].map((z) => (
              <BoxPart
                key={`${x}-${z}`}
                position={[x * w, h * 0.035, z * d]}
                scale={[0.055, 0.07, 0.055]}
                color="#4c4037"
              />
            )),
          )}
        </>
      );
    }
    if (kind === "bed")
      return (
        <>
          <BoxPart
            position={[0, h * 0.2, 0]}
            scale={[w, h * 0.25, d]}
            color={item.secondaryColor}
          />
          <BoxPart
            position={[0, h * 0.43, 0]}
            scale={[w * 0.96, h * 0.22, d * 0.94]}
            color="#f1eee7"
          />
          <BoxPart
            position={[0, h * 0.58, d * 0.12]}
            scale={[w * 0.94, h * 0.08, d * 0.68]}
            color={item.color}
          />
          <BoxPart
            position={[0, h * 0.68, -d * 0.46]}
            scale={[w, h * 0.72, d * 0.08]}
            color={item.secondaryColor}
          />
          <BoxPart
            position={[-w * 0.23, h * 0.65, -d * 0.28]}
            scale={[w * 0.4, h * 0.13, d * 0.22]}
            color="#faf8f2"
          />
          <BoxPart
            position={[w * 0.23, h * 0.65, -d * 0.28]}
            scale={[w * 0.4, h * 0.13, d * 0.22]}
            color="#faf8f2"
          />
          {[-0.44, 0.44].flatMap((x) =>
            [-0.42, 0.42].map((z) => (
              <BoxPart
                key={`${x}-${z}`}
                position={[x * w, 0.04, z * d]}
                scale={[0.055, 0.08, 0.055]}
                color="#55473d"
              />
            )),
          )}
        </>
      );
    if (kind === "table")
      return (
        <>
          <BoxPart
            position={[0, h, 0]}
            scale={[w, 0.08, d]}
            color={item.color}
          />
          {[
            [-0.42, -0.4],
            [0.42, -0.4],
            [-0.42, 0.4],
            [0.42, 0.4],
          ].map(([x, z], i) => (
            <BoxPart
              key={i}
              position={[w * x, h * 0.48, d * z]}
              scale={[0.07, h * 0.9, 0.07]}
              color={item.secondaryColor}
            />
          ))}
        </>
      );
    if (kind === "chair")
      return (
        <>
          <BoxPart
            position={[0, h * 0.48, 0]}
            scale={[w, 0.1, d]}
            color={item.color}
          />
          <BoxPart
            position={[0, h * 0.76, -d * 0.43]}
            scale={[w, h * 0.52, 0.1]}
            color={item.secondaryColor}
          />
          <BoxPart
            position={[-w * 0.38, h * 0.22, -d * 0.36]}
            scale={[0.05, h * 0.45, 0.05]}
            color="#57483b"
          />
          <BoxPart
            position={[w * 0.38, h * 0.22, -d * 0.36]}
            scale={[0.05, h * 0.45, 0.05]}
            color="#57483b"
          />
          <BoxPart
            position={[-w * 0.38, h * 0.22, d * 0.36]}
            scale={[0.05, h * 0.45, 0.05]}
            color="#57483b"
          />
          <BoxPart
            position={[w * 0.38, h * 0.22, d * 0.36]}
            scale={[0.05, h * 0.45, 0.05]}
            color="#57483b"
          />
        </>
      );
    if (kind === "plant")
      return (
        <>
          <mesh castShadow position={[0, h * 0.18, 0]}>
            <cylinderGeometry args={[w * 0.24, w * 0.18, h * 0.36, 16]} />
            <meshStandardMaterial color="#9b6847" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={i}
              castShadow
              position={[
                Math.cos(i) * w * 0.16,
                h * (0.5 + (i % 2) * 0.12),
                Math.sin(i) * d * 0.16,
              ]}
              rotation={[0, i, 0.5]}
            >
              <sphereGeometry args={[w * 0.2, 12, 8]} />
              <meshStandardMaterial color={item.color} />
            </mesh>
          ))}
        </>
      );
    if (kind === "light")
      return (
        <>
          <mesh position={[0, h * 0.75, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, h * 0.5, 10]} />
            <meshStandardMaterial color={item.color} />
          </mesh>
          <mesh position={[0, h, 0]} castShadow>
            <coneGeometry args={[w * 0.45, h * 0.35, 20, 1, true]} />
            <meshStandardMaterial
              color="#e7d49c"
              emissive="#6f5b22"
              emissiveIntensity={0.2}
            />
          </mesh>
        </>
      );
    if (kind === "rug")
      return (
        <BoxPart
          position={[0, 0.015, 0]}
          scale={[w, 0.03, d]}
          color={item.color}
        />
      );
    if (kind === "sanitary")
      return (
        <>
          <BoxPart
            position={[0, h * 0.45, -d * 0.3]}
            scale={[w, h * 0.5, d * 0.32]}
            color={item.color}
          />
          <mesh position={[0, h * 0.35, d * 0.1]} castShadow>
            <cylinderGeometry args={[w * 0.45, w * 0.34, h * 0.38, 20]} />
            <meshStandardMaterial color={item.color} />
          </mesh>
        </>
      );
    if (kind === "tv")
      return (
        <>
          <BoxPart
            position={[0, h * 0.58, 0]}
            scale={[w * 0.98, h * 0.92, Math.max(0.035, d * 0.55)]}
            color="#1f2524"
          />
          <BoxPart
            position={[0, h * 0.58, d * 0.3]}
            scale={[w * 0.91, h * 0.82, 0.018]}
            color="#55777b"
          />
          <BoxPart
            position={[0, h * 0.08, 0]}
            scale={[w * 0.06, h * 0.18, d * 0.45]}
            color="#343b39"
          />
          <BoxPart
            position={[0, 0.015, d * 0.02]}
            scale={[w * 0.38, 0.03, d * 0.72]}
            color="#343b39"
          />
        </>
      );
    if (kind === "storage" || kind === "cabinet" || kind === "wardrobe")
      return (
        <>
          <BoxPart
            position={[0, h / 2, 0]}
            scale={[w, h, d]}
            color={item.color}
          />
          {Array.from({ length: doors }, (_, i) => {
            const doorWidth = w / doors,
              x = -w / 2 + doorWidth * (i + 0.5);
            return (
              <group key={i}>
                <BoxPart
                  position={[x, h * 0.56, d * 0.505]}
                  scale={[doorWidth * 0.96, h * 0.82, 0.025]}
                  color={i % 2 ? item.secondaryColor : item.color}
                />
                <mesh
                  position={[
                    x + (i < doors / 2 ? 0.06 : -0.06),
                    h * 0.55,
                    d * 0.54,
                  ]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <cylinderGeometry args={[0.012, 0.012, h * 0.18, 8]} />
                  <meshStandardMaterial color="#303735" metalness={0.7} />
                </mesh>
              </group>
            );
          })}
          <BoxPart
            position={[0, h * 0.13, d * 0.52]}
            scale={[w * 0.94, h * 0.2, 0.035]}
            color={item.secondaryColor}
          />
          {[-0.42, 0.42].map((x) => (
            <BoxPart
              key={x}
              position={[x * w, 0.04, 0]}
              scale={[0.06, 0.08, d * 0.78]}
              color="#4b4239"
            />
          ))}
        </>
      );
    if (kind === "refrigerator")
      return (
        <>
          <BoxPart
            position={[0, h / 2, 0]}
            scale={[w, h, d]}
            color={item.color}
          />
          <BoxPart
            position={[-w * 0.25, h * 0.66, d * 0.505]}
            scale={[w * 0.49, h * 0.64, 0.025]}
            color={item.color}
          />
          <BoxPart
            position={[w * 0.25, h * 0.66, d * 0.505]}
            scale={[w * 0.49, h * 0.64, 0.025]}
            color={item.secondaryColor}
          />
          <BoxPart
            position={[0, h * 0.18, d * 0.505]}
            scale={[w * 0.98, h * 0.27, 0.025]}
            color={item.color}
          />
          {[-0.09, 0.09].map((x) => (
            <BoxPart
              key={x}
              position={[x, h * 0.68, d * 0.55]}
              scale={[0.025, h * 0.34, 0.025]}
              color="#626b69"
            />
          ))}
        </>
      );
    if (kind === "stove")
      return (
        <>
          <BoxPart
            position={[0, h * 0.45, 0]}
            scale={[w, h * 0.9, d]}
            color={item.color}
          />
          <BoxPart
            position={[0, h * 0.92, 0]}
            scale={[w, 0.05, d]}
            color="#252c2a"
          />
          {[-0.25, 0.25].flatMap((x) =>
            [-0.25, 0.25].map((z) => (
              <mesh key={`${x}-${z}`} position={[x * w, h * 0.96, z * d]}>
                <cylinderGeometry
                  args={[
                    Math.min(w, d) * 0.13,
                    Math.min(w, d) * 0.13,
                    0.025,
                    18,
                  ]}
                />
                <meshStandardMaterial color="#151a19" metalness={0.5} />
              </mesh>
            )),
          )}
          <BoxPart
            position={[0, h * 0.43, d * 0.505]}
            scale={[w * 0.74, h * 0.48, 0.03]}
            color="#374847"
          />
        </>
      );
    if (kind === "sink")
      return (
        <>
          <BoxPart
            position={[0, h * 0.42, 0]}
            scale={[w, h * 0.84, d]}
            color={item.color}
          />
          <BoxPart
            position={[0, h * 0.88, 0]}
            scale={[w, 0.08, d]}
            color={item.secondaryColor}
          />
          <mesh position={[0, h * 0.89, 0]}>
            <boxGeometry args={[w * 0.58, 0.08, d * 0.55]} />
            <meshStandardMaterial color="#819392" />
          </mesh>
          <mesh position={[0, h * 1.05, -d * 0.25]}>
            <torusGeometry
              args={[Math.min(w, d) * 0.13, 0.018, 8, 18, Math.PI]}
            />
            <meshStandardMaterial color="#596462" metalness={0.8} />
          </mesh>
        </>
      );
    if (kind === "washer" || kind === "appliance" || kind === "electronics")
      return (
        <>
          <BoxPart
            position={[0, h / 2, 0]}
            scale={[w, h, d]}
            color={item.color}
          />
          <mesh
            position={[0, h * 0.48, d * 0.51]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry
              args={[Math.min(w, h) * 0.28, Math.min(w, h) * 0.28, 0.035, 24]}
            />
            <meshStandardMaterial color="#60787a" metalness={0.25} />
          </mesh>
          <mesh
            position={[0, h * 0.48, d * 0.54]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry
              args={[Math.min(w, h) * 0.19, Math.min(w, h) * 0.19, 0.04, 24]}
            />
            <meshPhysicalMaterial color="#a9cacc" transparent opacity={0.55} />
          </mesh>
          <BoxPart
            position={[-w * 0.2, h * 0.82, d * 0.53]}
            scale={[w * 0.32, 0.035, 0.025]}
            color="#35413e"
          />
        </>
      );
    if (kind === "shelf")
      return (
        <>
          {[-0.47, 0.47].map((x) => (
            <BoxPart
              key={x}
              position={[x * w, h / 2, 0]}
              scale={[w * 0.06, h, d]}
              color={item.color}
            />
          ))}
          {[0.05, 0.36, 0.68, 0.97].map((y) => (
            <BoxPart
              key={y}
              position={[0, y * h, 0]}
              scale={[w, 0.055, d]}
              color={item.color}
            />
          ))}
          <BoxPart
            position={[-w * 0.25, h * 0.19, 0]}
            scale={[w * 0.22, h * 0.25, d * 0.75]}
            color={item.secondaryColor}
          />
          <BoxPart
            position={[w * 0.24, h * 0.52, 0]}
            scale={[w * 0.3, h * 0.18, d * 0.78]}
            color={item.secondaryColor}
          />
        </>
      );
    if (kind === "mirror")
      return (
        <>
          <BoxPart
            position={[0, h / 2, 0]}
            scale={[w, h, 0.035]}
            color="#34403d"
          />
          <BoxPart
            position={[0, h / 2, d * 0.15]}
            scale={[w * 0.91, h * 0.92, 0.018]}
            color="#9fc5c8"
          />
        </>
      );
    if (kind === "curtain")
      return (
        <>
          {[-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42].map((x) => (
            <mesh key={x} position={[x * w, h / 2, 0]}>
              <cylinderGeometry args={[w * 0.075, w * 0.075, h, 10]} />
              <meshStandardMaterial color={item.color} roughness={0.9} />
            </mesh>
          ))}
          <BoxPart
            position={[0, h + 0.03, 0]}
            scale={[w, 0.035, 0.035]}
            color="#555f5c"
          />
        </>
      );
    return (
      <>
        <BoxPart
          position={[0, h / 2, 0]}
          scale={[w, h, d]}
          color={item.color}
        />
        <BoxPart
          position={[0, h * 0.72, d * 0.505]}
          scale={[w * 0.75, 0.025, 0.02]}
          color={item.secondaryColor}
        />
      </>
    );
  })();
  const localAssetId = typeof item.customProperties?.localModelAssetId === "string" ? item.customProperties.localModelAssetId : null;
  const localUrl = useMaterialAssetUrl(localAssetId);
  const modelUrl = localUrl ?? definition?.model3D;
  const hasExternalModel =
    item.customProperties?.planned !== true &&
    typeof modelUrl === "string" &&
    modelUrl.trim().length > 0 &&
    !modelUrl.startsWith("procedural:") &&
    (!!localUrl || definition?.modelFormat === "gltf" || definition?.modelFormat === "glb");

  const content =
    hasExternalModel && modelUrl ? (
      <ModelFallback key={modelUrl} fallback={proceduralContent}>
        <Suspense fallback={proceduralContent}>
          <FurnitureGLTF item={item} url={modelUrl} />
        </Suspense>
      </ModelFallback>
    ) : (
      proceduralContent
    );
  const position = projectToScene(item.x, item.y, item.elevation),
    visual = (
      <group
        ref={group}
        position={[position.x, position.y, position.z]}
        rotation={[0, projectRotationToScene(item.rotation), 0]}
        scale={[item.flipX ? -1 : 1, 1, item.flipY ? -1 : 1]}
        {...dragHandlers}
        onClick={(event) => {
          event.stopPropagation();
          if (!presenting) setSelected({ type: "furniture", id: item.id });
        }}
      >
        <FurnitureMaterialContext.Provider value={profile}>
          {content}
        </FurnitureMaterialContext.Provider>
        {selected && (
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w + 0.08, h + 0.08, d + 0.08]} />
            <meshBasicMaterial color="#24c98a" transparent opacity={0.08} />
            <Edges color="#19a875" lineWidth={2} />
          </mesh>
        )}
      </group>
    );
  if (!selected || !active) return visual;
  return (
    <TransformControls
      mode={transformMode}
      translationSnap={translationSnap || undefined}
      rotationSnap={rotationSnap ? (rotationSnap * Math.PI) / 180 : undefined}
      showX={transformMode !== "rotate"}
      showY
      showZ={transformMode !== "rotate"}
      onMouseDown={beginInteraction}
      onObjectChange={() => {
        const object = group.current;
        if (!object) return;
        if (transformMode === "scale") {
          const sx = Math.abs(object.scale.x),
            sy = Math.abs(object.scale.y),
            sz = Math.abs(object.scale.z);
          object.scale.set(item.flipX ? -1 : 1, 1, item.flipY ? -1 : 1);
          previewTransform(item.id, {
            width: Math.max(0.1, item.width * sx),
            height: Math.max(0.02, item.height * sy),
            depth: Math.max(0.1, item.depth * sz),
          });
          return;
        }
        const point = sceneToProject(object.position);
        previewTransform(item.id, {
          ...point,
          rotation: sceneRotationToProject(object.rotation.y),
        });
      }}
      onMouseUp={commitInteraction}
    >
      {visual}
    </TransformControls>
  );
}

// Procedural surface maps; no network or paid assets required.
function useWallSurfaceTexture(
  surface: WallSurfaceMaterial,
  width: number,
  height: number,
  x: number,
  y: number,
  mirrored: boolean,
) {
  const texture = useMemo(() => {
    const material = surface.material
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const tile = /porcelanato|ceramica|azulejo/.test(material);
    const slat = /ripad/.test(material);
    const cement = /cimento|concreto/.test(material);
    const brick = /tijolo/.test(material);
    const marble = /marmore/.test(material);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#f5f5f5";
    ctx.fillRect(0, 0, 256, 256);
    let seed = 123456;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const pixels = ctx.getImageData(0, 0, 256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = Math.round(random() * (cement ? 30 : 7));
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 250 - n;
    }
    ctx.putImageData(pixels, 0, 0);
    const tileWidth = Math.max(
      0.05,
      surface.tileWidth ?? (brick ? 0.24 : slat ? 0.09 : tile ? 0.6 : 1),
    );
    const tileHeight = Math.max(
      0.05,
      surface.tileHeight ?? (brick ? 0.08 : tile ? 0.6 : 1),
    );
    if (tile || brick) {
      // The map is multiplied by the wall color; grout is therefore tinted too.
      const grout = new Color(surface.groutColor || "#d8d2c8");
      ctx.fillStyle = grout.getStyle();
      const gx = Math.min(
        30,
        Math.max(0, (surface.groutWidth / tileWidth) * 256),
      );
      const gy = Math.min(
        30,
        Math.max(0, (surface.groutWidth / tileHeight) * 256),
      );
      ctx.fillRect(0, 0, gx, 256);
      ctx.fillRect(0, 0, 256, gy);
    }
    if (slat) {
      ctx.fillStyle = "#676767";
      ctx.fillRect(0, 0, 36, 256);
    }
    if (marble) {
      ctx.strokeStyle = "#b7b7b7";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 80 - 40, 0);
        ctx.bezierCurveTo(i * 80 + 60, 80, i * 80 - 60, 160, i * 80 + 20, 256);
        ctx.stroke();
      }
    }
    const value = new CanvasTexture(canvas);
    value.colorSpace = SRGBColorSpace;
    value.wrapS = value.wrapT = RepeatWrapping;
    value.anisotropy = 8;
    const scale = Math.max(0.1, surface.scale || 1);
    const sx = (scale * (surface.transform?.repeatX ?? 1)) / tileWidth;
    const sy = (scale * (surface.transform?.repeatY ?? 1)) / tileHeight;
    // Transform world-aligned coordinates in texture space, including rotation.
    const angle =
      (((surface.rotation || 0) + (surface.transform?.rotation ?? 0)) *
        Math.PI) /
      180;
    const flipX = (mirrored ? -1 : 1) * (surface.transform?.flipX ? -1 : 1);
    const flipY = surface.transform?.flipY ? -1 : 1;
    const c = Math.cos(angle),
      sn = Math.sin(angle);
    const left = x - width / 2,
      bottom = y - height / 2;
    const originX = mirrored ? left + width : left;
    value.matrixAutoUpdate = false;
    value.matrix.set(
      c * sx * width * flipX,
      sn * sy * height * flipY,
      c * sx * originX * (surface.transform?.flipX ? -1 : 1) +
        sn * sy * bottom * flipY,
      -sn * sx * width * flipX,
      c * sy * height * flipY,
      -sn * sx * originX * (surface.transform?.flipX ? -1 : 1) +
        c * sy * bottom * flipY,
      0,
      0,
      1,
    );
    return value;
  }, [
    surface.material,
    surface.tileWidth,
    surface.tileHeight,
    surface.groutColor,
    surface.groutWidth,
    surface.scale,
    surface.rotation,
    surface.transform,
    width,
    height,
    x,
    y,
    mirrored,
  ]);
  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

function WallSegmentMaterials({
  wall,
  selected,
  previewFace,
  preview,
  cutTop = false,
  segment,
}: {
  wall: Wall;
  selected: boolean;
  previewFace?: "front" | "back" | null;
  preview?: WallSurfaceMaterial | null;
  cutTop?: boolean;
  segment: { x: number; y: number; w: number; h: number };
}) {
  const base = wallMaterialProfile(wall),
    fallback: WallSurfaceMaterial = {
      color: wall.color,
      material: wall.material,
      finish: "Fosco",
      roughness: base.roughness,
      scale: 1,
      rotation: 0,
      groutColor: "#d8d2c8",
      groutWidth: 0.002,
    },
    front =
      previewFace === "front" && preview
        ? preview
        : (wall.faceMaterials?.front ?? fallback),
    back =
      previewFace === "back" && preview
        ? preview
        : (wall.faceMaterials?.back ?? fallback);
  const frontMap = useWallSurfaceTexture(
    front,
    segment.w,
    segment.h,
    segment.x,
    segment.y,
    false,
  );
  const backMap = useWallSurfaceTexture(
    back,
    segment.w,
    segment.h,
    segment.x,
    segment.y,
    true,
  );
  const frontImage=useSurfaceMap(front.textureAssetId,frontMap,true),backImage=useSurfaceMap(back.textureAssetId,backMap,true);
  const frontNormal=useSurfaceMap(front.normalAssetId,frontMap),backNormal=useSurfaceMap(back.normalAssetId,backMap);
  const frontRoughness=useSurfaceMap(front.roughnessAssetId,frontMap),backRoughness=useSurfaceMap(back.roughnessAssetId,backMap);
  const cap = wall.topCap ?? DEFAULT_WALL_TOP_CAP;
  const useCap = cutTop && cap.enabled;
  return (
    <>
      {[0, 1, 2, 3].map((index) => (
        <meshPhysicalMaterial
          key={index}
          attach={`material-${index}`}
          color={index === 2 && useCap ? cap.color : base.color}
          roughness={
            index === 2 && useCap ? (cap.roughness ?? 0.88) : base.roughness
          }
          metalness={index === 2 && useCap ? 0 : base.metalness}
          clearcoat={index === 2 && useCap ? 0 : base.clearcoat}
          clearcoatRoughness={base.clearcoatRoughness}
        />
      ))}
      <meshPhysicalMaterial
        attach="material-4"
        color={frontImage ? "#ffffff" : front.color}
        map={frontImage ?? frontMap}
        normalMap={frontNormal}
        normalScale={new Vector2(front.pbr?.normalScale ?? 1, front.pbr?.normalScale ?? 1)}
        roughnessMap={frontRoughness}
        bumpMap={frontNormal ? null : (frontImage ?? frontMap)}
        bumpScale={Math.min(.02, front.pbr?.bumpScale ?? materialDetailProfile(front.material).bumpScale)}
        roughness={frontRoughness ? 1 : (front.pbr?.roughness ?? front.roughness)}
        metalness={front.pbr?.metalness ?? 0}
        clearcoat={
          front.pbr?.clearcoat ?? Math.max(0, (1 - front.roughness) * 0.35)
        }
        clearcoatRoughness={front.pbr?.clearcoatRoughness ?? 0.6}
        emissive={selected || previewFace === "front" ? "#15956d" : "#000000"}
        emissiveIntensity={previewFace === "front" ? 0.2 : selected ? 0.12 : 0}
      />
      <meshPhysicalMaterial
        attach="material-5"
        color={backImage ? "#ffffff" : back.color}
        map={backImage ?? backMap}
        normalMap={backNormal}
        normalScale={new Vector2(back.pbr?.normalScale ?? 1, back.pbr?.normalScale ?? 1)}
        roughnessMap={backRoughness}
        bumpMap={backNormal ? null : (backImage ?? backMap)}
        bumpScale={Math.min(.02, back.pbr?.bumpScale ?? materialDetailProfile(back.material).bumpScale)}
        roughness={backRoughness ? 1 : (back.pbr?.roughness ?? back.roughness)}
        metalness={back.pbr?.metalness ?? 0}
        clearcoat={
          back.pbr?.clearcoat ?? Math.max(0, (1 - back.roughness) * 0.35)
        }
        clearcoatRoughness={back.pbr?.clearcoatRoughness ?? 0.6}
        emissive={selected || previewFace === "back" ? "#15956d" : "#000000"}
        emissiveIntensity={previewFace === "back" ? 0.2 : selected ? 0.12 : 0}
      />
    </>
  );
}

// Join compatible wall endpoints in plan, without adding overlapping meshes.
const fullWallHeight = (wall: Wall) => wall.height;
type WallMiters = { start: number; end: number };

function wallEndpointMiters(
  wall: Wall,
  walls: Wall[],
  openings: WallOpening[],
  heightOf: (wall: Wall) => number,
): WallMiters {
  const result = { start: 0, end: 0 };
  const tolerance = 0.001;
  const close = (a: Point, b: Point) =>
    Math.hypot(a.x - b.x, a.y - b.y) <= tolerance;
  const length = Math.hypot(
    wall.end.x - wall.start.x,
    wall.end.y - wall.start.y,
  );
  if (length < tolerance || !(wall.thickness > 0)) return result;
  for (const endpoint of ["start", "end"] as const) {
    const point = wall[endpoint];
    const other = wall[endpoint === "start" ? "end" : "start"];
    const neighbors = walls.filter(
      (candidate) =>
        candidate.id !== wall.id &&
        (close(candidate.start, point) || close(candidate.end, point)),
    );
    // Leave T/X junctions and incompatible wall heights unchanged.
    if (neighbors.length !== 1) continue;
    const neighbor = neighbors[0];
    if (
      Math.abs(neighbor.thickness - wall.thickness) > 0.00001 ||
      Math.abs(heightOf(neighbor) - heightOf(wall)) > tolerance
    )
      continue;
    const neighborStart = close(neighbor.start, point);
    const next = neighborStart ? neighbor.end : neighbor.start;
    const origin = neighborStart ? neighbor.start : neighbor.end;
    const nl = Math.hypot(next.x - origin.x, next.y - origin.y);
    if (nl < tolerance) continue;
    const ax = (other.x - point.x) / length,
      az = (other.y - point.y) / length;
    const bx = (next.x - origin.x) / nl,
      bz = (next.y - origin.y) / nl;
    const cross = ax * bz - az * bx;
    if (Math.abs(cross) < 0.2) continue;
    const slope = (1 + ax * bx + az * bz) / cross;
    if (Math.abs(slope) > 2) continue;
    const reach = Math.abs(slope) * (wall.thickness / 2 + 0.05) + tolerance;
    if (Math.min(length, nl) < reach * 4) continue;
    const nearOpening = (candidate: Wall, atStart: boolean, len: number) =>
      openings.some(
        (opening) =>
          opening.wallId === candidate.id &&
          (atStart ? opening.offset : 1 - opening.offset) * len -
            opening.width / 2 <=
            reach,
      );
    if (
      nearOpening(wall, endpoint === "start", length) ||
      nearOpening(neighbor, neighborStart, nl)
    )
      continue;
    result[endpoint] = slope;
  }
  return result;
}

function JoinedWallBox({
  width,
  height,
  depth,
  startSlope,
  endSlope,
  zOffset = 0,
}: {
  width: number;
  height: number;
  depth: number;
  startSlope: number;
  endSlope: number;
  zOffset?: number;
}) {
  const geometry = useMemo(() => {
    const box = new BoxGeometry(width, height, depth);
    const positions = box.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i) + zOffset;
      positions.setX(i, x + z * (x < 0 ? startSlope : endSlope));
    }
    positions.needsUpdate = true;
    box.computeVertexNormals();
    box.computeBoundingBox();
    box.computeBoundingSphere();
    return box;
  }, [width, height, depth, startSlope, endSlope, zOffset]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" dispose={null} />;
}

function WallWithOpenings({
  wall,
  openings,
  visualHeight = wall.height,
  visibleWalls,
  heightOf = fullWallHeight,
}: {
  wall: Wall;
  openings: WallOpening[];
  visualHeight?: number;
  visibleWalls: Wall[];
  heightOf?: (wall: Wall) => number;
}) {
  const wallProject = usePlanStore(activeProject);
  const miters = useMemo(
    () =>
      wallEndpointMiters(
        wall,
        visibleWalls,
        wallProject.openings ?? [],
        heightOf,
      ),
    [wall, visibleWalls, wallProject.openings, heightOf],
  );
  const allElectricalPoints = (
    wallProject.electricalPoints ?? EMPTY_ELECTRICAL_POINTS
  ).filter((point) =>
    isEntityVisible(
      wallProject,
      point,
      point.kind === "light" ? "lighting" : "electrical",
      "3d",
    ),
  );
  const updateElectricalPoint = usePlanStore(
    (state) => state.updateElectricalPoint,
  );
  const electricalPoints = allElectricalPoints.filter(
    (point) => point.wallId === wall.id,
  );
  const presenting = useContext(PresentationContext);
  const selected = usePlanStore(
      (state) =>
        !presenting && state.selected?.type === "wall" && state.selected.id === wall.id,
    ),
    paintMode = usePlanStore((state) => !presenting && state.editor3DTool === "paint"),
    paintBrush = usePlanStore((state) => state.wallPaintBrush),
    setSelected = usePlanStore((state) => state.setSelected),
    setSelectedWallFace = usePlanStore((state) => state.setSelectedWallFace),
    updateWallFace = usePlanStore((state) => state.updateWallFace),
    [previewFace, setPreviewFace] = useState<"front" | "back" | null>(null);
  const displayHeight = Math.max(0.12, Math.min(wall.height, visualHeight)),
    dx = wall.end.x - wall.start.x,
    dz = wall.end.y - wall.start.y,
    length = Math.hypot(dx, dz),
    segments: Array<{ x: number; y: number; w: number; h: number }> = [];
  const validOpenings = openings.filter((opening) =>
    isRenderableOpening(opening, wall),
  );
  // Divide a parede em faixas sem sobrepor aberturas.
  const cuts = validOpenings
    .map((opening) => ({
      left: Math.max(
        -length / 2,
        (opening.offset - 0.5) * length - opening.width / 2,
      ),
      right: Math.min(
        length / 2,
        (opening.offset - 0.5) * length + opening.width / 2,
      ),
      bottom: Math.max(0, opening.sillHeight),
      top: Math.min(displayHeight, opening.sillHeight + opening.height),
    }))
    .filter((cut) => cut.right > cut.left && cut.top > cut.bottom);
  const xs = [
    ...new Set([
      -length / 2,
      length / 2,
      ...cuts.flatMap((c) => [c.left, c.right]),
    ]),
  ].sort((a, b) => a - b);
  const ys = [
    ...new Set([0, displayHeight, ...cuts.flatMap((c) => [c.bottom, c.top])]),
  ].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const w = xs[i + 1] - xs[i],
      x = (xs[i + 1] + xs[i]) / 2;
    if (w <= 0.00001) continue;
    let start: number | null = null;
    for (let j = 0; j < ys.length - 1; j++) {
      const y = (ys[j] + ys[j + 1]) / 2;
      const solid = !cuts.some(
        (c) => x > c.left && x < c.right && y > c.bottom && y < c.top,
      );
      if (solid && start === null) start = ys[j];
      if (start !== null && (!solid || j === ys.length - 2)) {
        const end = solid ? ys[j + 1] : ys[j];
        if (end - start > 0.00001)
          segments.push({ x, y: (start + end) / 2, w, h: end - start });
        start = null;
      }
    }
  }
  // Rodapé de 10 cm, interrompido nas portas e em aberturas baixas.
  const cutView = displayHeight < wall.height - 0.001;
  const trimSegments = segments.filter((s) => s.y - s.h / 2 < 0.00001);
  return (
    <group
      position={[
        (wall.start.x + wall.end.x) / 2,
        0,
        (wall.start.y + wall.end.y) / 2,
      ]}
      rotation={[0, -Math.atan2(dz, dx), 0]}
    >
      {segments.map((s, i) => (
        <mesh
          key={i}
          castShadow
          receiveShadow
          position={[s.x, s.y, 0]}
          onPointerMove={(event) => {
            if (paintMode) {
              event.stopPropagation();
              setPreviewFace(
                (event.face?.normal.z ?? 0) >= 0 ? "front" : "back",
              );
            }
          }}
          onPointerOut={() => paintMode && setPreviewFace(null)}
          onClick={(event) => {
            event.stopPropagation();
            if (presenting) return;
            const face = (event.face?.normal.z ?? 0) >= 0 ? "front" : "back";
            if (paintMode && paintBrush)
              updateWallFace(wall.id, face, paintBrush);
            setSelected({ type: "wall", id: wall.id });
            setSelectedWallFace(face);
          }}
        >
          <JoinedWallBox
            width={s.w}
            height={s.h}
            depth={wall.thickness}
            startSlope={
              Math.abs(s.x - s.w / 2 + length / 2) < 0.00001 ? miters.start : 0
            }
            endSlope={
              Math.abs(s.x + s.w / 2 - length / 2) < 0.00001 ? miters.end : 0
            }
          />
          <WallSegmentMaterials
            wall={wall}
            selected={selected}
            previewFace={!presenting && paintMode ? previewFace : null}
            preview={paintBrush}
            segment={s}
            cutTop={
              cutView && Math.abs(s.y + s.h / 2 - displayHeight) < 0.00001
            }
          />
          {(!presenting && (selected || previewFace)) && (
            <Edges color="#1ac58b" lineWidth={1.5} />
          )}
        </mesh>
      ))}
      {trimSegments.flatMap((s, i) =>
        [-1, 1].map((side) => {
          const trim =
            wall.baseboards?.[side === 1 ? "front" : "back"] ??
            DEFAULT_WALL_BASEBOARD;
          if (!trim.enabled) return null;
          const height = Math.min(trim.height, s.h, displayHeight);
          const trimDepth = trim.thickness;
          if (!(height > 0 && trimDepth > 0)) return null;
          return (
            <mesh
              key={`trim-${i}-${side}`}
              position={[
                s.x,
                height / 2,
                side * (wall.thickness / 2 + trimDepth / 2),
              ]}
              castShadow
              receiveShadow
              raycast={() => null}
            >
              <JoinedWallBox
                width={s.w}
                height={height}
                depth={trimDepth}
                zOffset={side * (wall.thickness / 2 + trimDepth / 2)}
                startSlope={
                  Math.abs(s.x - s.w / 2 + length / 2) < 0.00001
                    ? miters.start
                    : 0
                }
                endSlope={
                  Math.abs(s.x + s.w / 2 - length / 2) < 0.00001
                    ? miters.end
                    : 0
                }
              />
              <meshStandardMaterial color={trim.color} roughness={0.72} />
            </mesh>
          );
        }),
      )}
      {validOpenings
        .filter(
          (opening) =>
            opening.sillHeight + opening.height <= displayHeight + 0.001,
        )
        .map((opening) => (
          <OpeningModel
            key={opening.id}
            opening={opening}
            length={length}
            thickness={wall.thickness}
          />
        ))}
      {electricalPoints
        .filter((point) => point.elevation + point.height / 2 <= displayHeight)
        .map((point) => (
          <ElectricalModel
            key={point.id}
            point={point}
            length={length}
            thickness={wall.thickness}
            powered={
              point.kind === "light" &&
              allElectricalPoints.some(
                (control) =>
                  control.kind === "switch" &&
                  control.isOn &&
                  control.linkedLightIds.includes(point.id),
              )
            }
            onToggle={() =>
              !presenting && point.kind === "switch" &&
              updateElectricalPoint(point.id, { isOn: !point.isOn })
            }
          />
        ))}
    </group>
  );
}
function ElectricalModel({
  point,
  length,
  thickness,
  powered,
  onToggle,
}: {
  point: ElectricalPoint;
  length: number;
  thickness: number;
  powered: boolean;
  onToggle: () => void;
}) {
  const x = (point.offset - 0.5) * length,
    z = (point.side === "inside" ? 1 : -1) * (thickness / 2 + 0.012),
    width = point.width,
    height = point.height;
  return (
    <group
      position={[x, point.elevation, z]}
      rotation={[0, point.side === "inside" ? 0 : Math.PI, 0]}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
    >
      <mesh castShadow>
        <boxGeometry args={[width, height, 0.025]} />
        <meshStandardMaterial
          color={point.kind === "light" && powered ? "#fff2a8" : point.color}
          emissive={point.kind === "light" && powered ? "#ffd34d" : "#000000"}
          emissiveIntensity={powered ? 1.8 : 0}
          roughness={0.55}
        />
      </mesh>
      {point.kind === "outlet" || point.kind === "equipment" ? (
        <>
          {[-0.025, 0.025].map((value) => (
            <mesh key={value} position={[value, 0, 0.015]}>
              <cylinderGeometry args={[0.008, 0.008, 0.012, 10]} />
              <meshStandardMaterial color="#263432" />
            </mesh>
          ))}
        </>
      ) : point.kind === "switch" ? (
        <mesh
          position={[0, 0, 0.016]}
          rotation={[point.isOn ? -0.12 : 0.12, 0, 0]}
        >
          <boxGeometry args={[0.055, 0.07, 0.01]} />
          <meshStandardMaterial color={point.isOn ? "#8fd0a8" : "#dde4e1"} />
        </mesh>
      ) : point.kind === "panel" ? (
        Array.from({ length: 4 }, (_, index) => (
          <mesh
            key={index}
            position={[0, height * 0.3 - index * height * 0.2, 0.016]}
          >
            <boxGeometry args={[width * 0.75, 0.025, 0.01]} />
            <meshStandardMaterial color="#4f5d59" />
          </mesh>
        ))
      ) : (
        <mesh position={[0, 0, 0.016]}>
          <circleGeometry args={[0.035, 18]} />
          <meshStandardMaterial color={powered ? "#fff2a8" : "#3978a8"} />
        </mesh>
      )}
      {powered && (
        <pointLight
          position={[0, 0, 0.25]}
          color="#ffe7a0"
          intensity={18}
          distance={6}
          decay={2}
        />
      )}
    </group>
  );
}
function OpeningModel({
  opening,
  length,
  thickness,
}: {
  opening: WallOpening;
  length: number;
  thickness: number;
}) {
  const x = (opening.offset - 0.5) * length;
  if (opening.kind === "window")
    return (
      <group position={[x, opening.sillHeight + opening.height / 2, 0]}>
        <mesh
          castShadow
          receiveShadow
          position={[0, -opening.height / 2 - 0.012, 0]}
        >
          <boxGeometry args={[opening.width + 0.06, 0.024, thickness + 0.08]} />
          <meshStandardMaterial color="#dedbd3" roughness={0.48} />
        </mesh>
        <BoxPart
          position={[0, opening.height / 2 - 0.035, 0]}
          scale={[opening.width, 0.07, thickness + 0.04]}
          color={opening.color}
        />
        <BoxPart
          position={[0, -opening.height / 2 + 0.035, 0]}
          scale={[opening.width, 0.07, thickness + 0.04]}
          color={opening.color}
        />
        <BoxPart
          position={[-opening.width / 2 + 0.035, 0, 0]}
          scale={[0.07, opening.height, thickness + 0.04]}
          color={opening.color}
        />
        <BoxPart
          position={[opening.width / 2 - 0.035, 0, 0]}
          scale={[0.07, opening.height, thickness + 0.04]}
          color={opening.color}
        />
        <mesh position={[0, 0, 0]}>
          <boxGeometry
            args={[Math.max(.01, opening.width - 0.09), Math.max(.01, opening.height - 0.09), 0.018]}
          />
          <meshPhysicalMaterial
            color="#a9dbe1"
            transparent
            opacity={Math.max(0.12, 1 - opening.transparency)}
            roughness={0.055}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.08}
            ior={1.52}
          />
        </mesh>
        {[-1,1].map(side=><group key={`window-trim-${side}`} position={[0,0,side*(thickness/2+.015)]}>
          {[-1,1].map(edge=><BoxPart key={edge} position={[edge*(opening.width/2+.018),0,0]} scale={[.036,opening.height+.072,.025]} color={opening.color}/>)}
          {[-1,1].map(edge=><BoxPart key={`horizontal-${edge}`} position={[0,edge*(opening.height/2+.018),0]} scale={[opening.width,.036,.025]} color={opening.color}/>)}
        </group>)}
        {Array.from({ length: opening.leaves - 1 }, (_, i) => (
          <BoxPart
            key={i}
            position={[
              -opening.width / 2 + (opening.width / opening.leaves) * (i + 1),
              0,
              0,
            ]}
            scale={[0.035, opening.height - 0.08, 0.04]}
            color={opening.color}
          />
        ))}
      </group>
    );
  const casing = Math.min(0.045, opening.width / 12);
  const frameColor = opening.color;
  return (
    <group>
      <DoorLeaf opening={opening} x={x} />
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[x, opening.sillHeight, side * (thickness / 2 + 0.012)]}
        >
          {[-1, 1].map((edge) => (
            <mesh
              key={edge}
              castShadow
              receiveShadow
              position={[
                edge * (opening.width / 2 + casing / 2),
                opening.height / 2,
                0,
              ]}
            >
              <boxGeometry args={[casing, opening.height, 0.024]} />
              <meshStandardMaterial color={frameColor} roughness={0.65} />
            </mesh>
          ))}
          <mesh
            castShadow
            receiveShadow
            position={[0, opening.height + casing / 2, 0]}
          >
            <boxGeometry args={[opening.width + casing * 2, casing, 0.024]} />
            <meshStandardMaterial color={frameColor} roughness={0.65} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
function DoorLeaf({
  opening,
  x,
}: {
  opening: Extract<WallOpening, { kind: "door" }>;
  x: number;
}) {
  const leaf = useRef<Group>(null),
    direction = opening.openingSide === "left" ? 1 : -1,
    hinge =
      opening.openingSide === "left" ? -opening.width / 2 : opening.width / 2,
    target = (direction * opening.openAngle * Math.PI) / 180;
  useFrame((_, delta) => {
    if (leaf.current)
      leaf.current.rotation.y +=
        (target - leaf.current.rotation.y) * Math.min(1, delta * 8);
  });
  return (
    <group position={[x, opening.sillHeight, 0]}>
      <group ref={leaf} position={[hinge, 0, 0]}>
        <mesh
          castShadow
          position={[(direction * opening.width) / 2, opening.height / 2, 0]}
        >
          <boxGeometry args={[opening.width, opening.height, 0.045]} />
          <meshStandardMaterial
            color={opening.color}
            roughness={opening.material.includes("Vidro") ? 0.1 : 0.72}
            transparent={opening.material.includes("Vidro")}
            opacity={opening.material.includes("Vidro") ? 0.45 : 1}
          />
        </mesh>
      </group>
    </group>
  );
}

export function Editor3DInteractive({ onReturn2D }: { onReturn2D?: () => void } = {}) {
  const project = usePlanStore((state) =>
      visibleProject3D(activeProject(state)),
    ),
    dimensionSettings = usePlanStore((state) => state.dimensionSettings),
    selected = usePlanStore((state) => state.selected),
    selectedWallFace = usePlanStore((state) => state.selectedWallFace),
    setSelected = usePlanStore((state) => state.setSelected),
    addFurniture = usePlanStore((state) => state.addFurniture),
    editorQuality = usePlanStore((state) => state.graphicsQuality ?? "balanced"),
    tool = usePlanStore((state) => state.editor3DTool),
    setTool = usePlanStore((state) => state.setEditor3DTool),
    setGraphicsQuality = usePlanStore((state) => state.setGraphicsQuality),
    setPaintBrush = usePlanStore((state) => state.setWallPaintBrush),
    pendingPlanned = usePlanStore((state) => state.pendingPlannedFurniture),
    placePendingPlanned = usePlanStore(
      (state) => state.placePendingPlannedFurniture,
    ),
    setPlanTool = usePlanStore((state) => state.setTool),
    [pendingFurniture, setPendingFurniture] = useState<string | null>(null),
    [draggingFurniture, setDraggingFurniture] = useState(false);
  const changeTool = useCallback(
    (next: Editor3DTool) => {
      if (next === "paint") {
        const wall =
            selected?.type === "wall"
              ? project.walls.find((item) => item.id === selected.id)
              : undefined,
          base =
            wall && selectedWallFace
              ? wall.faceMaterials?.[selectedWallFace]
              : undefined;
        setPaintBrush(
          wall
            ? (base ?? {
                color: wall.color,
                material: wall.material,
                finish: "Fosco",
                roughness: 0.86,
                scale: 1,
                rotation: 0,
                groutColor: "#d8d2c8",
                groutWidth: 0.002,
              })
            : null,
        );
      }
      setTool(next);
    },
    [project.walls, selected, selectedWallFace, setPaintBrush, setTool],
  );
  const [studio, setStudio] = useState(false);
  const [rendererKey, setRendererKey] = useState(0);
  const [graphicsFailure, setGraphicsFailure] = useState<string | null>(null);
  const [exposure, setExposure] = useState(1);
  const [request, setRequest] = useState<RenderRequest | null>(null);
  const [result, setResult] = useState<RenderResult | null>(null);
  const [importStatus, setImportStatus] = useState("");
  const [importing, setImporting] = useState(false);
  const inputModel = useRef<HTMLInputElement>(null);
  const composer = useRef<EffectComposer>(null);
  const quality = studio ? "ultra" : editorQuality;
  const busy = !!request && result?.id !== request.id;
  const [cameraMode, setCameraMode] = useState<CameraMode>("perspective"),
    [wallMode, setWallMode] = useState<WallDisplayMode>("full"),
    [presentation, setPresentation] = useState(false),
    [lighting, setLighting] = useState<VisualLightingPreset>("studio"),
    [refitKey, setRefitKey] = useState(0),
    [metrics, setMetrics] = useState<SceneMetrics>({
      fps: 0,
      drawCalls: 0,
      triangles: 0,
      textures: 0,
      geometries: 0,
    });
  const retryRenderer = useCallback(() => {
    setGraphicsFailure(null);
    setRendererKey((value) => value + 1);
  }, []);
  const reduceGraphicsQuality = useCallback(() => {
    setGraphicsQuality("performance");
    setStudio(false);
    setPresentation(false);
    retryRenderer();
  }, [retryRenderer, setGraphicsQuality]);
  const building = useMemo(()=>vertical(project),[project]);
  const floorHoles = useMemo(()=>openingsFor(building,building.activeId),[building]);
  const bounds = useMemo(() => calculateProjectBounds(project), [project]),
    inferredPolygons = useMemo(
      () => findClosedWallPolygons(project.walls),
      [project.walls],
    ),
    transformMode =
      tool === "scale" ? "scale" : tool === "rotate" ? "rotate" : "translate",
    transformActive =
      tool === "translate" || tool === "rotate" || tool === "scale";
  const wallHeight = useCallback(
    (wall: Wall) => {
      if (wallMode === "full" || cameraMode === "walkthrough")
        return wall.height;
      if (wallMode === "low") return Math.min(wall.height, 1.05);
      if (wallMode === "open") return Math.min(wall.height, 1.25);
      const midpointX = (wall.start.x + wall.end.x) / 2,
        midpointY = (wall.start.y + wall.end.y) / 2,
        isCameraSide =
          midpointX > (bounds?.centerX ?? 0) ||
          midpointY > (bounds?.centerY ?? 0);
      return isCameraSide ? Math.min(wall.height, 1.05) : wall.height;
    },
    [bounds?.centerX, bounds?.centerY, cameraMode, wallMode],
  );
  useKeyboardShortcuts3D(changeTool,!presentation);
  useEffect(() => {
    const start = (event: Event) =>
      setPendingFurniture((event as CustomEvent<string>).detail);
    window.addEventListener("arqplan:place-furniture-3d", start);
    return () =>
      window.removeEventListener("arqplan:place-furniture-3d", start);
  }, []);
  const placing = Boolean(pendingFurniture || pendingPlanned);
  const closeStudio = () => {setStudio(false); setPresentation(false); setRequest(null); setResult(null); setExposure(1);};
  const importModel = async (file: File) => {
    const projectId = usePlanStore.getState().activeProjectId;
    setImporting(true); setImportStatus("");
    try {const model = await importLocalModel(file); if (usePlanStore.getState().activeProjectId !== projectId) throw new Error("O projeto foi alterado durante a importação. Importe novamente no projeto desejado."); addFurniture(LOCAL_MODEL_DEFINITION, undefined, undefined, {name:model.name, width:model.width, depth:model.depth, height:model.height, customProperties:{localModelAssetId:model.assetId}}); setImportStatus("Modelo importado. Você pode mover, girar e redimensionar.");}
    catch(error) {setImportStatus(error instanceof Error ? error.message : "Não foi possível importar o modelo.");}
    finally {setImporting(false);}
  };
  return (
    <div className={`editor3d${presentation ? " presentation-mode" : ""}`}>
      <GraphicsErrorBoundary
        key={rendererKey}
        onRetry={retryRenderer}
        onReduceQuality={reduceGraphicsQuality}
        onReturn2D={onReturn2D}
      >
      <Canvas
        shadows={GRAPHICS_SHADOWS}
        dpr={getGraphicsQualityProfile(quality).dpr}
        gl={getRendererConfig(quality, exposure)}
        fallback={<GraphicsRecoveryPanel reason="WebGL não está disponível neste dispositivo."
          onRetry={retryRenderer} onReduceQuality={reduceGraphicsQuality} onReturn2D={onReturn2D} />}
        onPointerMissed={() =>
          !presentation && !placing && !draggingFurniture && setSelected(null)
        }
      >
        <WebGLContextGuard onLost={setGraphicsFailure} onRestored={retryRenderer} />
        <color
          attach="background"
          args={[
            presentation
              ? "#f4f6f5"
              : quality === "high"
                ? "#e6ebe8"
                : "#edf0ed",
          ]}
        />
        <SceneLighting bounds={bounds} quality={quality} preset={lighting} sceneHeight={Math.max(3, ...project.walls.map(w => w.height))} exposure={exposure} />
        {presentation && <StudioGround bounds={bounds} />}
        <DecorativeLights furniture={project.furniture ?? []} preset={lighting} quality={quality} />
        {!presentation && (
          <Grid
            args={[30, 30]}
            cellSize={0.5}
            cellColor="#c8d0cc"
            sectionSize={2.5}
            sectionColor="#a8b3ae"
            fadeDistance={28}
            infiniteGrid
          />
        )}
        <PresentationContext.Provider value={presentation}>
        <AreaGround3D project={project} floorId={building.activeId}/>
        <VerticalGeometry model={building} floorId={building.activeId}/>
        {!project.rooms.length && !floorHoles.length &&
          inferredPolygons.map((points, index) => (
            <PolygonFloor key={index} points={points} />
          ))}
        {project.rooms.map((room) => (
          <RoomFloor key={room.id} room={room} holes={floorHoles} />
        ))}
        {project.walls.map((wall) => (
          <WallWithOpenings
            key={wall.id}
            wall={wall}
            visibleWalls={project.walls}
            heightOf={wallHeight}
            visualHeight={wallHeight(wall)}
            openings={(project.openings ?? []).filter(
              (opening) => opening.wallId === wall.id,
            )}
          />
        ))}
        {(project.furniture ?? []).map((item) => (
          <FurnitureModel
            key={item.id}
            item={item}
            transformMode={transformMode}
            active={!presentation && transformActive}
            directDrag={
              !presentation && (tool === "select" || tool === "translate")
            }
            onDraggingChange={setDraggingFurniture}
          />
        ))}
        </PresentationContext.Provider>
        {!presentation && (
          <Dimensions3D
            rooms={project.rooms}
            walls={project.walls}
            settings={dimensionSettings}
          />
        )}{" "}
        {quality !== "high" &&
          quality !== "ultra" &&
          getGraphicsQualityProfile(quality).contactShadows && (
            <ContactShadows
              position={[bounds?.centerX ?? 0, 0.003, bounds?.centerY ?? 0]}
              opacity={0.28}
              scale={Math.max(bounds?.width ?? 5, bounds?.height ?? 5, 4) * 1.3}
              far={1.25}
              resolution={512}
              blur={3}
            />
          )}
        <SceneCameraController
          key={`${cameraMode}-${refitKey}`}
          bounds={bounds}
          mode={cameraMode}
          enabled={
            !placing &&
            !draggingFurniture &&
            (presentation || tool === "navigate" || !transformActive)
          }
        />
        <ScenePerformanceMonitor onUpdate={setMetrics} />
        {pendingFurniture && (
          <ObjectPlacementPreview
            definitionId={pendingFurniture}
            onCancel={() => setPendingFurniture(null)}
            onPlace={(x, z) => {
              addFurniture(pendingFurniture, x, z);
              setPendingFurniture(null);
            }}
          />
        )}
        {pendingPlanned && (
          <PlannedFurniturePlacementPreview
            config={pendingPlanned}
            onCancel={() => setPlanTool("select")}
            onPlace={placePendingPlanned}
          />
        )}
        <SceneEffects quality={quality} composerRef={composer} />
        {studio && <RenderCapture request={request} composer={composer} onResult={setResult}/>}
      </Canvas>
      </GraphicsErrorBoundary>
      {graphicsFailure && <GraphicsRecoveryPanel reason={graphicsFailure}
        onRetry={retryRenderer} onReduceQuality={reduceGraphicsQuality} onReturn2D={onReturn2D} />}
      {!presentation && (
        <>
          <Editor3DToolbar
            tool={tool}
            onToolChange={changeTool}
            hasFurniture={selected?.type === "furniture"}
          />
          <GraphicsQualitySelector lighting={lighting} onLightingChange={setLighting} />
        </>
      )}
      {!presentation && <div className="studio-launcher"><input ref={inputModel} hidden type="file" accept=".glb,.gltf" onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file) void importModel(file);}}/><button disabled={importing || placing} onClick={()=>inputModel.current?.click()}>{importing?"Importando…":"Importar GLB / glTF"}</button><button disabled={placing || importing} onClick={()=>{setSelected(null);setStudio(true);setPresentation(true);setResult(null);}}>Render Studio</button>{importStatus&&<output role="status" onClick={()=>setImportStatus("")}>{importStatus} ×</output>}</div>}
      {studio && <RenderStudioPanel lighting={lighting} onLighting={setLighting} exposure={exposure} onExposure={setExposure} cameraMode={cameraMode} onCameraMode={setCameraMode} wallMode={wallMode} onWallMode={setWallMode} onClose={closeStudio} busy={busy} result={result} onExport={(width,height,format)=>setRequest({id:Date.now(),width,height,format})}/>}
      {!studio && <SceneViewControls
        cameraMode={cameraMode}
        wallMode={wallMode}
        presentation={presentation}
        metrics={metrics}
        onCameraMode={setCameraMode}
        onWallMode={setWallMode}
        onPresentation={() => { if (!presentation) setSelected(null); setPresentation((value) => !value); }}
        onRefit={() => setRefitKey((value) => value + 1)}
      />}
      {!presentation && (
        <div className="view-help">
          <b>
            {placing
              ? "Posicione o móvel na planta"
              : draggingFurniture
                ? "Movendo móvel"
                : "Editor 3D sincronizado"}
          </b>
          <span>
            {placing
              ? "Clique para confirmar · ESC para cancelar"
              : draggingFurniture
                ? "Solte para confirmar · câmera bloqueada"
                : "Clique e arraste para mover · G/R/S para transformar"}
          </span>
        </div>
      )}
    </div>
  );
}

export function Editor3D() {
  const project = usePlanStore((state) =>
    visibleProject3D(activeProject(state)),
  );
  const dimensionSettings = usePlanStore((s) => s.dimensionSettings);
  const building = useMemo(()=>vertical(project),[project]);
  const floorHoles = useMemo(()=>openingsFor(building,building.activeId),[building]);
  const inferredPolygons = findClosedWallPolygons(project.walls);
  const bounds = calculateProjectBounds(project);
  const quality = usePlanStore((state) => state.graphicsQuality);
  return (
    <div className="editor3d">
      <Canvas
        shadows={GRAPHICS_SHADOWS}
        dpr={getGraphicsQualityProfile(quality).dpr}
        gl={getRendererConfig(quality)}
        camera={{ position: [7, 8, 9], fov: 46 }}
      >
        <color attach="background" args={["#edf0ed"]} />
        <SceneLighting bounds={bounds} quality={quality} />
        <Grid
          args={[30, 30]}
          cellSize={0.5}
          cellColor="#c8d0cc"
          sectionSize={2.5}
          sectionColor="#a8b3ae"
          fadeDistance={28}
          infiniteGrid
        />
        <AreaGround3D project={project} floorId={building.activeId}/>
        <VerticalGeometry model={building} floorId={building.activeId}/>
        {!project.rooms.length && !floorHoles.length &&
          inferredPolygons.map((points, index) => (
            <PolygonFloor key={index} points={points} />
          ))}
        {project.rooms.map((room) => (
          <RoomFloor key={room.id} room={room} holes={floorHoles} />
        ))}
        {project.walls.map((w) => (
          <WallWithOpenings
            key={w.id}
            wall={w}
            visibleWalls={project.walls}
            openings={(project.openings ?? []).filter((o) => o.wallId === w.id)}
          />
        ))}
        {(project.furniture ?? []).map((item) => (
          <FurnitureModel key={item.id} item={item} />
        ))}
        <Dimensions3D
          rooms={project.rooms}
          walls={project.walls}
          settings={dimensionSettings}
        />
        {quality !== "high" &&
          quality !== "ultra" &&
          getGraphicsQualityProfile(quality).contactShadows && (
            <ContactShadows
              position={[bounds?.centerX ?? 0, 0.003, bounds?.centerY ?? 0]}
              opacity={0.28}
              scale={Math.max(bounds?.width ?? 5, bounds?.height ?? 5, 4) * 1.3}
              far={1.25}
              resolution={512}
              blur={3}
            />
          )}
        <OrbitControls
          makeDefault
          target={[2, 0, 2]}
          minDistance={2}
          maxDistance={30}
          maxPolarAngle={Math.PI / 2.02}
        />
        <SceneEffects quality={quality} />
      </Canvas>
      <div className="view-help">
        <b>Visualização 3D sincronizada</b>
        <span>Arraste para orbitar · Scroll para zoom</span>
      </div>
    </div>
  );
}
