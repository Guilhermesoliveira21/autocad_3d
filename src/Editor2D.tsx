import { shapeArea, shapeEdges, shapeLabel, shapePieces, addShapeCut, shapeContains } from "./features/geometry/roomShape";
import { vertical, stairSteps, stepOutline, openingsFor, floorContent, type VerticalPlacement } from "./features/vertical/model";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Group, Line, Rect, Text } from "react-konva";
import type Konva from "konva";
import {
  activeProject,
  DEFAULT_DIMENSION_SETTINGS,
  usePlanStore,
} from "./store";
import type {
  ElectricalDefinition,
  OpeningDefinition,
  Point,
  Wall,
} from "./types";
import { Furniture2D } from "./features/furniture/Furniture2D";
import { isGrassDefinition } from "./features/landscaping/catalog/grassCatalog";
import { Opening2D } from "./features/construction/Opening2D";
import { OpeningDropPreview } from "./features/construction/OpeningDropPreview";
import { getOpeningDefinition } from "./features/construction/openingsCatalog";
import {
  findNearestWall,
  validateOpeningPlacement,
} from "./features/construction/openingGeometry";
import {
  clearDraggedOpeningId,
  getDraggedOpeningId,
} from "./features/construction/openingDragState";
import { MovableRoomElement } from "./features/movement/MovableRoomElement";
import { WallElement } from "./features/movement/WallElement";
import { useWallDrawing } from "./features/walls/useWallDrawing";
import { WallPreview } from "./features/walls/WallPreview";
import { WallDrawingTool } from "./features/walls/WallDrawingTool";
import { WallMetricEditor } from "./features/walls/WallMetricEditor";
import { WallConnectionIndicator } from "./features/walls/WallConnectionIndicator";
import { WallPolygonRooms } from "./features/walls/WallPolygonRooms";
import {
  cadEdit,
  type CadOperation,
  projectPointToSegment,
  calculateWallAngle,
  calculateWallLength,
  nearestConnection,
} from "./features/walls/wallGeometry";
import { DimensionEditor } from "./features/dimensions/DimensionEditor";
import { MeasurementTool } from "./features/dimensions/MeasurementTool";
import type { RoomSide } from "./features/dimensions/RoomDimensions";
import {
  formatMeasure,
  distance as measureDistance,
} from "./features/dimensions/geometry";
import { ElectricalPoint2D } from "./features/electrical/components/ElectricalPoint2D";
import { ElectricalDropPreview } from "./features/electrical/components/ElectricalDropPreview";
import { getElectricalDefinition } from "./features/electrical/catalog/electricalCatalog";
import {
  clearDraggedElectricalId,
  getDraggedElectricalId,
} from "./features/electrical/electricalDragState";
import { getPlannedDefinition } from "./features/custom-furniture/catalog/plannedCatalog";
import { getFloorDefinition } from "./features/floors/floorCatalog";
import {
  defaultFurnitureLayer,
  isEntityVisible,
  isEntityLocked,
} from "./features/layers/layerModel";
import {
  calculateProjectBounds,
  createBounds,
  fitProjectToViewport,
} from "./features/geometry/projectBounds";

const PPM = 80;
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

