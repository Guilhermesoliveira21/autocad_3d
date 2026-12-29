import { shapePieces, shapeEdges, shapeLabel } from "../geometry/roomShape";
import { useRef, useState } from "react";
import type Konva from "konva";
import { Group, Line, Rect, Text } from "react-konva";
import { activeProject, usePlanStore } from "../../store";
import type { DimensionSettings, Point, Room } from "../../types";
import { PPM, roomArea } from "../dimensions/geometry";
import { RoomDimensions } from "../dimensions/RoomDimensions";
import { isEntityLocked } from "../layers/layerModel";
import { MOVE_SNAP, snapMeters, type RoomSide } from "./planMovement";

type Props = {
  room: Room;
  scale: number;
  settings: DimensionSettings;
  onDimensionEdit: (
    room: Room,
    side: RoomSide,
    position: { x: number; y: number },
  ) => void;
};

const worldPointer = (stage: Konva.Stage): Point | null => {
  const pointer = stage.getPointerPosition();
  if (!pointer) return null;
  return {
    x: (pointer.x - stage.x()) / stage.scaleX() / PPM,
    y: (pointer.y - stage.y()) / stage.scaleY() / PPM,
  };
};

const sideCursor = (side: RoomSide) =>
  side === "top" || side === "bottom" ? "ns-resize" : "ew-resize";

function FloorDrawing({ room }: { room: Room }) {
  const floor = room.floorFinish;
  if (!floor) return null;
  const width = room.width * PPM,
    height = room.length * PPM,
    extent = Math.hypot(width, height) * 1.5,
    tileW = Math.max(4, floor.tileWidth * PPM),
    tileH = Math.max(4, floor.tileLength * PPM),
    vertical = [],
    horizontal = [];
  for (let x = -extent; x <= extent; x += tileW)
    vertical.push(
      <Line
        key={`v-${x}`}
        points={[x, -extent, x, extent]}
        stroke={floor.groutColor}
        strokeWidth={Math.max(0.5, floor.groutWidth * PPM)}
        listening={false}
      />,
    );
  for (let y = -extent; y <= extent; y += tileH)
    horizontal.push(
      <Line
        key={`h-${y}`}
        points={[-extent, y, extent, y]}
        stroke={floor.groutColor}
        strokeWidth={Math.max(0.5, floor.groutWidth * PPM)}
        listening={false}
      />,
    );
  return (
    <Group
      clipFunc={ctx=>{ctx.beginPath();for(const p of shapePieces(room))ctx.rect(p.x*PPM,p.y*PPM,p.width*PPM,p.length*PPM);}}
      listening={false}
    >
      <Rect
        x={room.x * PPM}
        y={room.y * PPM}
        width={width}
        height={height}
        fill={floor.color}
        listening={false}
      />
      <Group
        x={(room.x + room.width / 2) * PPM}
        y={(room.y + room.length / 2) * PPM}
        rotation={floor.rotation}
        listening={false}
      >
        {vertical}
        {horizontal}
      </Group>
    </Group>
  );
}

function RoomLabel({
  room,
  scale,
  showArea,
}: {
  room: Room;
  scale: number;
  showArea: boolean;
}) {
  const safeScale = Math.max(0.01, scale);
  const width = room.width * PPM;
  const height = room.length * PPM;
  const screenWidth = width * safeScale;
  const screenHeight = height * safeScale;
  if (screenWidth < 42 || screenHeight < 22) return null;

  const compact = screenWidth < 105 || screenHeight < 54;
  const nameSize = (compact ? 10 : 12) / safeScale;
  const areaSize = 10 / safeScale;
  const showDetails = showArea && !compact;
  const gap = 4 / safeScale;
  const labelHeight = nameSize + (showDetails ? gap + areaSize : 0);
  const inset = 5 / safeScale;
  const labelWidth = Math.max(0, width - inset * 2);

  return (
    <Group
      x={room.x * PPM + inset}
      y={room.y * PPM + (height - labelHeight) / 2}
      listening={false}
    >
      <Text
        width={labelWidth}
        height={nameSize + 1 / safeScale}
        text={room.locked ? `🔒 ${room.name}` : room.name}
        align="center"
        fontFamily="Inter, sans-serif"
        fontStyle="bold"
        fontSize={nameSize}
        fill="#34443e"
        wrap="none"
        ellipsis
        listening={false}
      />
      {showDetails && (
        <Text
          y={nameSize + gap}
          width={labelWidth}
          text={`${roomArea(room).toFixed(2).replace(".", ",")} m²`}
          align="center"
          fontFamily="Inter, sans-serif"
          fontSize={areaSize}
          fill="#52635a"
          listening={false}
        />
      )}
    </Group>
  );
}

