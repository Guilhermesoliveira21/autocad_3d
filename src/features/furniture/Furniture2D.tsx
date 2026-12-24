import { variationImage } from "./variationImages";
import { isDetailedCar, vehicleCanvas } from "./catalog/vehicleArt";
import { memo, useEffect, useRef, useState } from "react";
import {
  Circle,
  Ellipse,
  Group,
  Image as KonvaImage,
  Line,
  Rect,
  Transformer,
} from "react-konva";
import type Konva from "konva";
import type { FurnitureInstance } from "../../types";
import { sceneParts } from "./catalog/sceneGeometry";
import { getDefinition } from "./catalog";
import { activeProject, usePlanStore } from "../../store";
import { defaultFurnitureLayer, isEntityLocked } from "../layers/layerModel";
import { GrassSurface2D } from "../landscaping/components/GrassSurface2D";
import { isGrassItem } from "../landscaping/utils/grassProperties";

const PPM = 80;
function safeCount(value: unknown, fallback: number, min = 0) {
  const count = Number(value);
  return Number.isFinite(count)
    ? Math.max(min, Math.min(64, Math.floor(count)))
    : fallback;
}

const Drawing = memo(function Drawing({ item }: { item: FurnitureInstance }) {
  const definition = getDefinition(item.definitionId),
    w = item.width * PPM,
    h = item.depth * PPM,
    stroke = "#42504b";
  const doors = safeCount(
    item.customProperties?.doors ?? (definition?.kind === "wardrobe" ? 4 : 2),
    2,
    1,
  );
  if (item.definitionId === "local-model-imported") return <Rect x={-w/2} y={-h/2} width={w} height={h} fill={item.color} stroke={stroke} strokeWidth={1.2} dash={[5,3]}/>;
  if (isDetailedCar(item.definitionId)) return <KonvaImage image={vehicleCanvas(item.definitionId,item.color)} x={-w/2} y={-h/2} width={w} height={h}/>;
  if (isGrassItem(item)) return <GrassSurface2D item={item}/>;
  if (definition?.category === "Cenários") return <>{sceneParts(item.definitionId,item.color,item.secondaryColor).map((p,i)=>p.round ? <Ellipse key={i} x={p.x*w} y={p.z*h} radiusX={p.w*w/2} radiusY={p.d*h/2} fill={p.color}/> : <Rect key={i} x={(p.x-p.w/2)*w} y={(p.z-p.d/2)*h} width={p.w*w} height={p.d*h} fill={p.color}/>)}</>;
  if (item.customProperties?.planned === true) {
    const modules = safeCount(
        item.customProperties?.modules ?? doors,
        doors,
        1,
      ),
      drawers = safeCount(item.customProperties?.drawers ?? 0, 0),
      panel = Math.min(
        Math.min(w, h) / 4,
        Math.max(
          1,
          (Number(item.customProperties?.panelThickness) || 0.018) * PPM,
        ),
      ),
      isL = item.definitionId.endsWith("-l"),
      isU = item.definitionId.endsWith("-u");
    return (
      <>
        <Rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          fill={item.color}
          stroke={stroke}
          strokeWidth={2}
        />
        {isL && (
          <Rect
            x={w * 0.12}
            y={-h / 2}
            width={w * 0.38}
            height={h * 0.45}
            fill={item.color}
            stroke={stroke}
          />
        )}
        {isU && (
          <>
            <Rect
              x={-w / 2}
              y={-h / 2}
              width={w * 0.32}
              height={h * 0.55}
              fill={item.color}
              stroke={stroke}
            />
            <Rect
              x={w * 0.18}
              y={-h / 2}
              width={w * 0.32}
              height={h * 0.55}
              fill={item.color}
              stroke={stroke}
            />
          </>
        )}
        {Array.from({ length: modules - 1 }, (_, index) => (
          <Line
            key={`module-${index}`}
            points={[
              -w / 2 + (w / modules) * (index + 1),
              -h / 2,
              -w / 2 + (w / modules) * (index + 1),
              h / 2,
            ]}
            stroke={item.secondaryColor}
            strokeWidth={panel}
          />
        ))}
        {drawers > 0 &&
          Array.from({ length: drawers }, (_, index) => (
            <Line
              key={`drawer-${index}`}
              points={[
                -w / 2,
                h / 2 - (h / (drawers + 1)) * (index + 1),
                w / 2,
                h / 2 - (h / (drawers + 1)) * (index + 1),
              ]}
              stroke={item.secondaryColor}
            />
          ))}
        {Array.from({ length: doors }, (_, index) => (
          <Circle
            key={`handle-${index}`}
            x={-w / 2 + (w / doors) * (index + 0.5)}
            y={-h * 0.32}
            radius={2}
            fill={stroke}
          />
        ))}
      </>
    );
  }
  switch (definition?.kind) {
    case "sofa": {
      const sectional = /sofa-(l|u|chaise)|chaise/.test(item.definitionId);
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={5}
          />
          <Rect
            x={-w / 2 + 5}
            y={-h / 2 + 5}
            width={Math.max(0, w - 10)}
            height={h * 0.28}
            fill={item.secondaryColor}
            stroke={stroke}
            cornerRadius={3}
          />
          <Rect
            x={-w / 2 + 4}
            y={-h / 2 + 4}
            width={w * 0.12}
            height={Math.max(0, h - 8)}
            fill={item.secondaryColor}
            stroke={stroke}
          />
          <Rect
            x={w / 2 - w * 0.12 - 4}
            y={-h / 2 + 4}
            width={w * 0.12}
            height={Math.max(0, h - 8)}
            fill={item.secondaryColor}
            stroke={stroke}
          />
          {sectional && (
            <Rect
              x={w * 0.18}
              y={-h * 0.05}
              width={w * 0.27}
              height={h * 0.48}
              fill={item.secondaryColor}
              stroke={stroke}
              cornerRadius={4}
            />
          )}
          <Line points={[0, -h * 0.18, 0, h / 2 - 5]} stroke="#ffffff88" />
        </>
      );
    }
    case "bed":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={4}
          />
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h * 0.1}
            fill={item.secondaryColor}
            stroke={stroke}
          />
          <Rect
            x={-w * 0.42}
            y={-h * 0.35}
            width={w * 0.36}
            height={h * 0.18}
            fill="#f7f4ec"
            stroke="#aaa"
            cornerRadius={4}
          />
          <Rect
            x={w * 0.06}
            y={-h * 0.35}
            width={w * 0.36}
            height={h * 0.18}
            fill="#f7f4ec"
            stroke="#aaa"
            cornerRadius={4}
          />
          <Line
            points={[-w / 2, h * 0.18, w / 2, h * 0.18]}
            stroke={item.secondaryColor}
            strokeWidth={3}
          />
        </>
      );
    case "table":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={Math.min(w, h) * 0.16}
          />
          <Circle x={-w * 0.36} y={-h * 0.34} radius={3} fill="#26332f" />
          <Circle x={w * 0.36} y={-h * 0.34} radius={3} fill="#26332f" />
          <Circle x={-w * 0.36} y={h * 0.34} radius={3} fill="#26332f" />
          <Circle x={w * 0.36} y={h * 0.34} radius={3} fill="#26332f" />
        </>
      );
    case "chair":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={5}
          />
          <Line
            points={[-w / 2 + 3, -h * 0.33, w / 2 - 3, -h * 0.33]}
            stroke={item.secondaryColor}
            strokeWidth={5}
          />
          <Circle radius={Math.min(w, h) * 0.18} fill={item.secondaryColor} />
        </>
      );
    case "tv":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill="#1f2928"
            stroke={stroke}
            cornerRadius={2}
          />
          <Rect
            x={-w * 0.45}
            y={-h * 0.35}
            width={w * 0.9}
            height={h * 0.7}
            fill="#709093"
            stroke="#9bc0c4"
          />
          <Line
            points={[0, h / 2, 0, h * 0.72]}
            stroke={stroke}
            strokeWidth={3}
          />
          <Line
            points={[-w * 0.18, h * 0.72, w * 0.18, h * 0.72]}
            stroke={stroke}
            strokeWidth={3}
          />
        </>
      );
    case "storage":
    case "cabinet":
    case "wardrobe":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={2}
          />
          {Array.from({ length: doors - 1 }, (_, index) => (
            <Line
              key={index}
              points={[
                -w / 2 + (w / doors) * (index + 1),
                -h / 2,
                -w / 2 + (w / doors) * (index + 1),
                h / 2,
              ]}
              stroke={item.secondaryColor}
            />
          ))}
          <Line points={[-w / 2, 0, w / 2, 0]} stroke={item.secondaryColor} />
          {Array.from({ length: doors }, (_, index) => (
            <Circle
              key={index}
              x={-w / 2 + (w / doors) * (index + 0.5)}
              radius={2.2}
              fill={stroke}
            />
          ))}
        </>
      );
    case "refrigerator":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={4}
          />
          <Line
            points={[-w / 2, -h * 0.12, w / 2, -h * 0.12]}
            stroke={stroke}
          />
          <Line points={[0, -h / 2, 0, -h * 0.12]} stroke={stroke} />
          <Line
            points={[-w * 0.32, -h * 0.35, -w * 0.32, -h * 0.18]}
            stroke="#66716e"
            strokeWidth={3}
          />
          <Line
            points={[w * 0.32, -h * 0.35, w * 0.32, -h * 0.18]}
            stroke="#66716e"
            strokeWidth={3}
          />
        </>
      );
    case "stove":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={3}
          />
          {[-0.24, 0.24].flatMap((x, i) =>
            [-0.24, 0.24].map((y, j) => (
              <Circle
                key={`${i}-${j}`}
                x={x * w}
                y={y * h}
                radius={Math.min(w, h) * 0.14}
                fill="#303837"
                stroke="#aab3b0"
              />
            )),
          )}
        </>
      );
    case "sink":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
          />
          <Rect
            x={-w * 0.32}
            y={-h * 0.28}
            width={w * 0.64}
            height={h * 0.56}
            fill="#b9cccd"
            stroke="#647875"
            cornerRadius={Math.min(w, h) * 0.14}
          />
          <Circle radius={2} fill={stroke} />
          <Line
            points={[0, -h * 0.28, 0, -h * 0.48, w * 0.18, -h * 0.48]}
            stroke={stroke}
            strokeWidth={2}
          />
        </>
      );
    case "shelf":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
          />
          <Line
            points={[-w * 0.25, -h / 2, -w * 0.25, h / 2]}
            stroke={stroke}
          />
          <Line points={[w * 0.25, -h / 2, w * 0.25, h / 2]} stroke={stroke} />
          <Line points={[-w / 2, 0, w / 2, 0]} stroke={stroke} />
        </>
      );
    case "mirror":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill="#b8d4d7"
            stroke={stroke}
            cornerRadius={Math.min(w, h) * 0.25}
          />
          <Line
            points={[-w * 0.3, -h * 0.35, w * 0.3, h * 0.35]}
            stroke="#fff"
            opacity={0.8}
          />
        </>
      );
    case "curtain":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
          />
          {[-0.3, -0.1, 0.1, 0.3].map((x) => (
            <Line
              key={x}
              points={[x * w, -h / 2, x * w, h / 2]}
              stroke={item.secondaryColor}
              dash={[5, 3]}
            />
          ))}
        </>
      );
    case "washer":
    case "appliance":
    case "electronics":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={3}
          />
          <Circle
            radius={Math.min(w, h) * 0.3}
            fill="#8ba4a6"
            stroke={stroke}
          />
          <Circle radius={Math.min(w, h) * 0.2} fill="#d9e4e4" />
          <Line
            points={[-w * 0.35, -h * 0.34, -w * 0.08, -h * 0.34]}
            stroke={stroke}
          />
        </>
      );
    case "sanitary":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h * 0.32}
            fill={item.color}
            stroke={stroke}
            cornerRadius={4}
          />
          <Circle
            y={h * 0.1}
            radius={Math.min(w, h) * 0.35}
            fill={item.color}
            stroke={stroke}
          />
          <Circle
            y={h * 0.1}
            radius={Math.min(w, h) * 0.22}
            fill="#d7e5e6"
            stroke="#9da8a5"
          />
        </>
      );
    case "plant":
      return (
        <>
          <Circle
            radius={Math.min(w, h) * 0.26}
            fill="#9b6847"
            stroke={stroke}
          />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <Circle
              key={a}
              x={Math.cos((a * Math.PI) / 180) * w * 0.25}
              y={Math.sin((a * Math.PI) / 180) * h * 0.25}
              radius={Math.min(w, h) * 0.2}
              fill={item.color}
              stroke="#3e6544"
            />
          ))}
        </>
      );
    case "rug":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={item.secondaryColor}
            strokeWidth={3}
            dash={[8, 4]}
          />
          {[-0.25, 0, 0.25].map((x) => (
            <Line
              key={x}
              points={[x * w, -h / 2, x * w, h / 2]}
              stroke={item.secondaryColor}
              opacity={0.6}
            />
          ))}
        </>
      );
    case "light":
      return (
        <>
          <Circle
            radius={Math.min(w, h) * 0.44}
            fill="#f3dfa3"
            stroke={stroke}
          />
          <Circle radius={Math.min(w, h) * 0.18} fill="#fff9d8" />
          <Line points={[0, -h * 0.4, 0, h * 0.4]} stroke={stroke} />
        </>
      );
    case "desk":
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
            cornerRadius={2}
          />
          <Rect
            x={-w * 0.44}
            y={-h * 0.4}
            width={w * 0.26}
            height={h * 0.8}
            fill={item.secondaryColor}
            stroke={stroke}
          />
          <Line
            points={[w * 0.1, -h * 0.43, w * 0.42, -h * 0.43]}
            stroke={stroke}
            strokeWidth={2}
          />
        </>
      );
    case "decor":
      return (
        <Rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          fill={item.color}
          stroke={stroke}
          cornerRadius={Math.min(w, h) * 0.12}
        />
      );
    default:
      return (
        <>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill={item.color}
            stroke={stroke}
          />
          <Line points={[-w / 2, -h / 2, w / 2, h / 2]} stroke="#ffffff66" />
          <Line points={[w / 2, -h / 2, -w / 2, h / 2]} stroke="#ffffff66" />
        </>
      );
  }
});

