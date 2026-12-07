import React, { useEffect, useRef, useState } from "react";
import { Stage, Layer, Group, Line, Rect, Text, Circle } from "react-konva";
import type Konva from "konva";
import { activeProject, DEFAULT_DIMENSION_SETTINGS, usePlanStore } from "./store";
import type { ElectricalDefinition, OpeningDefinition, Point, Wall } from "./types";
import { Furniture2D } from "./features/furniture/Furniture2D";
import { Opening2D } from "./features/construction/Opening2D";
import { OpeningDropPreview } from "./features/construction/OpeningDropPreview";
import { getOpeningDefinition } from "./features/construction/openingsCatalog";
import { findNearestWall, validateOpeningPlacement } from "./features/construction/openingGeometry";
import { clearDraggedOpeningId, getDraggedOpeningId } from "./features/construction/openingDragState";
import { MovableRoomElement } from "./features/movement/MovableRoomElement";
import { WallElement } from "./features/movement/WallElement";
import { useWallDrawing } from "./features/walls/useWallDrawing";
import { WallPreview } from "./features/walls/WallPreview";
import { WallDrawingTool } from "./features/walls/WallDrawingTool";
import { WallMetricEditor } from "./features/walls/WallMetricEditor";
import { WallConnectionIndicator } from "./features/walls/WallConnectionIndicator";
import { WallPolygonRooms } from "./features/walls/WallPolygonRooms";
import { calculateWallAngle, calculateWallLength, nearestConnection } from "./features/walls/wallGeometry";
import { DimensionEditor } from "./features/dimensions/DimensionEditor";
import { MeasurementTool } from "./features/dimensions/MeasurementTool";
import type { RoomSide } from "./features/dimensions/RoomDimensions";
import { formatMeasure, distance as measureDistance } from "./features/dimensions/geometry";
import { ElectricalPoint2D } from "./features/electrical/components/ElectricalPoint2D";
import { ElectricalDropPreview } from "./features/electrical/components/ElectricalDropPreview";
import { getElectricalDefinition } from "./features/electrical/catalog/electricalCatalog";
import { clearDraggedElectricalId, getDraggedElectricalId } from "./features/electrical/electricalDragState";
import { getPlannedDefinition } from "./features/custom-furniture/catalog/plannedCatalog";
import { getFloorDefinition } from "./features/floors/floorCatalog";

const PPM = 80;
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