export function MovableRoomElement({
  room,
  scale,
  settings,
  onDimensionEdit,
}: Props) {
  const selected = usePlanStore(
    (state) => state.selected?.type === "room" && state.selected.id === room.id,
  );
  const project = usePlanStore(activeProject);
  const locked = room.source === "walls" || !!room.locked || isEntityLocked(project, room, "floors");
  const tool = usePlanStore((state) => state.tool);
  const snap = usePlanStore((state) => state.snap);
  const setSelected = usePlanStore((state) => state.setSelected);
  const beginInteraction = usePlanStore((state) => state.beginInteraction);
  const previewRoomMove = usePlanStore((state) => state.previewRoomMove);
  const previewRoomResize = usePlanStore((state) => state.previewRoomResize);
  const commitInteraction = usePlanStore((state) => state.commitInteraction);
  const [hoveredSide, setHoveredSide] = useState<RoomSide | null>(null);
  const [activeSide, setActiveSide] = useState<RoomSide | null>(null);
  const roomNode = useRef<Konva.Rect>(null);
  const dragStart = useRef<{ pointer: Point; room: Room } | null>(null);
  const sideStart = useRef<{ pointer: Point; coordinate: number } | null>(null);

  const setCursor = (cursor: string) => {
    const canvas = document.querySelector(
      ".konvajs-content",
    ) as HTMLElement | null;
    if (canvas) canvas.style.cursor = cursor;
  };
  const edgeCoordinate = (side: RoomSide) => {
    if (side === "left") return room.x;
    if (side === "right") return room.x + room.width;
    if (side === "top") return room.y;
    return room.y + room.length;
  };
  const edgePoints = (side: RoomSide) => {
    if (side === "top")
      return [
        room.x * PPM,
        room.y * PPM,
        (room.x + room.width) * PPM,
        room.y * PPM,
      ];
    if (side === "bottom")
      return [
        room.x * PPM,
        (room.y + room.length) * PPM,
        (room.x + room.width) * PPM,
        (room.y + room.length) * PPM,
      ];
    if (side === "left")
      return [
        room.x * PPM,
        room.y * PPM,
        room.x * PPM,
        (room.y + room.length) * PPM,
      ];
    return [
      (room.x + room.width) * PPM,
      room.y * PPM,
      (room.x + room.width) * PPM,
      (room.y + room.length) * PPM,
    ];
  };
  const sides: RoomSide[] = ["top", "right", "bottom", "left"];

  if(room.cutouts?.length){const label=shapeLabel(room);return <><FloorDrawing room={room}/>{shapePieces(room).map((p,i)=><Rect key={i} x={p.x*PPM} y={p.y*PPM} width={p.width*PPM} height={p.length*PPM} fill={room.floorFinish?"rgba(255,255,255,0.001)":room.color} onClick={e=>{if(tool==="select"){e.cancelBubble=true;setSelected({type:"room",id:room.id});}}} onTap={()=>{if(tool==="select")setSelected({type:"room",id:room.id});}}/>)}{shapeEdges(room).map((e,i)=><Group key={i} listening={false}><Line points={[e.a.x*PPM,e.a.y*PPM,e.b.x*PPM,e.b.y*PPM]} stroke={selected?"#2979ff":"#a4afa8"} strokeWidth={(selected?2:1)/scale}/>{selected&&settings.visible&&room.showDimensions!==false&&Math.hypot(e.a.x-e.b.x,e.a.y-e.b.y)*PPM*scale>38&&<Text x={(e.a.x+e.b.x)*PPM/2-18/scale} y={(e.a.y+e.b.y)*PPM/2-14/scale} text={Math.hypot(e.a.x-e.b.x,e.a.y-e.b.y).toFixed(2)+" m"} fontSize={10/scale} fill="#52635a"/>}</Group>)}<Text x={label.x*PPM-65/scale} y={label.y*PPM-12/scale} width={130/scale} align="center" text={(room.locked?"🔒 ":"")+room.name+(settings.showArea?"\n"+roomArea(room).toFixed(2)+" m²":"")} fontSize={11/scale} fill="#34443e" listening={false}/></>;}
  return (
    <>
      <FloorDrawing room={room} />
      <Rect
        ref={roomNode}
        x={room.x * PPM}
        y={room.y * PPM}
        width={room.width * PPM}
        height={room.length * PPM}
        fill={room.floorFinish ? "rgba(255,255,255,0.001)" : room.color}
        stroke={selected ? "#2979ff" : "#a4afa8"}
        strokeWidth={(selected ? 2 : 0.8) / Math.max(scale, 0.01)}
        draggable={tool === "select" && !locked}
        onClick={(event) => {
          if (tool === "select") {
            event.cancelBubble = true;
            setSelected({ type: "room", id: room.id });
          }
        }}
        onTap={() => {
          if (tool === "select") setSelected({ type: "room", id: room.id });
        }}
        onMouseEnter={() => {
          if (tool === "select") setCursor(locked ? "default" : "move");
        }}
        onMouseLeave={() => {
          if (!activeSide) setCursor("default");
        }}
        onDragStart={(event) => {
          event.cancelBubble = true;
          setSelected({ type: "room", id: room.id });
          beginInteraction();
          const pointer = worldPointer(event.target.getStage()!);
          if (pointer) dragStart.current = { pointer, room: { ...room } };
        }}
        onDragMove={(event) => {
          event.cancelBubble = true;
          const stage = event.target.getStage();
          const current = stage ? worldPointer(stage) : null;
          const start = dragStart.current;
          if (!current || !start) return;
          const free = !snap || event.evt.altKey;
          const x = snapMeters(
            start.room.x + current.x - start.pointer.x,
            free,
          );
          const y = snapMeters(
            start.room.y + current.y - start.pointer.y,
            free,
          );
          event.target.position({ x: x * PPM, y: y * PPM });
          previewRoomMove(room.id, x, y);
        }}
        onDragEnd={(event) => {
          event.cancelBubble = true;
          dragStart.current = null;
          commitInteraction();
        }}
      />
      <RoomLabel room={room} scale={scale} showArea={settings.showArea} />
      {settings.visible && (settings.scope === "all" || selected) && (
        <RoomDimensions
          room={room}
          scale={scale}
          settings={settings}
          onEdit={(side) =>
            !locked && onDimensionEdit(
              room,
              side,
              roomNode.current?.getStage()?.getPointerPosition() ?? {
                x: 0,
                y: 0,
              },
            )
          }
        />
      )}
      {tool === "select" && !locked &&
        sides.map((side) => (
          <Line
            key={side}
            points={edgePoints(side)}
            stroke={
              hoveredSide === side || activeSide === side
                ? "#2979ff"
                : "rgba(0,0,0,0.001)"
            }
            strokeWidth={
              (hoveredSide === side || activeSide === side ? 4 : 1) / scale
            }
            hitStrokeWidth={16 / scale}
            draggable
            onMouseEnter={() => {
              setHoveredSide(side);
              setCursor(sideCursor(side));
            }}
            onMouseLeave={() => {
              if (!activeSide) {
                setHoveredSide(null);
                setCursor("default");
              }
            }}
            onMouseDown={(event) => {
              event.cancelBubble = true;
            }}
            onClick={(event) => {
              event.cancelBubble = true;
              setSelected({ type: "room", id: room.id });
            }}
            onDragStart={(event) => {
              event.cancelBubble = true;
              setSelected({ type: "room", id: room.id });
              setActiveSide(side);
              beginInteraction();
              const pointer = worldPointer(event.target.getStage()!);
              if (pointer)
                sideStart.current = {
                  pointer,
                  coordinate: edgeCoordinate(side),
                };
            }}
            onDragMove={(event) => {
              event.cancelBubble = true;
              const stage = event.target.getStage();
              const current = stage ? worldPointer(stage) : null;
              const start = sideStart.current;
              event.target.position({ x: 0, y: 0 });
              if (!current || !start) return;
              const delta =
                side === "left" || side === "right"
                  ? current.x - start.pointer.x
                  : current.y - start.pointer.y;
              const free = !snap || event.evt.altKey;
              const coordinate = free
                ? start.coordinate + delta
                : Math.round((start.coordinate + delta) / MOVE_SNAP) *
                  MOVE_SNAP;
              previewRoomResize(room.id, side, coordinate);
            }}
            onDragEnd={(event) => {
              event.cancelBubble = true;
              event.target.position({ x: 0, y: 0 });
              sideStart.current = null;
              setActiveSide(null);
              setHoveredSide(null);
              setCursor("default");
              commitInteraction();
            }}
          />
        ))}
    </>
  );
}