type FurnitureView = "technical" | "humanized";

// Cada imagem deve ser uma vista superior ortográfica, transparente,
// recortada nos limites físicos do modelo e com a frente na mesma orientação.
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadSprite(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Sprite indisponível: ${src}`));
    image.src = src;
  });
  imageCache.set(src, pending);
  // Keep the cache bounded; failed loads may be retried on a later mount.
  if (imageCache.size > 256) {
    const oldest = imageCache.keys().next().value;
    if (oldest !== undefined) imageCache.delete(oldest);
  }
  void pending.catch(() => {
    if (imageCache.get(src) === pending) imageCache.delete(src);
  });
  return pending;
}

function HumanizedDrawing({
  item,
  src,
}: {
  item: FurnitureInstance;
  src: string;
}) {
  const [loaded, setLoaded] = useState<{
    src: string;
    image: HTMLImageElement;
  } | null>(null);
  useEffect(() => {
    let active = true;
    loadSprite(src).then(
      (image) => {
        if (active) setLoaded({ src, image });
      },
      () => {
        if (active) setLoaded(null);
      },
    );
    return () => {
      active = false;
    };
  }, [src]);

  if (!loaded || loaded.src !== src) return <Drawing item={item} />;

  const w = item.width * PPM;
  const h = item.depth * PPM;
  return (
    <KonvaImage
      image={loaded.image}
      x={-w / 2}
      y={-h / 2}
      width={w}
      height={h}
    />
  );
}

export const Furniture2D = memo(function Furniture2D({
  item,
  mode = "humanized",
  image2D,
}: {
  item: FurnitureInstance;
  mode?: FurnitureView;
  image2D?: string;
}) {
  const node = useRef<Konva.Group>(null);
  const transformer = useRef<Konva.Transformer>(null);
  const selected = usePlanStore(
    (s) => s.selected?.type === "furniture" && s.selected.id === item.id,
  );
  const tool = usePlanStore((s) => s.tool);
  const locked = usePlanStore((s) => {
    const project = activeProject(s);
    return (
      item.locked ||
      (project
        ? isEntityLocked(project, item, defaultFurnitureLayer(item))
        : false)
    );
  });
  const setSelected = usePlanStore((s) => s.setSelected);
  const update = usePlanStore((s) => s.updateFurniture);
  const canEdit = tool === "select" && !locked;
  const valid =
    [item.x, item.y, item.width, item.depth, item.rotation].every(
      Number.isFinite,
    ) &&
    item.width > 0 &&
    item.depth > 0;
  const definition = getDefinition(item.definitionId);
  const src =
    image2D ||
    definition?.image2D ||
    `${import.meta.env.BASE_URL}assets/furniture-2d/${encodeURIComponent(item.definitionId)}.webp`;
  useEffect(() => {
    const tr = transformer.current;
    if (selected && canEdit && valid && node.current && tr) {
      tr.nodes([node.current]);
      tr.forceUpdate();
      tr.getLayer()?.batchDraw();
    }
  }, [
    selected,
    canEdit,
    valid,
    item.width,
    item.depth,
    item.rotation,
    mode,
    src,
  ]);
  if (!valid) return null;
  return (
    <>
      <Group
        ref={node}
        x={item.x * PPM}
        y={item.y * PPM}
        rotation={item.rotation}
        scaleX={item.flipX ? -1 : 1}
        scaleY={item.flipY ? -1 : 1}
        draggable={canEdit}
        listening={tool === "select"}
        onClick={(e) => {
          e.cancelBubble = true;
          setSelected({ type: "furniture", id: item.id });
        }}
        onTap={(e) => {
          e.cancelBubble = true;
          setSelected({ type: "furniture", id: item.id });
        }}
        onDragStart={(e) => {
          e.cancelBubble = true;
          setSelected({ type: "furniture", id: item.id });
        }}
        onDragMove={(e) => {
          e.cancelBubble = true;
        }}
        onDragEnd={(e) => {
          e.cancelBubble = true;
          if (canEdit)
            update(item.id, { x: e.target.x() / PPM, y: e.target.y() / PPM });
        }}
        onTransformEnd={() => {
          const current = node.current;
          if (!current || !canEdit) return;
          const sx = Math.abs(current.scaleX());
          const sy = Math.abs(current.scaleY());
          current.scaleX(item.flipX ? -1 : 1);
          current.scaleY(item.flipY ? -1 : 1);
          const width = item.width * sx;
          const depth = item.depth * sy;
          if (
            ![width, depth, current.x(), current.y(), current.rotation()].every(
              Number.isFinite,
            )
          )
            return;
          update(item.id, {
            x: current.x() / PPM,
            y: current.y() / PPM,
            width: Math.max(0.1, width),
            depth: Math.max(0.1, depth),
            rotation: ((current.rotation() % 360) + 360) % 360,
          });
        }}
      >
        {/* Hit area matches the item's physical footprint. */}
        <Rect
          x={(-item.width * PPM) / 2}
          y={(-item.depth * PPM) / 2}
          width={item.width * PPM}
          height={item.depth * PPM}
          fill="rgba(0,0,0,0.001)"
        />
        <Group listening={false}>
          {mode === "humanized" && item.definitionId !== "local-model-imported" && definition?.category !== "Cenários" && item.customProperties?.planned !== true && (!item.definitionId.startsWith("arq-") || !!variationImage(item)) ? (
            <HumanizedDrawing item={item} src={src} />
          ) : (
            <Drawing item={item} />
          )}
        </Group>
      </Group>
      {selected && canEdit && (
        <Transformer
          ref={transformer}
          rotateEnabled
          enabledAnchors={[
            "top-left",
            "top-right",
            "bottom-left",
            "bottom-right",
          ]}
          keepRatio={item.lockAspectRatio}
          flipEnabled={false}
          borderStroke="#2563EB"
          anchorStroke="#2563EB"
          anchorFill="#FFFFFF"
          anchorSize={8}
          anchorCornerRadius={2}
          rotateAnchorOffset={22}
          rotationSnaps={[0, 90, 180, 270]}
          rotationSnapTolerance={4}
          boundBoxFunc={(oldBox, box) => {
            const stage = node.current?.getStage();
            const zoom = Math.abs(stage?.scaleX() ?? 1) || 1;
            const minSize = 0.1 * PPM * zoom;
            return Math.abs(box.width) < minSize ||
              Math.abs(box.height) < minSize
              ? oldBox
              : box;
          }}
        />
      )}
    </>
  );
});