export function Editor2D({
  electricalOnly = false, showBelow=false, verticalPlacement=null,onVerticalPlace,onVerticalCancel,onQuickStart,
}: {
  onQuickStart?:(action:"area"|"wall"|"room"|"import"|"floors"|"templates")=>void;
  electricalOnly?: boolean; showBelow?:boolean; verticalPlacement?:VerticalPlacement|null; onVerticalPlace?:(p:Point)=>void; onVerticalCancel?:()=>void;
}) {
  const wrap = useRef<HTMLDivElement>(null),
    stageRef = useRef<Konva.Stage>(null),
    wallLengthInputRef = useRef<HTMLInputElement>(null);
  const project = usePlanStore(activeProject);
  const building=vertical(project);
  const lower=building.levels.filter(l=>l.elevation<(building.levels.find(t=>t.id===building.activeId)?.elevation??0)).at(-1);
  const {
    tool,
    setOffsetDistance,
    setOffsetReference,
    setOffsetRepeat,
    setOffsetCopyOpenings,
    snap,
    gridSize,
    selected,
    setSelected,
    addWall,
    addRoom,
    updateRoom,
    addFurniture,
    addOpening,
    addElectricalPoint,
    addMeasurement,
    dimensionSettings,
    wallSettings,
    movementWarning,
    clearMovementWarning,
    setWallMetrics,
    pendingPlannedFurniture,
    floorBrush,
    placePendingPlannedFurniture,
    startPlannedFurniturePlacement,
    applyFloorToRoom,
  } = usePlanStore();
  const [size, setSize] = useState({ width: 0, height: 0 }),
    [scale, setScale] = useState(0.85);
  const [pos, setPos] = useState({ x: 100, y: 70 }),
    [draft, setDraft] = useState<{ start: Point; end: Point } | null>(null);
  const [pointer, setPointer] = useState<Point>({ x: 0, y: 0 });
  const [screenPointer, setScreenPointer] = useState<Point>({ x: 0, y: 0 });
  const [dropMessage, setDropMessage] = useState("");
  const [showDetectedRooms, setShowDetectedRooms] = useState(false);
  const [openingPreview, setOpeningPreview] = useState<{
    definition: OpeningDefinition;
    wall: Wall;
    offset: number;
    valid: boolean;
    message: string;
  } | null>(null);
  const [electricalPreview, setElectricalPreview] = useState<{
    definition: ElectricalDefinition;
    wall: Wall;
    offset: number;
    valid: boolean;
  } | null>(null);
  const [floorHoverRoomId, setFloorHoverRoomId] = useState<string | null>(null);
  const [dimensionEdit, setDimensionEdit] = useState<{
    roomId: string;
    side: RoomSide;
    position: { x: number; y: number };
    value: number;
  } | null>(null);
  const [wallMetricEdit, setWallMetricEdit] = useState<{
    wallId: string;
    metric: "length" | "angle";
    position: Point;
    value: number;
  } | null>(null);
  const dimensions = dimensionSettings ?? DEFAULT_DIMENSION_SETTINGS;
  const fittedProjectId = useRef<string | null>(null);
  const viewBounds=useMemo(()=>{
    const active=calculateProjectBounds(project),v=vertical(project);const base=lower&&showBelow?calculateProjectBounds(floorContent(project,lower.id)):null;
    const points:Point[]=[...v.slabs.filter(s=>s.floorId===v.activeId).flatMap(s=>[{x:s.x,y:s.y},{x:s.x+s.width,y:s.y+s.length}]),...v.stairs.filter(s=>s.from===v.activeId||s.to===v.activeId).flatMap(s=>stairSteps(v,s).flatMap(t=>stepOutline(s,t)))];
    for(const b of [active,base])if(b)points.push({x:b.minX,y:b.minY},{x:b.maxX,y:b.maxY});
    return points.length?createBounds(Math.min(...points.map(p=>p.x)),Math.min(...points.map(p=>p.y)),Math.max(...points.map(p=>p.x)),Math.max(...points.map(p=>p.y))):null;
  },[project,lower,showBelow]);
  const fitView = useCallback(
    (targetScale?: number) => {
      const bounds = viewBounds;
      if (!bounds || size.width < 2 || size.height < 2) return;
      if (targetScale) {
        setScale(targetScale);
        setPos({
          x: size.width / 2 - bounds.centerX * PPM * targetScale,
          y: size.height / 2 - bounds.centerY * PPM * targetScale,
        });
        return;
      }
      const view = fitProjectToViewport(bounds, size, PPM);
      setScale(view.scale);
      setPos({ x: view.x, y: view.y });
    },
    [viewBounds, size],
  );
  const visibleWalls = project.walls.filter((item) =>
    isEntityVisible(project, item, "walls", "2d"),
  );
  const visibleRooms = project.rooms.filter((item) =>
    isEntityVisible(project, item, "floors", "2d"),
  );
  const visibleOpenings = (project.openings ?? []).filter(
    (item) =>
      isEntityVisible(
        project,
        item,
        item.kind === "door" ? "doors" : "windows",
        "2d",
      ) && visibleWalls.some((wall) => wall.id === item.wallId),
  );
  const visibleElectrical = (project.electricalPoints ?? []).filter(
    (item) =>
      isEntityVisible(
        project,
        item,
        item.kind === "light" ? "lighting" : "electrical",
        "2d",
      ) && visibleWalls.some((wall) => wall.id === item.wallId),
  );
  const visibleFurniture = (project.furniture ?? []).filter((item) =>
    isEntityVisible(project, item, defaultFurnitureLayer(item), "2d"),
  );
  const visibleMeasurements = (project.measurements ?? []).filter((item) =>
    isEntityVisible(project, item, "dimensions", "2d"),
  );
  const layerDimensionsVisible = isEntityVisible(
    project,
    {},
    "dimensions",
    "2d",
  );
  const visibleDimensionSettings = layerDimensionsVisible
    ? dimensions
    : { ...dimensions, visible: false };
  const wallDrawing = useWallDrawing({
    walls: project.walls,
    settings: wallSettings,
    addWall,
  });
  const offsetActive = tool === "offset" && !electricalOnly;
  const cadActive = tool === "cad" && !electricalOnly;
  const [cadIds,setCadIds] = useState<string[]>([]);
  const [cadOp,setCadOp] = useState<CadOperation>("trim");
  const [cadPoints,setCadPoints] = useState<Point[]>([]);
  const [cadPicking,setCadPicking] = useState(false);
  const [cadDistance,setCadDistance] = useState("1");
  const [cadCount,setCadCount] = useState("3");
  const [cadRows,setCadRows] = useState("2");
  const [cadAngle,setCadAngle] = useState("360");
  const [cadCommand,setCadCommand] = useState("");
  const [cadLog,setCadLog] = useState<string[]>([]);
  const [cadBox,setCadBox] = useState<{start:Point;end:Point}|null>(null);
  const clipboard=useRef<{projectId:string;walls:Wall[]}|null>(null);
  const cadStart=useRef<Point|null>(null);
  const cadDrag=useRef(false);
  const cadAllowed=visibleWalls.filter(w=>!isEntityLocked(project,w,"walls"));
  const cadSelected=cadAllowed.filter(w=>cadIds.includes(w.id));
  const neededPoints=({trim:1,extend:0,join:0,break:1,mirror:2,array:2,"rect-array":2,"polar-array":1,chamfer:0,fillet:0} as const)[cadOp];
  const cadNumber=(v:string)=>v.trim()?Number(v.replace(",",".")):NaN;
  const selectCadOp=(op:CadOperation)=>{setCadOp(op);setCadPoints([]);setCadPicking(false);};
  const logCad=(message:string)=>setCadLog(old=>[...old.slice(-5),message]);
  const cadRequest={operation:cadOp,ids:cadIds.filter(id=>cadAllowed.some(w=>w.id===id)),points:cadPoints,distance:cadNumber(cadDistance),count:cadNumber(cadCount),rows:cadNumber(cadRows),angle:cadNumber(cadAngle)};
  let cadPreviewWalls: Wall[]=[];
  let cadPreviewError="";
  if(cadActive&&cadRequest.ids.length&&cadPoints.length>=neededPoints){try{let index=0;const result=cadEdit(project,cadRequest,()=>`__cad_preview_${++index}`);cadPreviewWalls=result.project.walls.filter(w=>result.ids.includes(w.id));}catch(error){cadPreviewError=error instanceof Error?error.message:"Operação inválida.";}}
  const applyCad=()=>{
    const ids=usePlanStore.getState().runCad(cadRequest);
    if(ids.length){setCadIds(ids);setCadPoints([]);setCadPicking(false);logCad(cadOp+": concluído");}
  };
  const copyCad=()=>{
    if(!cadSelected.length)return;
    if(cadSelected.some(w=>project.openings.some(o=>o.wallId===w.id)||project.electricalPoints.some(o=>o.wallId===w.id))){logCad("Cópia de paredes com vínculos ainda não suportada.");return;}
    clipboard.current={projectId:project.id,walls:structuredClone(cadSelected)};logCad(cadSelected.length+" parede(s) copiadas.");
  };
  const pasteCad=()=>{
    const saved=clipboard.current;if(!saved||saved.projectId!==project.id){logCad("Copie paredes deste projeto primeiro.");return;}
    const first=saved.walls[0].start;
    const ids=usePlanStore.getState().pasteCadWalls(saved.walls,{x:pointer.x-first.x,y:pointer.y-first.y});
    if(ids.length){setCadIds(ids);logCad(ids.length+" parede(s) coladas.");}
  };
  useEffect(()=>{setCadIds([]);setCadPoints([]);setCadPicking(false);setCadBox(null);cadStart.current=null;},[project.id,cadActive]);
  useEffect(()=>{
    if(!cadActive)return;
    const keydown=(e:KeyboardEvent)=>{
      const target=e.target;if(target instanceof HTMLElement&&(target.isContentEditable||target.closest("input,textarea,select,[role=textbox]")))return;
      if(!(e.ctrlKey||e.metaKey)||e.altKey||e.repeat)return;
      const key=e.key.toLowerCase();
      if(!["a","c","v"].includes(key))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(key==="a")setCadIds(cadAllowed.map(w=>w.id));else if(key==="c")copyCad();else pasteCad();
    };
    window.addEventListener("keydown",keydown,true);return()=>window.removeEventListener("keydown",keydown,true);
  });
  const commandMap:Record<string,CadOperation>={TR:"trim",TRIM:"trim",EX:"extend",EXTEND:"extend",J:"join",JOIN:"join",BR:"break",BREAK:"break",MI:"mirror",MIRROR:"mirror",AR:"array",ARRAY:"array",RECT:"rect-array",POLAR:"polar-array",CHA:"chamfer",CHAMFER:"chamfer",F:"fillet",FILLET:"fillet"};
  const submitCadCommand=(raw=cadCommand)=>{const cmd=raw.trim().toUpperCase();setCadCommand("");if(commandMap[cmd]){usePlanStore.getState().setTool("cad");selectCadOp(commandMap[cmd]);logCad(cmd+" — selecione as paredes.");}else if(cmd==="OSNAP"||cmd==="ORTHO"){usePlanStore.getState().updateWallSettings(cmd==="OSNAP"?{osnap:wallSettings.osnap===false}:{ortho:!wallSettings.ortho});}else if(cmd==="O"||cmd==="OFFSET")usePlanStore.getState().setTool("offset");else if(cmd==="COPY"||cmd==="PASTE"){if(!cadActive){usePlanStore.getState().setTool("cad");logCad("Selecione paredes no CAD antes de copiar ou colar.");}else if(cmd==="COPY")copyCad();else pasteCad();}else if(cmd)logCad("Comando não reconhecido: "+cmd);};

  useEffect(()=>{const run=(e:Event)=>{const cmd=(e as CustomEvent<unknown>).detail;if(typeof cmd!=="string"||electricalOnly||verticalPlacement||usePlanStore.getState().interactionSnapshot)return;submitCadCommand(cmd);};window.addEventListener("arqplan:cad-command",run);return()=>window.removeEventListener("arqplan:cad-command",run);});

  const {
    offsetState,
    offsetSettings,
    offsetClick,
    offsetUpdate,
    offsetCancel,
  } = wallDrawing;
  const [offsetDistanceText, setOffsetDistanceText] = useState(
    String(offsetSettings.distance),
  );
  const offsetDistanceValid =
    offsetDistanceText.trim() !== "" &&
    Number.isFinite(Number(offsetDistanceText.replace(",", "."))) &&
    Number(offsetDistanceText.replace(",", ".")) > 0;
  const offsetSource = offsetActive
    ? visibleWalls.find((wall) => wall.id === offsetState.sourceWallId)
    : undefined;
  const offsetPreview =
    offsetSource &&
    offsetDistanceValid &&
    offsetState.preview?.sourceWallId === offsetSource.id
      ? offsetState.preview
      : null;

  useEffect(() => {
    if (!offsetActive) return;
    setOffsetDistanceText(
      String(usePlanStore.getState().offsetSettings.distance),
    );
    setDraft(null);
    setDimensionEdit(null);
    setWallMetricEdit(null);
    setOpeningPreview(null);
    setElectricalPreview(null);
    setFloorHoverRoomId(null);
  }, [offsetActive, project.id]);

  const wallDrawingActive = wallDrawing.active,
    confirmWallDrawing = wallDrawing.confirm,
    cancelWallDrawing = wallDrawing.cancel;
  useEffect(() => {
    if (!movementWarning) return;
    const timeout = window.setTimeout(() => {
      clearMovementWarning();
    }, 3200);
    return () => window.clearTimeout(timeout);
  }, [movementWarning, clearMovementWarning]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (tool !== "wall" || !wallDrawingActive) return;
      const target = event.target as HTMLElement;
      if (
        (target.matches("input,textarea,select") || target.isContentEditable) &&
        event.key !== "Escape"
      )
        return;
      if (event.key === "Enter") {
        event.preventDefault();
        confirmWallDrawing();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        cancelWallDrawing();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tool, wallDrawingActive, confirmWallDrawing, cancelWallDrawing]);
  useEffect(() => {
    if (tool !== "wall" && wallDrawingActive) cancelWallDrawing();
  }, [tool, wallDrawingActive, cancelWallDrawing]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      setSize({ width: e.contentRect.width, height: e.contentRect.height }),
    );
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (
      fittedProjectId.current === project.id ||
      size.width < 2 ||
      size.height < 2 ||
      !viewBounds
    )
      return;
    fittedProjectId.current = project.id;
    fitView();
  }, [fitView, project, size.width, size.height,viewBounds]);
  const meterPoint = (disableGrid = false) => {
    const p = stageRef.current?.getPointerPosition() ?? { x: 0, y: 0 };
    let x = (p.x - pos.x) / scale / PPM,
      y = (p.y - pos.y) / scale / PPM;
    if (snap && !disableGrid) {
      const unit = gridSize / PPM;
      x = Math.round(x / unit) * unit;
      y = Math.round(y / unit) * unit;
    }
    return { x, y };
  };
  useEffect(()=>{setDraft(null);},[tool,project.id,building.activeId]);
  const onDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if(e.evt.button===2)return;
    if(verticalPlacement){if(e.evt.button===0)onVerticalPlace?.(meterPoint());return;}
    if(tool === "cad"){
      if(!cadActive||e.evt.button!==0)return;
      const point=meterPoint(true);
      if(cadPicking){const points=[...cadPoints,point];setCadPoints(points);if(points.length>=neededPoints)setCadPicking(false);return;}
      if(e.evt.shiftKey){cadStart.current=point;cadDrag.current=false;setCadBox({start:point,end:point});return;}
      const nearest=cadAllowed.map(w=>({w,d:projectPointToSegment(point,w.start,w.end).distance})).filter(x=>x.d<=x.w.thickness/2+8/(PPM*scale)).sort((a,b)=>a.d-b.d)[0];
      if(nearest)setCadIds(old=>old.includes(nearest.w.id)?old.filter(id=>id!==nearest.w.id):[...old,nearest.w.id]);
      return;
    }
    if (tool === "offset") {
      if (offsetActive && e.evt.button === 0 && offsetDistanceValid) {
        offsetClick(meterPoint(true), 8 / (PPM * scale));
      }
      return;
    }
    if (tool === "apply-floor") {
      const point = meterPoint(true),
        room = project.rooms.find(
          (item) =>
            shapeContains(item,point),
        );
      if (room && floorBrush) applyFloorToRoom(room.id);
      return;
    }
    if (tool === "place-furniture") {
      const point = meterPoint();
      placePendingPlannedFurniture(point.x, point.y);
      return;
    }
    if (tool === "wall" && e.evt.button === 0) {
      wallDrawing.click(meterPoint(true), e.evt);
      return;
    }
    if (tool === "select" || tool === "pan" || e.evt.button !== 0) {
      if (e.target === e.target.getStage()) setSelected(null);
      return;
    }
    const p = meterPoint();
    setDraft({ start: p, end: p });
  };
  const onMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const stagePoint = stageRef.current?.getPointerPosition() ?? { x: 0, y: 0 };
    setScreenPointer(stagePoint);
    const p = meterPoint(tool === "wall" || tool === "offset" || tool === "cad");
    setPointer(p);
    if(verticalPlacement)return;
    if(tool==="cad") {if(cadStart.current){if(distance(cadStart.current,p)>4/(PPM*scale))cadDrag.current=true;setCadBox({start:cadStart.current,end:p});}return;}
    if (tool === "offset") {
      if (offsetActive) offsetUpdate(offsetDistanceValid ? p : null);
      return;
    }
    if (tool === "apply-floor" || tool === "place-furniture") {
      const room = project.rooms.find(
        (item) =>
          shapeContains(item,p),
      );
      setFloorHoverRoomId(room?.id ?? null);
    } else if (floorHoverRoomId) setFloorHoverRoomId(null);
    if (tool === "wall" && wallDrawing.active) wallDrawing.update(p, e.evt);
    if (draft) setDraft({ ...draft, end: p });
  };
  const onUp = () => {
    if(verticalPlacement)return;
    if(tool==="cad"){
      if(cadStart.current){const a=cadStart.current,b=meterPoint(true);if(cadDrag.current){const inside=(p:Point)=>p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y);setCadIds(old=>[...new Set([...old,...cadAllowed.filter(w=>inside(w.start)&&inside(w.end)).map(w=>w.id)])]);}else{const nearest=cadAllowed.map(w=>({w,d:projectPointToSegment(b,w.start,w.end).distance})).filter(x=>x.d<=x.w.thickness/2+8/(PPM*scale)).sort((x,y)=>x.d-y.d)[0];if(nearest)setCadIds(old=>old.includes(nearest.w.id)?old.filter(id=>id!==nearest.w.id):[...old,nearest.w.id]);}cadStart.current=null;setCadBox(null);}return;
    }
    if (tool === "offset") return;
    if (tool === "wall") {
      const input = wallLengthInputRef.current;
      if (input) {
        input.focus();
        input.select();
      }
      return;
    }
    if (!draft) return;
    if(tool==="area"||tool==="area-cut"){
      const state=usePlanStore.getState();const end=meterPoint();
      if(tool==="area")state.addArea(draft.start,end);
      else {const a=project.areas?.find(a=>selected?.type==="area"&&selected.id===a.id);try{if(!a||a.locked)throw Error("Selecione uma área desbloqueada.");state.updateArea(a.id,{cutouts:addShapeCut(a,draft.start,end)});state.setTool("select");}catch(error){usePlanStore.setState({movementWarning:error instanceof Error?error.message:"Recorte inválido."});}}
      setDraft(null);return;
    }
    if(tool==="room-cut"){
      const r=project.rooms.find(r=>selected?.type==="room"&&selected.id===r.id);
      try{if(!r||r.locked||isEntityLocked(project,r,"floors"))throw Error("Selecione um cômodo desbloqueado.");updateRoom(r.id,{cutouts:addShapeCut(r,draft.start,meterPoint())});usePlanStore.getState().setTool("select");}catch(error){usePlanStore.setState({movementWarning:error instanceof Error?error.message:"Recorte inválido."});}
      setDraft(null);return;
    }
    if (distance(draft.start, draft.end) > 0.15) {
      if (tool === "room")
        addRoom({
          x: Math.min(draft.start.x, draft.end.x),
          y: Math.min(draft.start.y, draft.end.y),
          width: Math.abs(draft.end.x - draft.start.x),
          length: Math.abs(draft.end.y - draft.start.y),
        });
      else if (tool === "measure") addMeasurement(draft.start, draft.end);
    }
    setDraft(null);
  };
  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const mouse = stageRef.current?.getPointerPosition();
    if (!mouse) return;
    const old = scale;
    const point = { x: (mouse.x - pos.x) / old, y: (mouse.y - pos.y) / old };
    const next = Math.max(
      0.25,
      Math.min(2.5, old * (e.evt.deltaY > 0 ? 0.9 : 1.1)),
    );
    setScale(next);
    setPos({ x: mouse.x - point.x * next, y: mouse.y - point.y * next });
  };
  // Desenha apenas a grade visível, inclusive em coordenadas negativas.
  const grid: React.ReactNode[] = [];
  const baseGrid = Number.isFinite(gridSize) && gridSize > 0 ? gridSize : 40;
  const step = baseGrid * Math.max(1, Math.ceil(12 / (baseGrid * scale)));
  const left = -pos.x / scale;
  const top = -pos.y / scale;
  const right = left + size.width / scale;
  const bottom = top + size.height / scale;
  for (let i = Math.floor(left / step); i <= Math.ceil(right / step); i++) {
    grid.push(
      <Line
        key={`x${i}`}
        points={[i * step, top, i * step, bottom]}
        stroke={i % 5 === 0 ? "#d5d9d6" : "#e9ecea"}
        strokeWidth={1 / scale}
        listening={false}
      />,
    );
  }
  for (let i = Math.floor(top / step); i <= Math.ceil(bottom / step); i++) {
    grid.push(
      <Line
        key={`y${i}`}
        points={[left, i * step, right, i * step]}
        stroke={i % 5 === 0 ? "#d5d9d6" : "#e9ecea"}
        strokeWidth={1 / scale}
        listening={false}
      />,
    );
  }
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (verticalPlacement || tool === "offset" || tool === "cad" || tool === "room-cut" || tool === "area" || tool === "area-cut") return;
    const definitionId = e.dataTransfer.getData(
      "application/x-arqplan-furniture",
    );
    const openingId = e.dataTransfer.getData("application/x-arqplan-opening");
    const electricalId =
      getDraggedElectricalId() ||
      e.dataTransfer.getData("application/x-arqplan-electrical");
    const plannedId = e.dataTransfer.getData("application/x-arqplan-planned"),
      floorId = e.dataTransfer.getData("application/x-arqplan-floor");
    if (
      (!definitionId &&
        !openingId &&
        !electricalId &&
        !plannedId &&
        !floorId) ||
      !wrap.current
    )
      return;
    const rect = wrap.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - pos.x) / scale / PPM,
      y = (e.clientY - rect.top - pos.y) / scale / PPM;
    if (definitionId) addFurniture(definitionId, x, y);
    else if (plannedId) {
      const definition = getPlannedDefinition(plannedId);
      if (definition) {
        startPlannedFurniturePlacement(definition.defaults);
        usePlanStore.getState().placePendingPlannedFurniture(x, y);
      }
    } else if (floorId) {
      const floor = getFloorDefinition(floorId),
        room = project.rooms.find(
          (item) =>
            shapeContains(item,{x,y}),
        );
      if (floor && room) applyFloorToRoom(room.id, floor);
    } else if (openingId) {
      const result = addOpening(openingId, x, y);
      setDropMessage(result.message);
      window.setTimeout(() => setDropMessage(""), 2400);
    } else {
      const result = addElectricalPoint(electricalId, x, y);
      setDropMessage(result.message);
      window.setTimeout(() => setDropMessage(""), 2400);
    }
    setOpeningPreview(null);
    setElectricalPreview(null);
    clearDraggedOpeningId();
    clearDraggedElectricalId();
    setFloorHoverRoomId(null);
  };
  const onCanvasDragOver = (e: React.DragEvent) => {
    if (verticalPlacement || tool === "offset" || tool === "cad" || tool === "room-cut" || tool === "area" || tool === "area-cut") {
      e.preventDefault();
      e.dataTransfer.dropEffect = "none";
      return;
    }
    const furniture = e.dataTransfer.types.includes(
        "application/x-arqplan-furniture",
      ),
      opening = e.dataTransfer.types.includes("application/x-arqplan-opening"),
      electrical =
        e.dataTransfer.types.includes("application/x-arqplan-electrical") ||
        !!getDraggedElectricalId(),
      planned = e.dataTransfer.types.includes("application/x-arqplan-planned"),
      floor = e.dataTransfer.types.includes("application/x-arqplan-floor");
    if (!furniture && !opening && !electrical && !planned && !floor) return;
    e.preventDefault();
    if (furniture) {
      e.dataTransfer.dropEffect = "copy";
      setOpeningPreview(null);
      setElectricalPreview(null);
      return;
    }
    const rect = wrap.current?.getBoundingClientRect();
    if (!rect) {
      e.dataTransfer.dropEffect = "none";
      return;
    }
    const point = {
        x: (e.clientX - rect.left - pos.x) / scale / PPM,
        y: (e.clientY - rect.top - pos.y) / scale / PPM,
      },
      projection = findNearestWall(point, project.walls);
    if (planned || floor) {
      const room = project.rooms.find(
        (item) =>
          shapeContains(item,point),
      );
      setFloorHoverRoomId(room?.id ?? null);
      e.dataTransfer.dropEffect = room ? "copy" : "none";
      setOpeningPreview(null);
      setElectricalPreview(null);
      return;
    }
    if (electrical) {
      const definition = getElectricalDefinition(
        getDraggedElectricalId() ||
          e.dataTransfer.getData("application/x-arqplan-electrical") ||
          e.dataTransfer.getData("text/plain"),
      );
      if (!definition || !projection) {
        setElectricalPreview(null);
        e.dataTransfer.dropEffect = "none";
        return;
      }
      const valid = projection.distance <= 0.75;
      setOpeningPreview(null);
      setElectricalPreview({
        definition,
        wall: projection.wall,
        offset: Math.max(0.02, Math.min(0.98, projection.offset)),
        valid,
      });
      e.dataTransfer.dropEffect = valid ? "copy" : "none";
      return;
    }
    const definition = getOpeningDefinition(
      getDraggedOpeningId() ||
        e.dataTransfer.getData("application/x-arqplan-opening") ||
        e.dataTransfer.getData("text/plain"),
    );
    if (!definition || !wrap.current) {
      e.dataTransfer.dropEffect = "none";
      return;
    }
    if (!projection) {
      setOpeningPreview(null);
      e.dataTransfer.dropEffect = "none";
      return;
    }
    const validation = validateOpeningPlacement(
        definition,
        projection,
        project.openings ?? [],
      ),
      near = projection.distance <= 0.75,
      valid = near && validation.valid,
      message = !near ? "Aproxime o item de uma parede." : validation.message;
    setOpeningPreview({
      definition,
      wall: projection.wall,
      offset: validation.offset,
      valid,
      message,
    });
    e.dataTransfer.dropEffect = valid ? "copy" : "none";
  };
  const onCanvasDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setOpeningPreview(null);
      setElectricalPreview(null);
      setFloorHoverRoomId(null);
    }
  };
  const connectionPoint =
    wallDrawing.end && wallSettings.connectedMode
      ? nearestConnection(wallDrawing.end, project.walls)
      : undefined;
  return (
    <div
      className="canvas-wrap"
      ref={wrap}
      onDragOver={onCanvasDragOver}
      onDragLeave={onCanvasDragLeave}
      onDrop={onDrop}
    >
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        scaleX={scale}
        scaleY={scale}
        x={pos.x}
        y={pos.y}
        draggable={!verticalPlacement&&tool === "pan"}
        onDragEnd={(e) => {
          if (e.target !== stageRef.current) return;
          setPos({ x: e.target.x(), y: e.target.y() });
        }}
        onMouseDown={onDown}
        onMouseMove={onMove}
        onMouseUp={onUp}
        onMouseLeave={() => {
          if (offsetActive) offsetUpdate(null);
          if(cadActive){cadStart.current=null;setCadBox(null);}if(["room-cut","area","area-cut"].includes(tool))setDraft(null);
        }}
        onWheel={onWheel}
      >
        <Layer listening={false}>{grid}</Layer>
        {!electricalOnly&&<Layer listening={tool==="select"&&!verticalPlacement}>
          {(project.areas??[]).map(a=>{const chosen=selected?.type==="area"&&selected.id===a.id;const label=shapeLabel(a);return <Group key={a.id} onClick={e=>{if(tool!=="select")return;e.cancelBubble=true;setSelected({type:"area",id:a.id});}}>
            {shapePieces(a).map((r,i)=><Rect key={i} x={r.x*PPM} y={r.y*PPM} width={r.width*PPM} height={r.length*PPM} fill={a.kind==="garden"?"#86ad6740":"#a8c9a440"}/>)}
            {(a.showBoundary||chosen)&&shapeEdges(a).map((edge,i)=><Line key={i} points={[edge.a.x*PPM,edge.a.y*PPM,edge.b.x*PPM,edge.b.y*PPM]} stroke={chosen?"#2979ff":"#52805c"} strokeWidth={2/scale} dash={[7/scale,4/scale]} hitStrokeWidth={12/scale}/>)}
            <Text x={label.x*PPM-100/scale} y={label.y*PPM-12/scale} width={200/scale} align="center" fontSize={12/scale} fill="#365d43" text={`${a.name} · ${shapeArea(a).toFixed(2)} m²`} listening={false}/>
            {a.showDimensions&&<><Text x={a.x*PPM} y={a.y*PPM-18/scale} width={a.width*PPM} align="center" fontSize={11/scale} fill="#365d43" text={`${a.width.toFixed(2)} m`} listening={false}/><Text x={a.x*PPM-18/scale} y={(a.y+a.length/2)*PPM} rotation={-90} fontSize={11/scale} fill="#365d43" text={`${a.length.toFixed(2)} m`} listening={false}/></>}
          </Group>})}
        </Layer>}

        <Layer listening={!verticalPlacement&&tool !== "offset" && tool !== "cad" && tool !== "room-cut" && tool !== "area" && tool !== "area-cut"}>
          {!electricalOnly &&
            visibleRooms.map((room) => (
              <MovableRoomElement
                key={room.id}
                room={room}
                scale={scale}
                settings={visibleDimensionSettings}
                onDimensionEdit={(target, side, position) => {
                  if (target.locked || isEntityLocked(project, target, "floors")) return;
                  setDimensionEdit({
                    roomId: target.id,
                    side,
                    position,
                    value:
                      side === "top" || side === "bottom"
                        ? target.width
                        : target.length,
                  });
                }}
              />
            ))}
          {floorHoverRoomId &&
            (() => {
              const room = project.rooms.find(
                (item) => item.id === floorHoverRoomId,
              );
              return room ? (
                <Rect
                  x={room.x * PPM}
                  y={room.y * PPM}
                  width={room.width * PPM}
                  height={room.length * PPM}
                  fill="#2979ff22"
                  stroke="#2979ff"
                  strokeWidth={3 / scale}
                  dash={[8 / scale, 4 / scale]}
                  listening={false}
                />
              ) : null;
            })()}
          {tool === "place-furniture" && pendingPlannedFurniture && (
            <Group
              x={pointer.x * PPM}
              y={pointer.y * PPM}
              opacity={floorHoverRoomId?.length ? 0.8 : 0.45}
              listening={false}
            >
              <Rect
                x={(-pendingPlannedFurniture.width * PPM) / 2}
                y={(-pendingPlannedFurniture.depth * PPM) / 2}
                width={pendingPlannedFurniture.width * PPM}
                height={pendingPlannedFurniture.depth * PPM}
                fill={pendingPlannedFurniture.color}
                stroke={floorHoverRoomId ? "#2979ff" : "#d33"}
                strokeWidth={2 / scale}
                dash={[6 / scale, 3 / scale]}
              />
              {Array.from(
                { length: Math.max(1, pendingPlannedFurniture.modules) - 1 },
                (_, index) => (
                  <Line
                    key={index}
                    points={[
                      (-pendingPlannedFurniture.width * PPM) / 2 +
                        ((pendingPlannedFurniture.width * PPM) /
                          pendingPlannedFurniture.modules) *
                          (index + 1),
                      (-pendingPlannedFurniture.depth * PPM) / 2,
                      (-pendingPlannedFurniture.width * PPM) / 2 +
                        ((pendingPlannedFurniture.width * PPM) /
                          pendingPlannedFurniture.modules) *
                          (index + 1),
                      (pendingPlannedFurniture.depth * PPM) / 2,
                    ]}
                    stroke={pendingPlannedFurniture.doorColor}
                  />
                ),
              )}
              <Text
                x={(-pendingPlannedFurniture.width * PPM) / 2}
                y={(pendingPlannedFurniture.depth * PPM) / 2 + 5}
                width={pendingPlannedFurniture.width * PPM}
                align="center"
                text="Clique para posicionar"
                fontSize={10 / scale}
                fill={floorHoverRoomId ? "#245c9b" : "#b33"}
              />
            </Group>
          )}
          {(showDetectedRooms || project.rooms.length === 0) && (
            <WallPolygonRooms walls={visibleWalls} scale={scale} />
          )}
          {visibleWalls.map((wall) => (
            <WallElement
              key={wall.id}
              wall={wall}
              walls={visibleWalls}
              scale={scale}
              onMetricEdit={(target, metric, position) =>
                setWallMetricEdit({
                  wallId: target.id,
                  metric,
                  position,
                  value:
                    metric === "length"
                      ? calculateWallLength(target)
                      : calculateWallAngle(target),
                })
              }
            />
          ))}
          {openingPreview && (
            <OpeningDropPreview
              definition={openingPreview.definition}
              wall={openingPreview.wall}
              offset={openingPreview.offset}
              valid={openingPreview.valid}
              scale={scale}
            />
          )}
          {electricalPreview && (
            <ElectricalDropPreview
              definition={electricalPreview.definition}
              wall={electricalPreview.wall}
              offset={electricalPreview.offset}
              valid={electricalPreview.valid}
              scale={scale}
            />
          )}
          {!electricalOnly &&
            visibleOpenings.map((opening) => {
              const wall = visibleWalls.find((w) => w.id === opening.wallId);
              return wall ? (
                <Opening2D key={opening.id} opening={opening} wall={wall} />
              ) : null;
            })}
          {visibleElectrical.map((point) => {
            const wall = visibleWalls.find((w) => w.id === point.wallId);
            return wall ? (
              <ElectricalPoint2D key={point.id} point={point} wall={wall} />
            ) : null;
          })}
          {!electricalOnly &&
            [...visibleFurniture]
              .sort((a, b) => Number(isGrassDefinition(b.definitionId))-Number(isGrassDefinition(a.definitionId)) || a.zIndex - b.zIndex)
              .map((item) => <Furniture2D key={item.id} item={item} />)}
          {!electricalOnly && (
            <MeasurementTool
              items={visibleMeasurements}
              scale={scale}
              settings={visibleDimensionSettings}
              selectedId={
                selected?.type === "measurement" ? selected.id : undefined
              }
              onSelect={(id) => setSelected({ type: "measurement", id })}
            />
          )}
          {tool === "wall" && wallDrawing.start && wallDrawing.end && (
            <WallPreview
              start={wallDrawing.start}
              end={wallDrawing.end}
              scale={scale}
            />
          )}
          {tool === "wall" && connectionPoint && (
            <WallConnectionIndicator point={connectionPoint} scale={scale} />
          )}
          {draft &&
            tool !== "offset" &&
            (tool === "measure" ? (
              <Line
                points={[
                  draft.start.x * PPM,
                  draft.start.y * PPM,
                  draft.end.x * PPM,
                  draft.end.y * PPM,
                ]}
                stroke={tool === "measure" ? dimensions.lineColor : "#f06f33"}
                strokeWidth={tool === "measure" ? 2 / scale : 10}
                lineCap="round"
                dash={[8, 5]}
              />
            ) : (
              <Rect
                x={Math.min(draft.start.x, draft.end.x) * PPM}
                y={Math.min(draft.start.y, draft.end.y) * PPM}
                width={Math.abs(draft.end.x - draft.start.x) * PPM}
                height={Math.abs(draft.end.y - draft.start.y) * PPM}
                fill={tool==="room-cut"||tool==="area-cut"?"#dc262633":tool==="area"?"#52805c33":"#f06f3322"}
                stroke={tool==="room-cut"||tool==="area-cut"?"#dc2626":tool==="area"?"#52805c":"#f06f33"}
                dash={[8, 5]}
              />
            ))}
        </Layer>
        {showBelow&&lower&&!electricalOnly&&<Layer listening={false}>{floorContent(project,lower.id).walls.map(w=><Line key={w.id} points={[w.start.x*PPM,w.start.y*PPM,w.end.x*PPM,w.end.y*PPM]} stroke="#82958b" strokeWidth={Math.max(w.thickness*PPM,1/scale)} opacity={.35} dash={[5/scale,5/scale]}/>)}</Layer>}
        {!electricalOnly && <Layer listening={false}>
          {building.slabs.filter(s=>s.floorId===building.activeId).flatMap(s=>shapePieces(s,openingsFor(building,building.activeId)).map((a,i)=><Rect key={`${s.id}-${i}`} x={a.x*PPM} y={a.y*PPM} width={a.width*PPM} height={a.length*PPM} stroke="#6f8276" strokeWidth={1/scale} dash={[6/scale,4/scale]}/>))}
          {openingsFor(building,building.activeId).map((a,i)=><Group key={`void-${i}`}><Rect x={a.x*PPM} y={a.y*PPM} width={a.width*PPM} height={a.length*PPM} fill="#ffffff44" stroke="#51695b" dash={[6/scale,4/scale]} strokeWidth={1/scale}/><Text x={a.x*PPM+4} y={a.y*PPM+4} text="VAZIO" fill="#51695b" fontSize={11/scale}/></Group>)}
          {building.stairs.filter(s=>s.from===building.activeId).map(s=><Group key={s.id}>{stairSteps(building,s).map((t,i)=><Line key={i} points={stepOutline(s,t).flatMap(p=>[p.x*PPM,p.y*PPM])} closed fill="#e4e8df" stroke="#52675b" strokeWidth={1/scale}/>)}<Text x={s.x*PPM} y={s.y*PPM-15/scale} text="ESCADA · SOBE" fontSize={11/scale} fill="#17664f"/></Group>)}
        </Layer>}
        {verticalPlacement&&<Layer listening={false}>{verticalPlacement.kind==='slab'?shapePieces({...verticalPlacement.value,...pointer}).map((a,i)=><Rect key={i} x={a.x*PPM} y={a.y*PPM} width={a.width*PPM} height={a.length*PPM} fill="#16896922" stroke="#168969" strokeWidth={2/scale} dash={[6/scale,4/scale]}/>):stairSteps(building,verticalPlacement.value).map((t,i)=><Line key={i} points={stepOutline({...verticalPlacement.value,...pointer},t).flatMap(p=>[p.x*PPM,p.y*PPM])} closed fill="#16896922" stroke="#168969" strokeWidth={1/scale}/>)}</Layer>}
        {/* Offset overlay: visual feedback never intercepts pointer events. */}
        {cadActive && <Layer listening={false}>
          {cadSelected.map(w=><Line key={w.id} points={[w.start.x*PPM,w.start.y*PPM,w.end.x*PPM,w.end.y*PPM]} stroke="#2563eb" opacity={0.7} strokeWidth={Math.max(w.thickness*PPM,3/scale)}/>)}
          {cadPreviewWalls.map(w=><Line key={`preview-${w.id}`} points={[w.start.x*PPM,w.start.y*PPM,w.end.x*PPM,w.end.y*PPM]} stroke="#168969" opacity={0.85} strokeWidth={Math.max(w.thickness*PPM,3/scale)} dash={[7/scale,4/scale]}/>)}
          {cadPoints.map((p,i)=><Group key={i}><Rect x={p.x*PPM-4/scale} y={p.y*PPM-4/scale} width={8/scale} height={8/scale} fill="#168969"/><Text x={p.x*PPM+6/scale} y={p.y*PPM} text={String(i+1)} fontSize={12/scale} fill="#168969"/></Group>)}
          {cadPoints.length>0&&neededPoints===2&&<Line points={[cadPoints[0].x*PPM,cadPoints[0].y*PPM,(cadPoints[1]??pointer).x*PPM,(cadPoints[1]??pointer).y*PPM]} stroke="#168969" strokeWidth={2/scale} dash={[6/scale,4/scale]}/>}
          {cadBox&&<Rect x={Math.min(cadBox.start.x,cadBox.end.x)*PPM} y={Math.min(cadBox.start.y,cadBox.end.y)*PPM} width={Math.abs(cadBox.start.x-cadBox.end.x)*PPM} height={Math.abs(cadBox.start.y-cadBox.end.y)*PPM} fill="#2563eb18" stroke="#2563eb" strokeWidth={1/scale}/>}
        </Layer>}
        {offsetActive && offsetSource && (
          <Layer listening={false}>
            <Line
              points={[
                offsetSource.start.x * PPM,
                offsetSource.start.y * PPM,
                offsetSource.end.x * PPM,
                offsetSource.end.y * PPM,
              ]}
              stroke="#2563eb"
              strokeWidth={Math.max(offsetSource.thickness * PPM, 3 / scale)}
              opacity={0.75}
              lineCap="butt"
            />
            {offsetPreview &&
              (() => {
                const sourceCenter = {
                  x: (offsetSource.start.x + offsetSource.end.x) / 2,
                  y: (offsetSource.start.y + offsetSource.end.y) / 2,
                };
                const previewCenter = {
                  x: (offsetPreview.start.x + offsetPreview.end.x) / 2,
                  y: (offsetPreview.start.y + offsetPreview.end.y) / 2,
                };
                const dx = previewCenter.x - sourceCenter.x;
                const dy = previewCenter.y - sourceCenter.y;
                const length = Math.hypot(dx, dy);
                if (!Number.isFinite(length) || length <= 0) return null;
                const nx = dx / length,
                  ny = dy / length;
                const inset =
                  offsetSettings.reference === "face"
                    ? offsetSource.thickness / 2
                    : 0;
                const a = {
                  x: sourceCenter.x + nx * inset,
                  y: sourceCenter.y + ny * inset,
                };
                const b = {
                  x: previewCenter.x - nx * inset,
                  y: previewCenter.y - ny * inset,
                };
                const color = offsetPreview.valid ? "#168969" : "#dc2626";
                return (
                  <Group listening={false}>
                    <Line
                      points={[
                        offsetPreview.start.x * PPM,
                        offsetPreview.start.y * PPM,
                        offsetPreview.end.x * PPM,
                        offsetPreview.end.y * PPM,
                      ]}
                      stroke={color}
                      strokeWidth={Math.max(
                        offsetSource.thickness * PPM,
                        2 / scale,
                      )}
                      dash={[10 / scale, 5 / scale]}
                      opacity={0.8}
                      lineCap="butt"
                    />
                    <Line
                      points={[a.x * PPM, a.y * PPM, b.x * PPM, b.y * PPM]}
                      stroke={color}
                      strokeWidth={1.5 / scale}
                    />
                    {[a, b].map((point, index) => (
                      <Line
                        key={index}
                        points={[
                          point.x * PPM - (ny * 5) / scale,
                          point.y * PPM + (nx * 5) / scale,
                          point.x * PPM + (ny * 5) / scale,
                          point.y * PPM - (nx * 5) / scale,
                        ]}
                        stroke={color}
                        strokeWidth={1.5 / scale}
                      />
                    ))}
                    <Text
                      x={((a.x + b.x) * PPM) / 2 - 65 / scale}
                      y={((a.y + b.y) * PPM) / 2 - 19 / scale}
                      width={130 / scale}
                      align="center"
                      fontSize={12 / scale}
                      fontStyle="bold"
                      fill={color}
                      text={`${offsetPreview.distance.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} m`}
                    />
                  </Group>
                );
              })()}
          </Layer>
        )}
      </Stage>
      {(tool==="area"||tool==="area-cut")&&<div className="vertical-placement-tip">{tool==="area"?"Arraste para definir os limites do terreno.":"Arraste a região a remover da área."} <button onClick={()=>usePlanStore.getState().setTool("select")}>Cancelar (Esc)</button></div>}
      {tool==="room-cut"&&<div className="vertical-placement-tip">Arraste a área a retirar. Para recortar um canto, ultrapasse a borda. <button onClick={()=>usePlanStore.getState().setTool("select")}>Cancelar (Esc)</button></div>}
      {cadActive && <div className="cad-tools-panel">
        <div className="cad-tools-head"><b>Ferramentas CAD · Paredes</b><button type="button" onClick={()=>usePlanStore.getState().setTool("select")}>Fechar</button></div>
        <label>Operação<select value={cadOp} onChange={e=>selectCadOp(e.target.value as CadOperation)}>
          {Object.entries({trim:"Trim — Aparar",extend:"Extend — Estender",join:"Join — Unir",break:"Break — Dividir",mirror:"Mirror — Espelhar",array:"Matriz linear","rect-array":"Matriz retangular","polar-array":"Matriz polar",chamfer:"Chamfer — Chanfro",fillet:"Fillet — Curva segmentada"}).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></label>
        <small>{cadIds.length} selecionada(s). Clique para alternar seleção; Shift + arrastar para selecionar por área.</small>
        <small>{cadOp==="trim"?"Selecione primeiro a parede a aparar, depois o limite; indique o trecho a remover.":cadOp==="extend"?"Primeiro a parede a estender, depois o limite.":cadOp==="break"?"Selecione uma parede e indique a divisão.":cadOp==="join"?"Selecione duas paredes colineares, no mesmo sentido.":cadOp==="mirror"?"Selecione paredes sem vínculos e indique dois pontos do eixo.":cadOp==="polar-array"?"Selecione paredes sem vínculos e indique o centro da matriz.":cadOp.includes("array")?"Selecione paredes sem vínculos e indique dois pontos da direção.":"Selecione duas paredes com quina comum."}</small>
        {(["array","rect-array","chamfer","fillet"].includes(cadOp))&&<label>{cadOp==="fillet"?"Raio (m)":"Distância (m)"}<input inputMode="decimal" value={cadDistance} onChange={e=>setCadDistance(e.target.value)}/></label>}
        {cadOp.includes("array")&&<label>Quantidade (inclui original)<input type="number" min="2" max="50" value={cadCount} onChange={e=>setCadCount(e.target.value)}/></label>}
        {cadOp==="rect-array"&&<label>Linhas<input type="number" min="1" max="20" value={cadRows} onChange={e=>setCadRows(e.target.value)}/></label>}
        {cadOp==="polar-array"&&<label>Ângulo total (°)<input inputMode="decimal" value={cadAngle} onChange={e=>setCadAngle(e.target.value)}/></label>}
        {neededPoints>0&&<button type="button" onClick={()=>{setCadPoints([]);setCadPicking(true);}}>{cadPicking?`Clique na planta (${cadPoints.length}/${neededPoints})`:`Indicar ${neededPoints} ponto(s) (${cadPoints.length}/${neededPoints})`}</button>}
        <div className="cad-tools-row"><button type="button" onClick={()=>{setCadIds([]);setCadPoints([]);setCadPicking(false);}}>Limpar</button><button type="button" onClick={applyCad} disabled={!cadIds.length||cadPoints.length<neededPoints||!!cadPreviewError}>Aplicar</button></div>
        {cadPreviewError&&<small style={{color:"#b91c1c"}}>{cadPreviewError}</small>}
        <div className="cad-tools-row"><button type="button" onClick={copyCad}>Copiar</button><button type="button" onClick={pasteCad}>Colar no cursor</button></div>
        <div className="cad-tools-row"><button type="button" aria-pressed={wallSettings.osnap!==false} onClick={()=>usePlanStore.getState().updateWallSettings({osnap:wallSettings.osnap===false})}>OSNAP F3</button><button type="button" aria-pressed={!!wallSettings.ortho} onClick={()=>usePlanStore.getState().updateWallSettings({ortho:!wallSettings.ortho})}>ORTHO F8</button></div>
        <form onSubmit={e=>{e.preventDefault();submitCadCommand();}}><label>Comando CAD<input list="cad-command-list" placeholder="TR, EX, J, BR…" value={cadCommand} onChange={e=>setCadCommand(e.target.value)}/></label><datalist id="cad-command-list">{Object.keys(commandMap).map(cmd=><option key={cmd} value={cmd}/>)}</datalist><button type="submit">Executar</button></form>
        {cadLog.length>0&&<div className="cad-tools-log" aria-live="polite">{cadLog.map((line,i)=><div key={i}>{line}</div>)}</div>}
      </div>}
      {offsetActive && (
        <div
          className="offset-tool-panel"
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 5,
            width: 285,
            maxWidth: "calc(100% - 24px)",
            padding: 12,
            boxSizing: "border-box",
            background: "#fff",
            border: "1px solid #dbe4df",
            borderRadius: 9,
            boxShadow: "0 4px 16px #26382e18",
            fontSize: 12,
            display: "grid",
            gap: 9,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <b>Offset · Parede paralela</b>
            <button type="button" onClick={offsetCancel} title="Cancelar (Esc)">
              Fechar
            </button>
          </div>
          <label style={{ display: "grid", gap: 4 }}>
            Distância (m)
            <input
              type="text"
              inputMode="decimal"
              value={offsetDistanceText}
              aria-invalid={!offsetDistanceValid}
              onChange={(event) => {
                const value = event.target.value;
                setOffsetDistanceText(value);
                const parsed = Number(value.replace(",", "."));
                if (value.trim() && Number.isFinite(parsed) && parsed > 0)
                  setOffsetDistance(parsed);
                else offsetUpdate(null);
              }}
              style={{ width: "100%", boxSizing: "border-box", padding: 7 }}
            />
          </label>
          <label style={{ display: "grid", gap: 4 }}>
            Referência da distância
            <select
              value={offsetSettings.reference}
              onChange={(event) =>
                setOffsetReference(
                  event.target.value === "face" ? "face" : "center",
                )
              }
            >
              <option value="center">Entre eixos</option>
              <option value="face">Entre faces</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={offsetSettings.repeat}
              onChange={(event) => setOffsetRepeat(event.target.checked)}
            />{" "}
            Offset consecutivo
          </label>
          <label>
            <input
              type="checkbox"
              checked={offsetSettings.copyOpenings}
              onChange={(event) => setOffsetCopyOpenings(event.target.checked)}
            />{" "}
            Copiar portas e janelas
          </label>
          <small
            role="status"
            style={{ color: offsetDistanceValid ? "#17664f" : "#b91c1c" }}
          >
            {!offsetDistanceValid
              ? "Informe uma distância maior que zero."
              : offsetState.step === "select-source"
                ? "1. Clique na parede original."
                : "2. Mova o mouse e clique no lado desejado. Esc cancela."}
          </small>
        </div>
      )}
      {verticalPlacement&&<div className="vertical-placement-tip">Clique na planta para posicionar {verticalPlacement.kind==='slab'?'a laje':'a escada'}. <button onClick={onVerticalCancel}>Cancelar · Esc</button></div>}
      <div className="canvas-status">
        <span>{building.levels.find(l=>l.id===building.activeId)?.name}</span>
        <span>X {pointer.x.toFixed(2)} m</span>
        <span>Y {pointer.y.toFixed(2)} m</span>
        <span>{Math.round(scale * 100)}%</span>
      </div>
      <div
        className="canvas-view-controls"
        aria-label="Controles de enquadramento"
      >
        {project.rooms.length > 0 && (
          <button
            type="button"
            aria-pressed={showDetectedRooms}
            onClick={() => setShowDetectedRooms((value) => !value)}
            title="Alternar ambientes detectados pelas paredes"
          >
            {showDetectedRooms ? "Ocultar detectados" : "Mostrar detectados"}
          </button>
        )}
        <button
          onClick={() => fitView()}
          title="Ajustar todo o projeto à área disponível"
        >
          Ajustar à tela
        </button>
        <button onClick={() => fitView(1)} title="Centralizar com zoom de 100%">
          100%
        </button>
      </div>
      {(movementWarning || dropMessage) && (
        <div className="drop-message">{movementWarning || dropMessage}</div>
      )}
      {draft && tool === "measure" && (
        <div className="live-measure">
          {formatMeasure(measureDistance(draft.start, draft.end), dimensions)}
        </div>
      )}
      {!offsetActive && !cadActive && tool!=="room-cut" && tool!=="area" && tool!=="area-cut" && dimensionEdit && (
        <DimensionEditor
          position={dimensionEdit.position}
          value={dimensionEdit.value}
          onCancel={() => setDimensionEdit(null)}
          onConfirm={(value, fixed) => {
            const room = project.rooms.find(
              (r) => r.id === dimensionEdit.roomId,
            );
            if (room && !room.locked && !isEntityLocked(project, room, "floors")) {
              const horizontal =
                dimensionEdit.side === "top" || dimensionEdit.side === "bottom";
              updateRoom(
                room.id,
                horizontal
                  ? {
                      width: value,
                      ...(fixed === "end"
                        ? { x: room.x + room.width - value }
                        : {}),
                    }
                  : {
                      length: value,
                      ...(fixed === "end"
                        ? { y: room.y + room.length - value }
                        : {}),
                    },
              );
            }
            setDimensionEdit(null);
          }}
        />
      )}
      {tool === "wall" && wallDrawing.active && wallDrawing.end && (
        <WallDrawingTool
          position={screenPointer}
          length={wallDrawing.length}
          angle={wallDrawing.angle}
          segmentId={wallDrawing.segmentId}
          lengthInputRef={wallLengthInputRef}
          onLength={wallDrawing.setLength}
          onAngle={wallDrawing.setAngle}
          onConfirm={wallDrawing.confirm}
          onCancel={wallDrawing.cancel}
        />
      )}
      {!offsetActive && !cadActive && tool!=="room-cut" && tool!=="area" && tool!=="area-cut" && wallMetricEdit && (
        <WallMetricEditor
          position={wallMetricEdit.position}
          metric={wallMetricEdit.metric}
          value={wallMetricEdit.value}
          onCancel={() => setWallMetricEdit(null)}
          onConfirm={(value) => {
            const wall = project.walls.find(
              (item) => item.id === wallMetricEdit.wallId,
            );
            if (wall) {
              const length = calculateWallLength(wall),
                angle = calculateWallAngle(wall);
              setWallMetrics(
                wall.id,
                wallMetricEdit.metric === "length" ? value : length,
                wallMetricEdit.metric === "angle" ? value : angle,
                "start",
                wallSettings.connectedMode,
              );
            }
            setWallMetricEdit(null);
          }}
        />
      )}
      {project.walls.length === 0 &&
        project.rooms.length === 0 && !(project.areas??[]).length &&
        !(project.furniture ?? []).length &&
        !draft &&
        !offsetActive && !cadActive && !electricalOnly && !verticalPlacement && tool==="select" &&
        !wallDrawing.active && (
          <div className="empty-canvas pro-quick-start">
            <div className="empty-icon">⌗</div>
            <b>Vamos começar seu projeto?</b>
            <span>Escolha como iniciar sua planta.</span>
            <div className="pro-quick-grid">
              <button type="button" onClick={()=>onQuickStart?.("area")}><b>Definir terreno</b><small>Área / Terreno · T</small></button>
              <button type="button" onClick={()=>onQuickStart?.("wall")}><b>Desenhar do zero</b><small>Ferramenta Parede · W</small></button>
              <button type="button" onClick={()=>onQuickStart?.("templates")}><b>Usar um template</b><small>Modelos prontos para editar</small></button>
              <button type="button" onClick={()=>onQuickStart?.("import")}><b>Importar projeto</b><small>Backup JSON existente</small></button>
              <button type="button" onClick={()=>onQuickStart?.("floors")}><b>Criar sobrado</b><small>Pavimentos e escadas</small></button>
            </div>
          </div>
        )}
    </div>
  );
}