export function Editor2D({electricalOnly=false}:{electricalOnly?:boolean}) {
  const wrap = useRef<HTMLDivElement>(null),
    stageRef = useRef<Konva.Stage>(null);
  const project = usePlanStore(activeProject);
  const {
    tool,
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
  const [size, setSize] = useState({ width: 900, height: 650 }),
    [scale, setScale] = useState(0.85);
  const [pos, setPos] = useState({ x: 100, y: 70 }),
    [draft, setDraft] = useState<{ start: Point; end: Point } | null>(null);
  const [pointer, setPointer] = useState<Point>({ x: 0, y: 0 });
  const [screenPointer, setScreenPointer] = useState<Point>({ x: 0, y: 0 });
  const [dropMessage, setDropMessage] = useState("");
  const [openingPreview,setOpeningPreview]=useState<{definition:OpeningDefinition;wall:Wall;offset:number;valid:boolean;message:string}|null>(null);
  const [electricalPreview,setElectricalPreview]=useState<{definition:ElectricalDefinition;wall:Wall;offset:number;valid:boolean}|null>(null);
  const [floorHoverRoomId,setFloorHoverRoomId]=useState<string|null>(null);
  const [dimensionEdit,setDimensionEdit]=useState<{roomId:string;side:RoomSide;position:{x:number;y:number};value:number}|null>(null);
  const [wallMetricEdit,setWallMetricEdit]=useState<{wallId:string;metric:'length'|'angle';position:Point;value:number}|null>(null);
  const dimensions=dimensionSettings??DEFAULT_DIMENSION_SETTINGS;
  const wallDrawing=useWallDrawing({walls:project.walls,settings:wallSettings,addWall});
  const wallDrawingActive=wallDrawing.active,confirmWallDrawing=wallDrawing.confirm,cancelWallDrawing=wallDrawing.cancel;
  useEffect(() => {
    if (!movementWarning) return;
    const timeout = window.setTimeout(() => {
      clearMovementWarning();
    }, 3200);
    return () => window.clearTimeout(timeout);
  }, [movementWarning, clearMovementWarning]);
  useEffect(() => {
    const onKey=(event:KeyboardEvent)=>{
      if(tool!=="wall"||!wallDrawingActive)return;
      if(event.key==="Enter"){event.preventDefault();confirmWallDrawing()}
      if(event.key==="Escape"){event.preventDefault();cancelWallDrawing()}
    };
    window.addEventListener("keydown",onKey);
    return()=>window.removeEventListener("keydown",onKey);
  },[tool,wallDrawingActive,confirmWallDrawing,cancelWallDrawing]);
  useEffect(()=>{if(tool!=="wall"&&wallDrawingActive)cancelWallDrawing()},[tool,wallDrawingActive,cancelWallDrawing]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      setSize({ width: e.contentRect.width, height: e.contentRect.height }),
    );
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  const meterPoint = (disableGrid=false) => {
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
  const onDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if(tool==='apply-floor'){const point=meterPoint(true),room=project.rooms.find(item=>point.x>=item.x&&point.x<=item.x+item.width&&point.y>=item.y&&point.y<=item.y+item.length);if(room&&floorBrush)applyFloorToRoom(room.id);return;}
    if(tool==='place-furniture'){const point=meterPoint(true);placePendingPlannedFurniture(point.x,point.y);return;}
    if(tool==="wall"&&e.evt.button===0){wallDrawing.click(meterPoint(true),e.evt);return;}
    if (tool === "select" || tool === "pan" || e.evt.button !== 0) {
      if (e.target === e.target.getStage()) setSelected(null);
      return;
    }
    const p = meterPoint();
    setDraft({ start: p, end: p });
  };
  const onMove = (e:Konva.KonvaEventObject<MouseEvent>) => {
    const stagePoint=stageRef.current?.getPointerPosition()??{x:0,y:0};
    setScreenPointer(stagePoint);
    const p = meterPoint(tool==="wall");
    setPointer(p);
    if(tool==='apply-floor'||tool==='place-furniture'){const room=project.rooms.find(item=>p.x>=item.x&&p.x<=item.x+item.width&&p.y>=item.y&&p.y<=item.y+item.length);setFloorHoverRoomId(room?.id??null)}else if(floorHoverRoomId)setFloorHoverRoomId(null);
    if(tool==="wall"&&wallDrawing.active)wallDrawing.update(p,e.evt);
    if (draft) setDraft({ ...draft, end: p });
  };
  const onUp = () => {
    if(tool==="wall")return;
    if (!draft) return;
    if (distance(draft.start, draft.end) > 0.15) {
      if(tool === "room")
        addRoom({
          x: Math.min(draft.start.x, draft.end.x),
          y: Math.min(draft.start.y, draft.end.y),
          width: Math.abs(draft.end.x - draft.start.x),
          length: Math.abs(draft.end.y - draft.start.y),
        });
      else if(tool === "measure") addMeasurement(draft.start,draft.end);
    }
    setDraft(null);
  };
  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const mouse = stageRef.current!.getPointerPosition()!,
      old = scale;
    const point = { x: (mouse.x - pos.x) / old, y: (mouse.y - pos.y) / old };
    const next = Math.max(
      0.25,
      Math.min(2.5, old * (e.evt.deltaY > 0 ? 0.9 : 1.1)),
    );
    setScale(next);
    setPos({ x: mouse.x - point.x * next, y: mouse.y - point.y * next });
  };
  const grid: React.ReactNode[] = [],
    worldW = size.width / scale + Math.abs(pos.x / scale) + 500,
    worldH = size.height / scale + Math.abs(pos.y / scale) + 500;
  for (let x = -1000; x < worldW; x += gridSize)
    grid.push(
      <Line
        key={`x${x}`}
        points={[x, -1000, x, worldH]}
        stroke={x % (gridSize * 5) === 0 ? "#d5d9d6" : "#e9ecea"}
        strokeWidth={1 / scale}
      />,
    );
  for (let y = -1000; y < worldH; y += gridSize)
    grid.push(
      <Line
        key={`y${y}`}
        points={[-1000, y, worldW, y]}
        stroke={y % (gridSize * 5) === 0 ? "#d5d9d6" : "#e9ecea"}
        strokeWidth={1 / scale}
      />,
    );
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const definitionId = e.dataTransfer.getData("application/x-arqplan-furniture");
    const openingId = e.dataTransfer.getData("application/x-arqplan-opening");
    const electricalId = getDraggedElectricalId()||e.dataTransfer.getData("application/x-arqplan-electrical");
    const plannedId=e.dataTransfer.getData("application/x-arqplan-planned"),floorId=e.dataTransfer.getData("application/x-arqplan-floor");
    if ((!definitionId && !openingId && !electricalId && !plannedId && !floorId) || !wrap.current) return;
    const rect = wrap.current.getBoundingClientRect();
    const x=(e.clientX - rect.left - pos.x) / scale / PPM,y=(e.clientY - rect.top - pos.y) / scale / PPM;
    if(definitionId)addFurniture(definitionId,x,y);else if(plannedId){const definition=getPlannedDefinition(plannedId);if(definition){startPlannedFurniturePlacement(definition.defaults);usePlanStore.getState().placePendingPlannedFurniture(x,y)}}else if(floorId){const floor=getFloorDefinition(floorId),room=project.rooms.find(item=>x>=item.x&&x<=item.x+item.width&&y>=item.y&&y<=item.y+item.length);if(floor&&room)applyFloorToRoom(room.id,floor)}else if(openingId){const result=addOpening(openingId,x,y);setDropMessage(result.message);window.setTimeout(()=>setDropMessage(""),2400)}else{const result=addElectricalPoint(electricalId,x,y);setDropMessage(result.message);window.setTimeout(()=>setDropMessage(""),2400)}
    setOpeningPreview(null);
    setElectricalPreview(null);
    clearDraggedOpeningId();
    clearDraggedElectricalId();
    setFloorHoverRoomId(null);
  };
  const onCanvasDragOver=(e:React.DragEvent)=>{
    const furniture=e.dataTransfer.types.includes("application/x-arqplan-furniture"),opening=e.dataTransfer.types.includes("application/x-arqplan-opening"),electrical=e.dataTransfer.types.includes("application/x-arqplan-electrical")||!!getDraggedElectricalId(),planned=e.dataTransfer.types.includes("application/x-arqplan-planned"),floor=e.dataTransfer.types.includes("application/x-arqplan-floor");
    if(!furniture&&!opening&&!electrical&&!planned&&!floor)return;
    e.preventDefault();
    if(furniture){e.dataTransfer.dropEffect="copy";setOpeningPreview(null);setElectricalPreview(null);return;}
    const rect=wrap.current?.getBoundingClientRect();
    if(!rect){e.dataTransfer.dropEffect="none";return;}
    const point={x:(e.clientX-rect.left-pos.x)/scale/PPM,y:(e.clientY-rect.top-pos.y)/scale/PPM},projection=findNearestWall(point,project.walls);
    if(planned||floor){const room=project.rooms.find(item=>point.x>=item.x&&point.x<=item.x+item.width&&point.y>=item.y&&point.y<=item.y+item.length);setFloorHoverRoomId(room?.id??null);e.dataTransfer.dropEffect=room?'copy':'none';setOpeningPreview(null);setElectricalPreview(null);return;}
    if(electrical){const definition=getElectricalDefinition(getDraggedElectricalId()||e.dataTransfer.getData("application/x-arqplan-electrical")||e.dataTransfer.getData("text/plain"));if(!definition||!projection){setElectricalPreview(null);e.dataTransfer.dropEffect="none";return;}const valid=projection.distance<=.75;setOpeningPreview(null);setElectricalPreview({definition,wall:projection.wall,offset:Math.max(.02,Math.min(.98,projection.offset)),valid});e.dataTransfer.dropEffect=valid?'copy':'none';return;}
    const definition=getOpeningDefinition(getDraggedOpeningId()||e.dataTransfer.getData("application/x-arqplan-opening")||e.dataTransfer.getData("text/plain"));
    if(!definition||!wrap.current){e.dataTransfer.dropEffect="none";return;}
    if(!projection){setOpeningPreview(null);e.dataTransfer.dropEffect="none";return;}
    const validation=validateOpeningPlacement(definition,projection,project.openings??[]),near=projection.distance<=.75,valid=near&&validation.valid,message=!near?'Aproxime o item de uma parede.':validation.message;
    setOpeningPreview({definition,wall:projection.wall,offset:validation.offset,valid,message});
    e.dataTransfer.dropEffect=valid?"copy":"none";
  };
  const onCanvasDragLeave=(e:React.DragEvent)=>{if(!e.currentTarget.contains(e.relatedTarget as Node)){setOpeningPreview(null);setElectricalPreview(null);setFloorHoverRoomId(null)}};
  const connectionPoint=wallDrawing.end&&wallSettings.connectedMode?nearestConnection(wallDrawing.end,project.walls):undefined;
  return (
    <div className="canvas-wrap" ref={wrap} onDragOver={onCanvasDragOver} onDragLeave={onCanvasDragLeave} onDrop={onDrop}>
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        scaleX={scale}
        scaleY={scale}
        x={pos.x}
        y={pos.y}
        draggable={tool === "pan"}
        onDragEnd={(e) => setPos({ x: e.target.x(), y: e.target.y() })}
        onMouseDown={onDown}
        onMouseMove={onMove}
        onMouseUp={onUp}
        onWheel={onWheel}
      >
        <Layer listening={false}>{grid}</Layer>
        <Layer>
          {project.rooms.slice(0,0).map((r) => (
            <React.Fragment key={r.id}>
              <Rect
                x={r.x * PPM}
                y={r.y * PPM}
                width={r.width * PPM}
                height={r.length * PPM}
                fill={r.color}
                stroke={selected?.id === r.id ? "#f06f33" : "#93a19b"}
                strokeWidth={(selected?.id === r.id ? 3 : 1.5) / scale}
                draggable={tool === "select"}
                onClick={() => setSelected({ type: "room", id: r.id })}
                onTap={() => setSelected({ type: "room", id: r.id })}
                onDragEnd={(e) =>
                  updateRoom(r.id, {
                    x: e.target.x() / PPM,
                    y: e.target.y() / PPM,
                  })
                }
              />
              <Text
                x={r.x * PPM}
                y={(r.y + r.length / 2) * PPM - 16}
                width={r.width * PPM}
                align="center"
                text={r.name}
                fontFamily="Inter, sans-serif"
                fontStyle="bold"
                fontSize={14 / scale}
                fill="#34423e"
                listening={false}
              />
              <Text
                x={r.x * PPM}
                y={(r.y + r.length / 2) * PPM + 3}
                width={r.width * PPM}
                align="center"
                text={`${(r.width * r.length).toFixed(1)} m²`}
                fontSize={12 / scale}
                fill="#68736f"
                listening={false}
              />
              <Text
                x={r.x * PPM}
                y={r.y * PPM - 19 / scale}
                width={r.width * PPM}
                align="center"
                text={`${r.width.toFixed(2)} m`}
                fontSize={11 / scale}
                fill="#6c7773"
                listening={false}
              />
            </React.Fragment>
          ))}
          {!electricalOnly&&project.rooms.map(room=><MovableRoomElement key={room.id} room={room} scale={scale} settings={dimensions} onDimensionEdit={(target,side,position)=>setDimensionEdit({roomId:target.id,side,position,value:side==='top'||side==='bottom'?target.width:target.length})}/>)}
          {floorHoverRoomId&&(()=>{const room=project.rooms.find(item=>item.id===floorHoverRoomId);return room?<Rect x={room.x*PPM} y={room.y*PPM} width={room.width*PPM} height={room.length*PPM} fill="#2979ff22" stroke="#2979ff" strokeWidth={3/scale} dash={[8/scale,4/scale]} listening={false}/>:null})()}
          {tool==='place-furniture'&&pendingPlannedFurniture&&<Group x={pointer.x*PPM} y={pointer.y*PPM} opacity={floorHoverRoomId?.length ? .8 : .45} listening={false}><Rect x={-pendingPlannedFurniture.width*PPM/2} y={-pendingPlannedFurniture.depth*PPM/2} width={pendingPlannedFurniture.width*PPM} height={pendingPlannedFurniture.depth*PPM} fill={pendingPlannedFurniture.color} stroke={floorHoverRoomId?'#2979ff':'#d33'} strokeWidth={2/scale} dash={[6/scale,3/scale]}/>{Array.from({length:Math.max(1,pendingPlannedFurniture.modules)-1},(_,index)=><Line key={index} points={[-pendingPlannedFurniture.width*PPM/2+pendingPlannedFurniture.width*PPM/pendingPlannedFurniture.modules*(index+1),-pendingPlannedFurniture.depth*PPM/2,-pendingPlannedFurniture.width*PPM/2+pendingPlannedFurniture.width*PPM/pendingPlannedFurniture.modules*(index+1),pendingPlannedFurniture.depth*PPM/2]} stroke={pendingPlannedFurniture.doorColor}/>) }<Text x={-pendingPlannedFurniture.width*PPM/2} y={pendingPlannedFurniture.depth*PPM/2+5} width={pendingPlannedFurniture.width*PPM} align="center" text="Clique para posicionar" fontSize={10/scale} fill={floorHoverRoomId?'#245c9b':'#b33'}/></Group>}
          <WallPolygonRooms walls={project.walls} scale={scale}/>
          {project.walls.slice(0,0).map((w) => {
            const length = distance(w.start, w.end),
              mx = ((w.start.x + w.end.x) / 2) * PPM,
              my = ((w.start.y + w.end.y) / 2) * PPM;
            return (
              <React.Fragment key={w.id}>
                <Line
                  points={[
                    w.start.x * PPM,
                    w.start.y * PPM,
                    w.end.x * PPM,
                    w.end.y * PPM,
                  ]}
                  stroke={selected?.id === w.id ? "#f06f33" : "#303b38"}
                  strokeWidth={Math.max(8, w.thickness * PPM)}
                  lineCap="round"
                  lineJoin="round"
                  hitStrokeWidth={24}
                  onClick={() => setSelected({ type: "wall", id: w.id })}
                />
                {selected?.id === w.id && (
                  <>
                    <Circle
                      x={w.start.x * PPM}
                      y={w.start.y * PPM}
                      radius={6 / scale}
                      fill="#fff"
                      stroke="#f06f33"
                      strokeWidth={2 / scale}
                    />
                    <Circle
                      x={w.end.x * PPM}
                      y={w.end.y * PPM}
                      radius={6 / scale}
                      fill="#fff"
                      stroke="#f06f33"
                      strokeWidth={2 / scale}
                    />
                    <Text
                      x={mx - 35}
                      y={my - 25 / scale}
                      width={70}
                      align="center"
                      text={`${length.toFixed(2)} m`}
                      fontSize={11 / scale}
                      fill="#33413d"
                    />
                  </>
                )}
              </React.Fragment>
            );
          })}
          {project.walls.map((wall)=><WallElement key={wall.id} wall={wall} scale={scale} onMetricEdit={(target,metric,position)=>setWallMetricEdit({wallId:target.id,metric,position,value:metric==='length'?calculateWallLength(target):calculateWallAngle(target)})}/>)}
          {openingPreview&&<OpeningDropPreview definition={openingPreview.definition} wall={openingPreview.wall} offset={openingPreview.offset} valid={openingPreview.valid} scale={scale}/>} 
          {electricalPreview&&<ElectricalDropPreview definition={electricalPreview.definition} wall={electricalPreview.wall} offset={electricalPreview.offset} valid={electricalPreview.valid} scale={scale}/>} 
          {!electricalOnly&&(project.openings??[]).map((opening)=>{const wall=project.walls.find(w=>w.id===opening.wallId);return wall?<Opening2D key={opening.id} opening={opening} wall={wall}/>:null})}
          {(project.electricalPoints??[]).map((point)=>{const wall=project.walls.find(w=>w.id===point.wallId);return wall?<ElectricalPoint2D key={point.id} point={point} wall={wall}/>:null})}
          {!electricalOnly&&[...(project.furniture ?? [])].sort((a, b) => a.zIndex - b.zIndex).map((item) => <Furniture2D key={item.id} item={item} />)}
          {!electricalOnly&&<MeasurementTool items={project.measurements??[]} scale={scale} settings={dimensions} selectedId={selected?.type==='measurement'?selected.id:undefined} onSelect={id=>setSelected({type:'measurement',id})}/>}
          {wallDrawing.start&&wallDrawing.end&&<WallPreview start={wallDrawing.start} end={wallDrawing.end} scale={scale}/>}
          {connectionPoint&&<WallConnectionIndicator point={connectionPoint} scale={scale}/>}
          {draft &&
            (tool === "measure" ? (
              <Line
                points={[
                  draft.start.x * PPM,
                  draft.start.y * PPM,
                  draft.end.x * PPM,
                  draft.end.y * PPM,
                ]}
                stroke={tool==="measure"?dimensions.lineColor:"#f06f33"}
                strokeWidth={tool==="measure"?2/scale:10}
                lineCap="round"
                dash={[8, 5]}
              />
            ) : (
              <Rect
                x={Math.min(draft.start.x, draft.end.x) * PPM}
                y={Math.min(draft.start.y, draft.end.y) * PPM}
                width={Math.abs(draft.end.x - draft.start.x) * PPM}
                height={Math.abs(draft.end.y - draft.start.y) * PPM}
                fill="#f06f3322"
                stroke="#f06f33"
                dash={[8, 5]}
              />
            ))}
        </Layer>
      </Stage>
      <div className="canvas-status">
        <span>X {pointer.x.toFixed(2)} m</span>
        <span>Y {pointer.y.toFixed(2)} m</span>
        <span>{Math.round(scale * 100)}%</span>
      </div>
      {(movementWarning||dropMessage)&&<div className="drop-message">{movementWarning||dropMessage}</div>}
      {draft&&tool==='measure'&&<div className="live-measure">{formatMeasure(measureDistance(draft.start,draft.end),dimensions)}</div>}
      {dimensionEdit&&<DimensionEditor position={dimensionEdit.position} value={dimensionEdit.value} onCancel={()=>setDimensionEdit(null)} onConfirm={(value,fixed)=>{const room=project.rooms.find(r=>r.id===dimensionEdit.roomId);if(room){const horizontal=dimensionEdit.side==='top'||dimensionEdit.side==='bottom';updateRoom(room.id,horizontal?{width:value,...(fixed==='end'?{x:room.x+room.width-value}:{})}:{length:value,...(fixed==='end'?{y:room.y+room.length-value}:{})})}setDimensionEdit(null)}}/>}
      {wallDrawing.active&&wallDrawing.end&&<WallDrawingTool position={screenPointer} length={wallDrawing.length} angle={wallDrawing.angle} onLength={wallDrawing.setLength} onAngle={wallDrawing.setAngle} onConfirm={wallDrawing.confirm} onCancel={wallDrawing.cancel}/>} 
      {wallMetricEdit&&<WallMetricEditor position={wallMetricEdit.position} metric={wallMetricEdit.metric} value={wallMetricEdit.value} onCancel={()=>setWallMetricEdit(null)} onConfirm={value=>{const wall=project.walls.find(item=>item.id===wallMetricEdit.wallId);if(wall){const length=calculateWallLength(wall),angle=calculateWallAngle(wall);setWallMetrics(wall.id,wallMetricEdit.metric==='length'?value:length,wallMetricEdit.metric==='angle'?value:angle,'start',wallSettings.connectedMode)}setWallMetricEdit(null)}}/>}
      {project.walls.length === 0 && project.rooms.length === 0 && !(project.furniture ?? []).length && !draft && !wallDrawing.active && (
        <div className="empty-canvas">
          <div className="empty-icon">⌗</div>
          <b>Comece a desenhar sua planta</b>
          <span>
            Escolha Parede ou Cômodo na barra acima e arraste sobre a grade
          </span>
        </div>
      )}
    </div>
  );
}
