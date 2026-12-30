import { importExchangeService } from './features/import-export/services/ImportExchangeService';
import { shapeArea, shapePerimeter } from "./features/geometry/roomShape";
import { VerticalPanel } from "./features/vertical/VerticalPanel";
import { vertical, type VerticalPlacement } from "./features/vertical/model";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import { paths } from "./app/router/paths";
import { AreaProperties } from "./features/areas/AreaProperties";
import { areaMetrics } from "./features/areas/model";
import { WorkspaceMenu, WorkspaceContextMenu } from "./features/workspace/WorkspaceControls";
import { PROFILES, useWorkspacePreferences } from "./features/workspace/preferences";
import { useDialogFocus } from "./shared/hooks/useDialogFocus";
import { enableUxMetrics, recordUxClick, recordUxTool, startUxFlow, finishUxFlow, abandonUxFlows, downloadUxMetrics, resetUxMetrics } from "./features/workspace/uxMetrics";
import {
  Box,
  Maximize, Moon, Sun, Star, PanelLeft, PanelRight, Terminal, Eye,
  ChevronDown,
  Copy,
  CircuitBoard,
  DoorOpen,
  Download,
  FileText,
  Grid3X3,
  Hand,
  Home,
  Layers3,
  LayoutGrid,
  MousePointer2,
  PaintBucket,
  Palette,
  Plus,
  Redo2,
  Ruler,
  Save,
  Settings2,
  Shapes,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  X,
  Zap,
} from "lucide-react";
import { Editor2D } from "./Editor2D";
import { FurnitureCatalog } from "./features/furniture/FurnitureCatalog";
import { OpeningsCatalog } from "./features/construction/OpeningCatalogView";
import { DimensionSettingsPanel } from "./features/dimensions/DimensionSettings";
import { FURNITURE_CATALOG, getDefinition } from "./features/furniture/catalog";
import { GrassProperties } from "./features/landscaping/components/GrassProperties";
import { isGrassDefinition } from "./features/landscaping/catalog/grassCatalog";
import { WallProperties } from "./features/walls/WallProperties";
import { calculateWallAngle } from "./features/walls/wallGeometry";
import { ElectricalCatalog } from "./features/electrical/components/ElectricalCatalog";
import { MaterialLibrary } from "./features/materials/components/MaterialLibrary";
import { PlannedFurnitureCatalog } from "./features/custom-furniture/components/PlannedFurnitureCatalog";
import { FloorCatalog } from "./features/floors/FloorCatalogView";
import {
  FLOOR_CATALOG,
  getFloorDefinition,
} from "./features/floors/floorCatalog";
import { plannedConfigFromItem } from "./features/custom-furniture/utils/plannedConfig";
import { activeProject, usePlanStore } from "./store";
import { Logo } from "./shared/components/brand/Logo";
import { SaveAsTemplateDialog } from "./features/templates/components/SaveAsTemplateDialog";
import { LayersPanel } from "./features/layers/components/LayersPanel";
import {
  FURNITURE_MATERIALS,
  WALL_FINISHES,
} from "./features/editor3d/materialProfiles";
import "./App.css";
import "./Editor.css";
import "./features/workspace/beginner.css";
import { BeginnerGuide, PaintSwatches } from "./features/workspace/BeginnerGuide";
import "./features/workspace/workspace.css";
import "./features/documentation/documentation.css";
import "./features/furniture/furniture.css";
import "./features/landscaping/landscaping.css";
import "./features/construction/construction.css";
import "./features/dimensions/dimensions.css";
import "./features/walls/walls.css";
import "./features/electrical/electrical.css";
import "./features/materials/materials.css";
import "./features/custom-furniture/custom-furniture.css";
import "./features/floors/floors.css";
import "./features/templates/templates.css";
import "./features/layers/layers.css";

const tools = [
  { id: "select", label: "Selecionar", icon: MousePointer2, key: "V" },
  { id: "area", label: "Área / Terreno", icon: Square, key: "T" },
  { id: "wall", label: "Parede", icon: Ruler, key: "W" },
  { id: "room", label: "Cômodo", icon: Square, key: "R" },
  { id: "measure", label: "Medir", icon: Ruler, key: "M" },
  { id: "offset", label: "Offset", icon: Copy, key: "O" },
  { id: "cad", label: "CAD", icon: Shapes, key: "K" },
  { id: "pan", label: "Mover tela", icon: Hand, key: "H" },
] as const;
const Editor3D = lazy(() =>
  import("./features/furniture/Furniture3D").then((module) => ({
    default: module.Editor3DInteractive,
  })),
);
const PlannedFurnitureConfigurator = lazy(() =>
  import("./features/custom-furniture/components/PlannedFurnitureConfigurator").then(
    (module) => ({ default: module.PlannedFurnitureConfigurator }),
  ),
);
const VerticalPreview = lazy(() => import("./features/vertical/VerticalPreview"));
const DocumentationModal = lazy(() => import("./features/documentation/DocumentationModal"));
const HumanizedExportModal = lazy(
  () =>
    import("./features/humanized-floor-plan/components/HumanizedExportModal"),
);
function Field({
  label,
  value,
  onChange,
  suffix,
  disabled = false,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  suffix?: string;
  disabled?: boolean;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <div>
        <input
          value={value}
          disabled={disabled}
          step=".01"
          type={typeof value === "number" ? "number" : "text"}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix && <em>{suffix}</em>}
      </div>
    </label>
  );
}

type AppRootProps = {
  initialView?: "2d" | "3d";
  onViewChange?: (view: "2d" | "3d") => void;
};

export default function AppRoot({
  initialView = "2d",
  onViewChange,
}: AppRootProps) {
  const navigate=useNavigate();
  const store = usePlanStore(),
    project = usePlanStore(activeProject),
    fileRef = useRef<HTMLInputElement>(null);
  const [prefs, setPrefs] = useWorkspacePreferences();
  const [presentation, setPresentation] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{x:number;y:number}|null>(null);
  const [command,setCommand] = useState("");
  const [commandFeedback,setCommandFeedback] = useState("");
  const commandRef=useRef<HTMLInputElement>(null);
  const shellRef=useRef<HTMLDivElement>(null);
  const [projectsOpen, setProjectsOpen] = useState(false),
    [toast, setToast] = useState("");
  const leftOpen = prefs.leftOpen, rightOpen = prefs.rightOpen;
  const setLeftOpen = useCallback((value: boolean | ((open: boolean) => boolean)) => setPrefs(old => ({...old, leftOpen: typeof value === 'function' ? value(old.leftOpen) : value})), [setPrefs]);
  const setRightOpen = (value: boolean | ((open: boolean) => boolean)) => setPrefs(old => ({...old, rightOpen: typeof value === 'function' ? value(old.rightOpen) : value}));
  const projectDialog = useDialogFocus(projectsOpen, () => setProjectsOpen(false));
  const toastTimer = useRef<number | null>(null);
  const profile = PROFILES.find(item => item.id === prefs.profile) ?? PROFILES[0];
  useEffect(() => { enableUxMetrics(prefs.analytics); }, [prefs.analytics]);
  useEffect(() => {
    const unsubscribe = usePlanStore.subscribe((state, previous) => { if (state.tool !== previous.tool) recordUxTool(state.tool); });
    window.addEventListener('pagehide', abandonUxFlows);
    return () => { unsubscribe(); abandonUxFlows(); window.removeEventListener('pagehide', abandonUxFlows); if (toastTimer.current) clearTimeout(toastTimer.current); };
  }, []);
  const [view, setView] = useState<"2d" | "3d">(initialView),
    [library, setLibrary] = useState<
      | "construction"
      | "furniture"
      | "doors"
      | "windows"
      | "electrical"
      | "lighting"
      | "materials"
      | "scenarios"
      | "planned"
      | "floors"
      | "layers"
    >(profile.library);
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [electricalMode, setElectricalMode] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [humanizedOpen, setHumanizedOpen] = useState(false);
  const [documentationOpen, setDocumentationOpen] = useState(false);
  const [verticalOpen,setVerticalOpen]=useState(false);
  const [wholeBuilding,setWholeBuilding]=useState(false);
  const [showBelow,setShowBelow]=useState(false);
  const [verticalPlacement,setVerticalPlacement]=useState<VerticalPlacement|null>(null);
  const verticalModel=vertical(project);
  const activeLevel=verticalModel.levels.find(l=>l.id===verticalModel.activeId);
  const floorKey=project.id+":"+verticalModel.activeId;
  const humanizedKey=verticalModel.activeId==="ground"?project.id:floorKey;
  useEffect(()=>{setVerticalPlacement(null);setWholeBuilding(false);},[project.id]);
  useEffect(() => {
    if ((view !== "2d" || electricalMode) && (store.tool === "offset" || store.tool === "cad" || store.tool === "room-cut" || store.tool === "area" || store.tool === "area-cut")) {
      store.setTool("select");
    }
  }, [view, electricalMode, store.tool, store.setTool]);
  useEffect(() => {
    const openLibrary = (event: Event) => {
      const detail = (
        event as CustomEvent<"furniture" | "floors" | "materials">
      ).detail;
      if (
        detail === "furniture" ||
        detail === "floors" ||
        detail === "materials"
      ) {
        setLibrary(detail);
        setLeftOpen(true);
      }
    };
    window.addEventListener("arqplan:open-library", openLibrary);
    return () =>
      window.removeEventListener("arqplan:open-library", openLibrary);
  }, [setLeftOpen]);
  const [editingPlannedId, setEditingPlannedId] = useState<string | null>(null);
  const [replacementId, setReplacementId] = useState("");
  const [replacementOwnerId, setReplacementOwnerId] = useState("");
  const [keepReplacementDimensions, setKeepReplacementDimensions] =
    useState(false);
  useEffect(() => {
    document.body.classList.add("editor-active");
    return () => document.body.classList.remove("editor-active");
  }, []);
  const area=store.selected?.type==="area"?project.areas?.find(a=>a.id===store.selected?.id):undefined;
  const room =
    store.selected?.type === "room"
      ? project.rooms.find((r) => r.id === store.selected?.id)
      : undefined;
  const wall =
    store.selected?.type === "wall"
      ? project.walls.find((w) => w.id === store.selected?.id)
      : undefined;
  const wallFaceMaterial =
    wall && store.selectedWallFace
      ? wall.faceMaterials?.[store.selectedWallFace]
      : undefined;
  const furniture =
    store.selected?.type === "furniture"
      ? (project.furniture ?? []).find((f) => f.id === store.selected?.id)
      : undefined;
  const furnitureDefinition = furniture
    ? getDefinition(furniture.definitionId)
    : undefined;
  const editingPlannedFurniture = editingPlannedId
    ? (project.furniture ?? []).find((item) => item.id === editingPlannedId)
    : undefined;
  const opening =
    store.selected?.type === "door" || store.selected?.type === "window"
      ? (project.openings ?? []).find((o) => o.id === store.selected?.id)
      : undefined;
  const electricalPoint =
    store.selected?.type === "electrical"
      ? (project.electricalPoints ?? []).find(
          (point) => point.id === store.selected?.id,
        )
      : undefined;
  const electricalWall = electricalPoint
    ? project.walls.find((item) => item.id === electricalPoint.wallId)
    : undefined;
  const electricalDistance =
    electricalWall && electricalPoint
      ? Math.hypot(
          electricalWall.end.x - electricalWall.start.x,
          electricalWall.end.y - electricalWall.start.y,
        ) * electricalPoint.offset
      : 0;
  const electricalCircuit = electricalPoint?.circuitId
    ? (project.electricalCircuits ?? []).find(
        (circuit) => circuit.id === electricalPoint.circuitId,
      )
    : undefined;
  const wallLength = wall
    ? Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y)
    : 0;
  const wallGrossArea = wall ? wallLength * wall.height : 0;
  const wallNetArea = wall
    ? Math.max(
        0,
        wallGrossArea -
          (project.openings ?? [])
            .filter((o) => o.wallId === wall.id)
            .reduce((sum, o) => sum + o.width * o.height, 0),
      )
    : 0;
  const wallAngle = wall ? calculateWallAngle(wall) : 0;
  const furnitureRoom = furniture
    ? project.rooms.find((r) => r.id === furniture.roomId)
    : undefined;
  const furnitureBounds = furniture
    ? {
        x:
          (Math.abs(Math.cos((furniture.rotation * Math.PI) / 180)) *
            furniture.width) /
            2 +
          (Math.abs(Math.sin((furniture.rotation * Math.PI) / 180)) *
            furniture.depth) /
            2,
        y:
          (Math.abs(Math.sin((furniture.rotation * Math.PI) / 180)) *
            furniture.width) /
            2 +
          (Math.abs(Math.cos((furniture.rotation * Math.PI) / 180)) *
            furniture.depth) /
            2,
      }
    : undefined;
  const totalArea = project.rooms.reduce(
    (sum, r) => sum + shapeArea(r),
    0,
  );
  const notify = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 6000);
  };
  const saveProject = () => {
    try {
      usePlanStore.setState({lastSavedAt: new Date().toISOString()});
      const saved: unknown = JSON.parse(localStorage.getItem('arqplan-projects') ?? 'null');
      const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
      const state = record(saved) && record(saved.state) ? saved.state : null;
      const current = usePlanStore.getState().projects.find(p => p.id === usePlanStore.getState().activeProjectId);
      const stored = Array.isArray(state?.projects) ? state.projects.find((p: unknown) => record(p) && p.id === current?.id) : undefined;
      if (!current || JSON.stringify(stored) !== JSON.stringify(current)) throw new Error('Não foi possível confirmar o salvamento. Exporte um backup JSON.');
      notify('Projeto salvo e conferido neste navegador.');
    } catch { notify('Falha no armazenamento local. Exporte um backup JSON para preservar o projeto.'); }
  };
  useEffect(() => {
    const cancelDrag = (event: KeyboardEvent) => {
      const state = usePlanStore.getState();
      if (event.key === "Escape" && state.interactionSnapshot) {
        event.preventDefault();
        event.stopImmediatePropagation();
        state.cancelInteraction();
      }
    };
    window.addEventListener("keydown", cancelDrag, true);
    return () => window.removeEventListener("keydown", cancelDrag, true);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if(presentation){if(e.key==="Escape"){e.preventDefault();setPresentation(false);}return;}
      if (
        projectsOpen ||
        saveTemplateOpen ||
        humanizedOpen ||
        documentationOpen ||
        verticalOpen ||
        (view === "3d" && wholeBuilding) ||
        editingPlannedFurniture
      )
        return;
      if(verticalPlacement){if(e.key==='Escape'){e.preventDefault();setVerticalPlacement(null);}return;}
      const target = e.target;
      const editing =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          !!target.closest(
            "input, textarea, select, [contenteditable], [role=textbox]",
          ));
      const state = usePlanStore.getState();
      const key = e.key.toLowerCase();
      const command = e.ctrlKey || e.metaKey;

      if (key === "escape" && (state.tool === "offset" || state.tool === "cad" || state.tool === "room-cut" || state.tool === "area" || state.tool === "area-cut")) {
        e.preventDefault();
        state.cancelOffset();
        state.setSelected(null);
        state.setTool("select");
        return;
      }
      if (e.altKey) return;
      if (editing && !(state.tool === "wall" && key === "f8")) return;
      if(!command && key==="f2" && view==="2d" && !electricalMode){e.preventDefault();commandRef.current?.focus();return;}
      if (!command && view === "2d" && (key === "f3" || key === "f8")) {
        e.preventDefault(); if(e.repeat)return;
        if(key === "f3") state.updateWallSettings({osnap:state.wallSettings.osnap===false});
        else state.updateWallSettings({ortho:!state.wallSettings.ortho});
        return;
      }
      if (state.interactionSnapshot) return;

      // A própria lista da toolbar define os atalhos disponíveis.
      if (!command && !e.shiftKey && !e.repeat && view === "2d") {
        const shortcut = tools.find((item) => item.key.toLowerCase() === key);
        if (shortcut) {
          if ((shortcut.id === "offset" || shortcut.id === "cad" || shortcut.id === "area") && electricalMode) return;
          e.preventDefault();
          state.setTool(shortcut.id);
          return;
        }
      }
      if (command) {
        if (key === "z" || key === "y") {
          e.preventDefault();
          if (e.repeat) return;
          if ((state.tool === "offset" || state.tool === "cad" || state.tool === "room-cut" || state.tool === "area" || state.tool === "area-cut")) state.cancelOffset();
          if (key === "y" || e.shiftKey) state.redo();
          else state.undo();
        } else if (key === "s") {
          e.preventDefault();
          if (!e.repeat) saveProject();
        } else if (key === "d") {
          e.preventDefault();
          if (!e.repeat && state.tool !== "offset" && state.tool !== "cad" && state.tool !== "room-cut" && state.tool !== "area" && state.tool !== "area-cut") state.duplicateSelected();
        }
        return;
      }
      if (key === "escape") {
        e.preventDefault();
        state.setSelected(null);
        state.setTool("select");
        return;
      }
      if (key === "delete" || key === "backspace") {
        e.preventDefault();
        if (!e.repeat && state.tool !== "offset" && state.tool !== "cad" && state.tool !== "room-cut" && state.tool !== "area" && state.tool !== "area-cut") state.removeSelected();
        return;
      }
      if (["arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) {
        if ((state.tool === "offset" || state.tool === "cad" || state.tool === "room-cut" || state.tool === "area" || state.tool === "area-cut")) {
          e.preventDefault();
          return;
        }
        if (!state.selected || state.tool !== "select") return;
        e.preventDefault();
        const d = e.shiftKey ? 0.1 : 0.02;
        state.moveSelected(
          key === "arrowleft" ? -d : key === "arrowright" ? d : 0,
          key === "arrowup" ? -d : key === "arrowdown" ? d : 0,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const exportProject = () => {
    startUxFlow('export');
    try {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
        type: "application/json",
      }),
      a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${project.name.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    finishUxFlow('export', 'completed');
    notify("Backup JSON preparado para download.");
    } catch { finishUxFlow('export', 'failed'); notify('Não foi possível preparar o backup JSON. Tente novamente.'); }
  };
  const importProject = async (file?: File) => {
    if (!file) return;
    startUxFlow('import');
    try {
      const { project: imported } = await importExchangeService.importProject(file);
      store.importProject(imported);
      const id=usePlanStore.getState().activeProjectId;
      if(id&&onViewChange)navigate(paths.editor(id,view),{replace:true});
      finishUxFlow('import', 'completed');
      notify("Projeto importado com sucesso");
    } catch (error) {
      finishUxFlow('import', 'failed');
      notify(error instanceof Error ? error.message : "Arquivo de projeto inválido");
    } finally { if (fileRef.current) fileRef.current.value = ''; }
  };
  const beginner = prefs.profile === "beginner";
  const openSimpleLibrary = (target: typeof library) => { if(store.interactionSnapshot)return; setVerticalPlacement(null); store.setTool("select"); setLibrary(target); setLeftOpen(true); };
  const canCad = view === "2d" && !presentation && !electricalMode && !store.interactionSnapshot && !verticalPlacement;
  const chooseTool = (id: typeof tools[number]["id"]) => {
    if (store.interactionSnapshot || ((id === "cad" || id === "offset" || id === "area") && !canCad)) return;
    setVerticalPlacement(null); store.setTool(id);
  };
  const openVertical = () => {if(store.interactionSnapshot)return;setVerticalPlacement(null);store.setTool("select");setVerticalOpen(true);};
  const openDocumentation = () => {if(store.interactionSnapshot)return;setVerticalPlacement(null);store.setTool("select");setDocumentationOpen(true);};
  const toggleElectrical = () => {if(store.interactionSnapshot)return;if(!electricalMode && ["offset","cad","area","area-cut","room-cut"].includes(store.tool))store.setTool("select");setVerticalPlacement(null);setElectricalMode(v=>!v);};
  const executeCommand = (raw:string) => {
    const cmd=raw.trim().toUpperCase(); if(!cmd)return;
    if(!canCad){setCommandFeedback("Comandos CAD disponíveis no editor 2D, sem operação em andamento.");return;}
    const activeOptions=["QUICK","STANDARD","FENCE","CROSSING","EDGE","THROUGH","DISTANCE","MULTIPLE","ERASE","LAYER","UNDO","EXIT"];
    if((store.tool==="cad"||store.tool==="offset")&&(activeOptions.includes(cmd)||(store.tool==="offset"&&Number.isFinite(Number(cmd.replace(",",".")))&&Number(cmd.replace(",","."))>0))){
      window.dispatchEvent(new CustomEvent("arqplan:cad-command",{detail:cmd}));setCommandFeedback(cmd);setCommand("");return;
    }
    const shortcut=tools.find(t=>t.key===cmd || t.id.toUpperCase()===cmd);
    if(shortcut){chooseTool(shortcut.id);setCommandFeedback(shortcut.label);}
    else if(cmd==="GRID"||cmd==="SNAP"){store.setSnap(!store.snap);setCommandFeedback("Ajuste à grade alternado");}
    else if(cmd==="OSNAP"||cmd==="ORTHO"){store.updateWallSettings(cmd==="OSNAP"?{osnap:store.wallSettings.osnap===false}:{ortho:!store.wallSettings.ortho});setCommandFeedback(cmd+" alternado");}
    else if(["TR","TRIM","EX","EXTEND","J","JOIN","BR","BREAK","MI","MIRROR","AR","ARRAY","RECT","POLAR","CHA","CHAMFER","F","FILLET","COPY","PASTE"].includes(cmd)){
      window.dispatchEvent(new CustomEvent("arqplan:cad-command",{detail:cmd}));setCommandFeedback(cmd+" — acompanhe o painel CAD");
    }else setCommandFeedback("Comando não reconhecido: "+cmd);
    setCommand("");
  };
  const toggleFullscreen=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(shellRef.current?.requestFullscreen)await shellRef.current.requestFullscreen();else notify("Tela cheia indisponível neste navegador");}catch{notify("Não foi possível alterar a tela cheia");}};
  useEffect(()=>{const sync=()=>setFullscreen(document.fullscreenElement===shellRef.current);document.addEventListener("fullscreenchange",sync);return()=>document.removeEventListener("fullscreenchange",sync);},[]);
  useEffect(()=>{if(!contextMenu)return;const close=()=>setContextMenu(null);const key=(e:KeyboardEvent)=>{if(e.key==="Escape")close();};window.addEventListener("pointerdown",close);window.addEventListener("keydown",key);window.addEventListener("resize",close);return()=>{window.removeEventListener("pointerdown",close);window.removeEventListener("keydown",key);window.removeEventListener("resize",close);};},[contextMenu]);
  const resizePanel=(side:"left"|"right",e:ReactKeyboardEvent<HTMLDivElement>|ReactPointerEvent<HTMLDivElement>)=>{
    const min=side==="left"?200:240,max=side==="left"?420:480;
    const update=(value:number)=>setPrefs(old=>({...old,[side]:Math.max(min,Math.min(max,value))}));
    if("key" in e){if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();e.stopPropagation();update(prefs[side]+(e.key==="ArrowRight"?1:-1)*(side==="left"?10:-10));return;}
    e.preventDefault();const start=e.clientX,initial=prefs[side],el=e.currentTarget;el.setPointerCapture(e.pointerId);
    const move=(ev:PointerEvent)=>update(initial+(ev.clientX-start)*(side==="left"?1:-1));
    const end=()=>{el.removeEventListener("pointermove",move);el.removeEventListener("lostpointercapture",end);};el.addEventListener("pointermove",move);el.addEventListener("lostpointercapture",end);
  };
  const installOpening = (id: string) => notify(store.addOpening(id).message);
  const installElectrical = (id: string) =>
    notify(store.addElectricalPoint(id).message);

  return (
    <div ref={shellRef} onClickCapture={recordUxClick} className={`app-shell workspace-pro ${beginner?"workspace-beginner":""} ${prefs.dark?"workspace-dark":""} ${presentation?"workspace-presentation":""}`} style={{"--left-width":`${prefs.left}px`,"--right-width":`${prefs.right}px`} as CSSProperties}>
      <a className="ux-skip" href="#editor-work-area">Ir para a área de edição</a>
      <header className="topbar" aria-label="Gerenciamento do projeto">
        <button className="brand" aria-label="Abrir projetos recentes" onClick={() => setProjectsOpen(true)}>
          <Logo tone={prefs.dark ? "dark" : "light"} />
        </button>
        <div className="project-title">
          <input
            aria-label="Nome do projeto"
            value={project.name}
            onChange={(e) => store.renameProject(e.target.value)}
          />
          <button aria-label="Lista de projetos" onClick={() => setProjectsOpen(true)}>
            <ChevronDown size={15} />
          </button>
          <span className="save-state">
            <i /> Neste navegador
          </span>
        </div>
        <label className="ux-profile">Perfil de trabalho<select value={prefs.profile} onChange={e => {
          const next = PROFILES.find(item => item.id === e.target.value);
          if (!next) return;
          setPrefs(old => ({...old, profile: next.id, profileFavorites: {...old.profileFavorites, [old.profile]: [...old.favorites]}, favorites: old.profileFavorites[next.id] ?? [...next.favorites], leftOpen: true}));
          setLibrary(next.library);
          notify(next.hint);
        }}>{PROFILES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <div className="header-actions">
          <button
            title="Desfazer"
            disabled={!store.history.length}
            onClick={store.undo}
          >
            <Undo2 size={17} />
          </button>
          <button
            title="Refazer"
            disabled={!store.future.length}
            onClick={store.redo}
          >
            <Redo2 size={17} />
          </button>
          <span className="separator" />
          <div className="view-switch">
            <button
              className={view === "2d" ? "active" : ""}
              onClick={() => {
                setView("2d");
                onViewChange?.("2d");
              }}
            >
              2D
            </button>
            <button
              className={view === "3d" ? "active" : ""}
              onClick={() => {
                if (["offset", "cad"].includes(usePlanStore.getState().tool))
                  store.setTool("select");
                setVerticalPlacement(null);
                setView("3d");
                onViewChange?.("3d");
              }}
            >
              <Box size={14} />
              3D
            </button>
          </div>
          <WorkspaceMenu label="Projeto" icon={Home} items={[
            {label:"Projetos recentes",action:()=>setProjectsOpen(true)},
            {label:"Importar backup JSON",action:()=>fileRef.current?.click()},
            {label:"Salvar como template",action:()=>{if(project.vertical&&(verticalModel.levels.length>1||verticalModel.slabs.length||verticalModel.stairs.length)&&!window.confirm("O template inclui somente o pavimento ativo. Para o edifício inteiro use Backup JSON. Continuar?"))return;setSaveTemplateOpen(true);}},
            {label:"Painel de projetos",action:()=>navigate(paths.projects)},
          ]}/>
          <WorkspaceMenu label="Exportar" icon={Download} items={[
            {label:"Backup JSON",action:exportProject},
            {label:"Planta humanizada",action:()=>setHumanizedOpen(true)},
            {label:"Pranchas e relatórios",action:openDocumentation,disabled:!!store.interactionSnapshot},
          ]}/>
          <button
            className="primary"
            onClick={saveProject}
          >
            <Save size={16} />
            Salvar
          </button>
        </div>
      </header>
      <input
        ref={fileRef}
        hidden
        type="file"
        accept="application/json"
        onChange={(e) => importProject(e.target.files?.[0])}
      />
      <div className="toolstrip pro-toolbar" role="toolbar" aria-label="Ferramentas de edição">
        <button type="button" className="collapse" aria-label="Alternar biblioteca" aria-pressed={leftOpen} onClick={()=>setLeftOpen(v=>!v)}><PanelLeft size={17}/></button>
        <button type="button" className={store.tool==="select"?"active":""} aria-pressed={store.tool==="select"} onClick={()=>chooseTool("select")} title="Selecionar (V)"><MousePointer2 size={17}/> Selecionar <kbd>V</kbd></button>
        <WorkspaceMenu label="Desenhar" icon={Ruler} active={["area","wall","room","measure"].includes(store.tool)} items={tools.filter(t=>["area","wall","room","measure"].includes(t.id)).map(t=>({label:t.label,shortcut:t.key,action:()=>chooseTool(t.id),disabled:!!store.interactionSnapshot||(t.id==="area"&&!canCad),active:store.tool===t.id}))}/>
        <WorkspaceMenu label="Modificar" icon={Shapes} active={["offset","cad","room-cut","area-cut"].includes(store.tool)} items={[{label:"Recortar terreno",action:()=>store.setTool("area-cut"),disabled:!canCad||!area||area.locked,active:store.tool==="area-cut"},{label:"Recortar cômodo",action:()=>store.setTool("room-cut"),disabled:!canCad||!room||!!room.locked,active:store.tool==="room-cut"},{label:"Offset — Paralela",shortcut:"O",action:()=>chooseTool("offset"),disabled:!canCad,active:store.tool==="offset"},...[["Trim — Aparar","TR"],["Extend — Estender","EX"],["Join — Unir","J"],["Break — Dividir","BR"],["Chamfer — Chanfro","CHA"],["Fillet — Curva segmentada","F"]].map(([label,shortcut])=>({label,shortcut,action:()=>executeCommand(shortcut),disabled:!canCad})),{label:"Painel CAD",shortcut:"K",action:()=>chooseTool("cad"),disabled:!canCad}]}/>
        <WorkspaceMenu label="Transformar" icon={Copy} items={[["Mirror — Espelhar","MI"],["Matriz linear","AR"],["Matriz retangular","RECT"],["Matriz polar","POLAR"]].map(([label,shortcut])=>({label,shortcut,action:()=>executeCommand(shortcut),disabled:!canCad}))}/>
        <WorkspaceMenu label="Construção" icon={Layers3} items={[{label:"Pavimentos, escadas e lajes",action:openVertical,disabled:!!store.interactionSnapshot},{label:"Biblioteca de construção",action:()=>{setLibrary("construction");setLeftOpen(true);}}]}/>
        <WorkspaceMenu label="Instalações" icon={CircuitBoard} active={electricalMode} items={[{label:"Planta elétrica",action:toggleElectrical,active:electricalMode,disabled:!!store.interactionSnapshot},{label:"Biblioteca elétrica",action:()=>{setLibrary("electrical");setLeftOpen(true);}},{label:"Documentação de instalações",action:openDocumentation,disabled:!!store.interactionSnapshot}]}/>
        <button type="button" className="documentation-trigger" disabled={!!store.interactionSnapshot} onClick={openDocumentation} title="Pranchas, cortes e relatórios"><FileText size={17}/> Documentação</button>
        <WorkspaceMenu label="Vista" icon={Eye} items={[{label:"Mover tela",shortcut:"H",action:()=>chooseTool("pan"),active:store.tool==="pan"},{label:"Configurar medidas",action:()=>setDimensionsOpen(v=>!v),active:dimensionsOpen},{label:"Referência inferior",action:()=>setShowBelow(v=>!v),disabled:view!=="2d"||verticalModel.levels.length<2,active:showBelow},{label:"Edifício 3D",action:()=>{store.setSelected(null);setWholeBuilding(v=>!v);},disabled:view!=="3d",active:wholeBuilding}]}/>
        <WorkspaceMenu label="Favoritos" icon={Star} items={[...tools.filter(t=>prefs.favorites.includes(t.id)).map(t=>({label:t.label,shortcut:t.key,action:()=>chooseTool(t.id),disabled:!!store.interactionSnapshot||(["offset","cad","area"].includes(t.id)&&!canCad)})),...tools.map(t=>({label:(prefs.favorites.includes(t.id)?"Remover: ":"Fixar: ")+t.label,action:()=>setPrefs(old=>({...old,favorites:old.favorites.includes(t.id)?old.favorites.filter(id=>id!==t.id):[...old.favorites,t.id]}))}))]}/>
        <span className="tool-spacer"/>
        <WorkspaceMenu label="Interface" icon={Settings2} items={[{label:prefs.dark?"Tema claro":"Tema escuro",action:()=>setPrefs(old=>({...old,dark:!old.dark}))},{label:fullscreen?"Sair da tela cheia":"Tela cheia",action:()=>{void toggleFullscreen();}},{label:"Modo apresentação",action:()=>{if(store.interactionSnapshot)return;setVerticalPlacement(null);setDimensionsOpen(false);setContextMenu(null);store.setTool("select");store.setSelected(null);setPresentation(true);},disabled:!!store.interactionSnapshot},{label:"Restaurar painéis",action:()=>setPrefs(old=>({...old,left:248,right:294,leftOpen:true,rightOpen:true}))},
          {label:prefs.analytics?"Desativar métricas locais":"Ativar métricas locais (sem envio)",action:()=>setPrefs(old=>({...old,analytics:!old.analytics})),active:prefs.analytics},
          {label:"Exportar métricas desta sessão",action:downloadUxMetrics,disabled:!prefs.analytics},
          {label:"Apagar métricas desta sessão",action:()=>{resetUxMetrics();notify("Métricas locais apagadas.");},disabled:!prefs.analytics}]}/>
        <button type="button" className="collapse" aria-label="Alternar propriedades" aria-pressed={rightOpen} onClick={()=>setRightOpen(v=>!v)}><PanelRight size={17}/></button>
      </div>
      {beginner && !presentation && <BeginnerGuide library={library} tool={store.tool} selected={store.selected?.type} view={view} disabled={!!store.interactionSnapshot} onLibrary={target=>{openSimpleLibrary(target);if(target==="materials")setRightOpen(true);}} onDraw={()=>{setView("2d");onViewChange?.("2d");openSimpleLibrary("construction");chooseTool("wall");}} onSelect={()=>{chooseTool("select");setRightOpen(true);}} onPreview={()=>{if(store.interactionSnapshot)return;chooseTool("select");setView("3d");onViewChange?.("3d");}} />}
      {dimensionsOpen && (
        <DimensionSettingsPanel onClose={() => setDimensionsOpen(false)} />
      )}
      <main
        className={`workspace ${!leftOpen ? "left-closed" : ""} ${!rightOpen ? "right-closed" : ""}`}
      >
        <aside
          className={`leftbar ${library !== "construction" ? "catalog-mode" : ""}`}
        >
          <div className="aside-heading">
            <span>Navegador do projeto</span>
            <span title={profile.hint} className="ux-profile-badge">{profile.label}</span>
          </div>
          <section className="pro-floor-browser" aria-label="Pavimentos">
            <header><b><Layers3 size={15}/> Pavimentos</b><button type="button" onClick={openVertical} disabled={!!store.interactionSnapshot} title="Gerenciar ou adicionar pavimento" aria-label="Gerenciar pavimentos"><Plus size={16}/></button></header>
            {[...verticalModel.levels].sort((a,b)=>b.elevation-a.elevation).map(level=><button type="button" key={level.id} className={verticalModel.activeId===level.id?"active":""} aria-current={verticalModel.activeId===level.id?"true":undefined} disabled={!!store.interactionSnapshot} onClick={()=>{setVerticalPlacement(null);store.changeFloor(level.id);}}><Layers3 size={14}/><span>{level.name}<small>{level.elevation.toFixed(2)} m · altura {level.height.toFixed(2)} m</small></span>{verticalModel.activeId===level.id&&<i/>}</button>)}
            {view==="2d"&&verticalModel.levels.length>1&&<label><input type="checkbox" checked={showBelow} onChange={e=>setShowBelow(e.target.checked)}/> Mostrar inferior</label>}
            {view==="3d"&&<label><input type="checkbox" checked={wholeBuilding} onChange={e=>{store.setSelected(null);setWholeBuilding(e.target.checked);}}/> Edifício completo</label>}
          </section>
          <section className="ux-priority" aria-label="Ferramentas prioritárias"><b>Acesso rápido</b><div>{tools.filter(t=>prefs.favorites.includes(t.id)).map(t=><button type="button" key={t.id} title={`${t.label} (${t.key})`} aria-pressed={store.tool===t.id} disabled={!!store.interactionSnapshot||view!=="2d"||(["offset","cad","area"].includes(t.id)&&!canCad)} onClick={()=>chooseTool(t.id)}><t.icon size={15}/>{t.label}</button>)}</div>{prefs.profile==='beginner'&&<p>{profile.hint} Todas as ferramentas continuam disponíveis nos menus.</p>}</section>
          <div className="pro-library-title">BIBLIOTECA</div>
          <nav className="library-nav">
            <button
              className={library === "layers" ? "active" : ""}
              onClick={() => setLibrary("layers")}
            >
              <Layers3 />
              Camadas<span>{project.layers?.length ?? 18}</span>
            </button>
            <button
              className={library === "construction" ? "active" : ""}
              onClick={() => setLibrary("construction")}
            >
              <Ruler />
              Construção<span>5</span>
            </button>
            <button
              className={library === "doors" ? "active" : ""}
              onClick={() => setLibrary("doors")}
            >
              <DoorOpen />
              Portas
              <span>
                {project.openings?.filter((o) => o.kind === "door").length ?? 0}
              </span>
            </button>
            <button
              className={library === "windows" ? "active" : ""}
              onClick={() => setLibrary("windows")}
            >
              <LayoutGrid />
              Janelas
              <span>
                {project.openings?.filter((o) => o.kind === "window").length ??
                  0}
              </span>
            </button>
            <button
              className={library === "furniture" ? "active" : ""}
              onClick={() => setLibrary("furniture")}
            >
              <Shapes />
              Móveis<span>{project.furniture?.length ?? 0}</span>
            </button>
            <button
              className={library === "planned" ? "active" : ""}
              onClick={() => setLibrary("planned")}
            >
              <LayoutGrid />
              Planejados
              <span>
                {project.furniture?.filter(
                  (item) => item.customProperties?.planned === true,
                ).length ?? 0}
              </span>
            </button>
            <button className={library === "scenarios" ? "active" : ""} onClick={() => setLibrary("scenarios")}><Shapes/>Cenários<span>{FURNITURE_CATALOG.filter(item=>item.category==="Cenários").length}</span></button>
            <button onClick={() => setLibrary("furniture")}>
              <Sparkles />
              Decoração
            </button>
            <button
              className={library === "floors" ? "active" : ""}
              onClick={() => setLibrary("floors")}
            >
              <PaintBucket />
              Pisos e pintura
            </button>
            <button
              className={library === "electrical" ? "active" : ""}
              onClick={() => setLibrary("electrical")}
            >
              <CircuitBoard />
              Elétrica<span>{project.electricalPoints?.length ?? 0}</span>
            </button>
            <button
              className={library === "materials" ? "active" : ""}
              onClick={() => setLibrary("materials")}
            >
              <Palette />
              Materiais<span>{store.customMaterials.length}</span>
            </button>
            <button className={library === "lighting" ? "active" : ""} onClick={() => setLibrary("lighting")}>
              <Zap />
              Iluminação
            </button>
          </nav>
          {!!project.areas?.length&&<div className="area-navigator"><small>ÁREAS DO PROJETO</small>{project.areas.map(a=><button type="button" key={a.id} className={area?.id===a.id?"active":""} onClick={()=>{if(store.interactionSnapshot)return;store.setTool("select");store.setSelected({type:"area",id:a.id});}}>{a.name}{a.locked?" · Bloqueado":""}</button>)}</div>}
          {library === "layers" ? (
            <LayersPanel />
          ) : library === "furniture" || library === "scenarios" ? (
            <FurnitureCatalog key={library} scenariosOnly={library === "scenarios"}
              onAdd={(id) =>
                view === "3d"
                  ? window.dispatchEvent(
                      new CustomEvent("arqplan:place-furniture-3d", {
                        detail: id,
                      }),
                    )
                  : store.addFurniture(id)
              }
            />
          ) : library === "planned" ? (
            <PlannedFurnitureCatalog />
          ) : library === "floors" ? (
            <FloorCatalog />
          ) : library === "materials" ? (
            <MaterialLibrary />
          ) : library === "electrical" || library === "lighting" ? (
            <ElectricalCatalog key={library} initialCategory={library === "lighting" ? "Iluminação" : "Todos"} onAdd={installElectrical} />
          ) : library === "doors" ? (
            <OpeningsCatalog kind="door" onAdd={installOpening} />
          ) : library === "windows" ? (
            <OpeningsCatalog kind="window" onAdd={installOpening} />
          ) : (
            <>
              <div className="library-content">
                <small>CONSTRUÇÃO</small>
                <div className="asset-grid">
                  <button disabled={!canCad} onClick={()=>chooseTool("area")}><span className="asset area-asset"/><b>Área / Terreno</b><em>Limite do projeto</em></button>
                  <button onClick={() => store.setTool("wall")}>
                    <span className="asset wall-asset" />
                    <b>Parede</b>
                    <em>Livre</em>
                  </button>
                  <button onClick={() => store.setTool("room")}>
                    <span className="asset room-asset" />
                    <b>Cômodo</b>
                    <em>Retangular</em>
                  </button>
                  <button onClick={() => store.setTool("wall")}>
                    <span className="asset divider-asset" />
                    <b>Divisória</b>
                    <em>10 cm</em>
                  </button>
                  <button
                    onClick={() => notify("As cotas aparecem ao selecionar")}
                  >
                    <span className="asset measure-asset">↔</span>
                    <b>Cotas</b>
                    <em>Automáticas</em>
                  </button>
                </div>
              </div>
              <div className="project-summary">
                <small>{project.vertical?"RESUMO DO PAVIMENTO":"RESUMO DO PROJETO"}</small>
                <div>
                  <span>Soma dos cômodos</span>
                  <b>{totalArea.toFixed(1)} m²</b>
                </div>
                {(project.areas??[]).filter(a=>a.kind==="terrain").map(a=>{const m=areaMetrics(project,a);return <div key={a.id} style={{display:"block"}}><button type="button" className="area-list-button" onClick={()=>{store.setTool("select");store.setSelected({type:"area",id:a.id});}}>{a.name} · {m.total.toFixed(2)} m²</button><div><span>Livre no térreo</span><b>{m.free.toFixed(2)} m²</b></div></div>;})}
                <div>
                  <span>Aberturas</span>
                  <b>{project.openings?.length ?? 0}</b>
                </div>
                <div>
                  <span>Móveis</span>
                  <b>{project.furniture?.length ?? 0}</b>
                </div>
              </div>
            </>
          )}
        </aside>
        <section id="editor-work-area" tabIndex={-1} aria-label="Área de edição" className="editor" inert={presentation} onKeyDown={e=>{if((e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))&&view==='2d'&&!presentation&&!verticalPlacement&&!store.interactionSnapshot){e.preventDefault();const rect=e.currentTarget.getBoundingClientRect();setContextMenu({x:Math.min(rect.x+30,window.innerWidth-218),y:Math.min(rect.y+30,window.innerHeight-250)});}}} onContextMenu={e=>{if(view!=="2d"||presentation||verticalPlacement||store.interactionSnapshot||!["select","pan","offset","cad"].includes(store.tool)||!(e.target instanceof HTMLCanvasElement))return;e.preventDefault();setContextMenu({x:Math.max(8,Math.min(e.clientX,window.innerWidth-218)),y:Math.max(8,Math.min(e.clientY,window.innerHeight-250))});}}>
          {leftOpen&&!presentation&&<div className="pro-resize pro-resize-left" role="separator" tabIndex={0} aria-label="Largura da biblioteca" aria-orientation="vertical" aria-valuemin={200} aria-valuemax={420} aria-valuenow={prefs.left} onPointerDown={e=>resizePanel("left",e)} onKeyDown={e=>resizePanel("left",e)}/>}
          {rightOpen&&!presentation&&<div className="pro-resize pro-resize-right" role="separator" tabIndex={0} aria-label="Largura das propriedades" aria-orientation="vertical" aria-valuemin={240} aria-valuemax={480} aria-valuenow={prefs.right} onPointerDown={e=>resizePanel("right",e)} onKeyDown={e=>resizePanel("right",e)}/>}
          <div className="pro-view-label">{activeLevel?.name??"Térreo"} · {view.toUpperCase()} {wholeBuilding&&view==="3d"?"· Edifício":""}</div>
          {view === "2d" ? (
            <Editor2D onQuickStart={action=>{if(action==="area")chooseTool("area");else if(action==="wall")chooseTool("wall");else if(action==="room")chooseTool("room");else if(action==="floors")openVertical();else if(action==="import")fileRef.current?.click();else if(action==="templates")navigate(paths.templates);}} key={floorKey} electricalOnly={electricalMode} showBelow={showBelow} verticalPlacement={verticalPlacement} onVerticalPlace={point=>{if(!verticalPlacement)return;try{if(verticalPlacement.kind==='stair')store.saveStair({...verticalPlacement.value,...point});else store.saveSlab({...verticalPlacement.value,...point});setVerticalPlacement(null);}catch(e){notify(e instanceof Error?e.message:'Posição inválida');}}} onVerticalCancel={()=>setVerticalPlacement(null)} />
          ) : (
            <Suspense
              fallback={
                <div className="loading-3d">Preparando ambiente 3D…</div>
              }
            >
              {wholeBuilding ? <VerticalPreview key={floorKey} project={project}/> : <Editor3D key={floorKey} onReturn2D={() => setView("2d")} />}
            </Suspense>
          )}
        </section>
        <aside className="rightbar">
          <div className="properties-title">
            <div>
              <small>PROPRIEDADES</small>
              <b>
                {area ? "Área selecionada" : electricalPoint
                  ? "Componente elétrico"
                  : opening
                    ? opening.kind === "door"
                      ? "Porta selecionada"
                      : "Janela selecionada"
                    : furniture
                      ? "Móvel selecionado"
                      : room
                        ? room.source === "walls" ? "Cômodo automático" : room.locked ? "Cômodo bloqueado" : "Cômodo selecionado"
                        : wall
                          ? "Parede selecionada"
                          : "Nenhuma seleção"}
              </b>
            </div>
            {store.selected && (
              <button onClick={() => store.setSelected(null)}>
                <X size={16} />
              </button>
            )}
          </div>
          {area&&<AreaProperties key={area.id} project={project} area={area} canEdit={canCad}/> }
          {!area && !room && !wall && !furniture && !opening && !electricalPoint && (
            <div className="no-selection">
              <MousePointer2 />
              <b>Selecione um elemento</b>
              <p>
                Clique em uma parede, abertura, cômodo ou móvel para editar suas
                propriedades.
              </p>
            </div>
          )}
          {room && (
            <div className="property-form">
              {beginner && <div className="simple-actions"><button onClick={()=>openSimpleLibrary("floors")}><PaintBucket size={16}/> Escolher piso</button><button onClick={()=>openSimpleLibrary("furniture")}><Box size={16}/> Adicionar móveis</button><button onClick={()=>openSimpleLibrary("scenarios")}><Sparkles size={16}/> Ambientes prontos</button></div>}
              <h3 className="pro-property-heading">Identificação e dimensões</h3>
              <Field
                label="Nome"
                value={room.name}
                onChange={(name) => store.updateRoom(room.id, { name })}
              />
              <div className="field-row">
                <Field
                  label="Largura"
                  disabled={!!room.locked}
                  value={+room.width.toFixed(3)}
                  suffix="m"
                  onChange={(v) =>
                    store.updateRoom(room.id, { width: Math.max(0.1, +v) })
                  }
                />
                <Field
                  label="Comprimento"
                  disabled={!!room.locked}
                  value={+room.length.toFixed(3)}
                  suffix="m"
                  onChange={(v) =>
                    store.updateRoom(room.id, { length: Math.max(0.1, +v) })
                  }
                />
              </div>
              <div className="field-row">
                <Field
                  label="Posição X"
                  disabled={!!room.locked}
                  value={+room.x.toFixed(2)}
                  suffix="m"
                  onChange={(v) => store.updateRoom(room.id, { x: +v })}
                />
                <Field
                  label="Posição Y"
                  disabled={!!room.locked}
                  value={+room.y.toFixed(2)}
                  suffix="m"
                  onChange={(v) => store.updateRoom(room.id, { y: +v })}
                />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, fontSize: 12, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={room.showDimensions !== false}
                  onChange={(event) =>
                    store.updateRoom(room.id, {
                      showDimensions: event.target.checked,
                    })
                  }
                  style={{ accentColor: "#168969" }}
                />
                <span>Exibir medidas do cômodo</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, fontSize: 12, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={!!room.locked}
                  disabled={!!store.interactionSnapshot || room.source === "walls"}
                  onChange={(event) => {
                    const locked = event.target.checked;
                    store.updateRoom(room.id, { locked });
                    if (locked && store.tool === "room-cut") store.setTool("select");
                  }}
                  style={{ accentColor: "#168969" }}
                />
                <span>{room.source === "walls" ? "Geometria vinculada às paredes" : "Bloquear cômodo"}</span>
              </label>
              {room.locked && (
                <div className="property-badge">Geometria bloqueada · pisos e móveis continuam editáveis</div>
              )}
              <div className="area-card">
                <span>Área calculada</span>
                <b>{shapeArea(room).toFixed(2)} m²</b>
              </div>
              <div className="room-cut-actions"><h4>Contorno do cômodo</h4><small>Perímetro: {shapePerimeter(room).toFixed(2)} m</small><button type="button" disabled={!canCad||!!room.locked} onClick={()=>store.setTool("room-cut")}>Recortar área</button>{!!room.cutouts?.length&&<><button type="button" disabled={!!room.locked} onClick={()=>store.updateRoom(room.id,{cutouts:room.cutouts?.slice(0,-1)})}>Remover último recorte</button><button type="button" disabled={!!room.locked} onClick={()=>store.updateRoom(room.id,{cutouts:[]})}>Restaurar retângulo</button></>}</div>
              <label className="color-field">
                <span>Cor do piso</span>
                <input
                  type="color"
                  value={room.color}
                  onChange={(e) =>
                    store.updateRoom(room.id, { color: e.target.value })
                  }
                />
                <code>{room.color.toUpperCase()}</code>
              </label>
              <details className="floor-property-section pro-property-details" open>
                <summary>Piso e acabamento</summary>
                <label className="select-field">
                  <span>Material</span>
                  <select
                    value={room.floorFinish?.materialId ?? ""}
                    onChange={(event) => {
                      const floor = getFloorDefinition(event.target.value);
                      if (floor) store.applyFloorToRoom(room.id, floor);
                    }}
                  >
                    <option value="">Piso padrão</option>
                    {FLOOR_CATALOG.map((item) => (
                      <option key={item.materialId} value={item.materialId}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                {room.floorFinish && (
                  <>
                    <div className="field-row">
                      <Field
                        label="Largura da peça"
                        value={room.floorFinish.tileWidth}
                        suffix="m"
                        onChange={(value) =>
                          store.updateRoomFloor(room.id, {
                            tileWidth: Math.max(0.05, +value),
                          })
                        }
                      />
                      <Field
                        label="Comprimento da peça"
                        value={room.floorFinish.tileLength}
                        suffix="m"
                        onChange={(value) =>
                          store.updateRoomFloor(room.id, {
                            tileLength: Math.max(0.05, +value),
                          })
                        }
                      />
                    </div>
                    <label className="select-field">
                      <span>Tamanho rápido</span>
                      <select
                        value={`${room.floorFinish.tileWidth}x${room.floorFinish.tileLength}`}
                        onChange={(event) => {
                          const [width, length] = event.target.value
                            .split("x")
                            .map(Number);
                          if (width && length)
                            store.updateRoomFloor(room.id, {
                              tileWidth: width,
                              tileLength: length,
                            });
                        }}
                      >
                        <option value=".3x.3">30 × 30 cm</option>
                        <option value=".45x.45">45 × 45 cm</option>
                        <option value=".6x.6">60 × 60 cm</option>
                        <option value=".7x.7">70 × 70 cm</option>
                        <option value=".8x.8">80 × 80 cm</option>
                        <option value=".9x.9">90 × 90 cm</option>
                        <option value="1x1">100 × 100 cm</option>
                        <option value="1.2x1.2">120 × 120 cm</option>
                        <option value=".6x1.2">60 × 120 cm</option>
                        <option value=".2x1.2">20 × 120 cm</option>
                        <option
                          value={`${room.floorFinish.tileWidth}x${room.floorFinish.tileLength}`}
                        >
                          Personalizado
                        </option>
                      </select>
                    </label>
                    <div className="field-row">
                      <Field
                        label="Espessura"
                        value={room.floorFinish.thickness}
                        suffix="m"
                        onChange={(value) =>
                          store.updateRoomFloor(room.id, {
                            thickness: Math.max(0.001, +value),
                          })
                        }
                      />
                      <Field
                        label="Rotação"
                        value={room.floorFinish.rotation}
                        suffix="°"
                        onChange={(value) =>
                          store.updateRoomFloor(room.id, { rotation: +value })
                        }
                      />
                    </div>
                    <label className="select-field">
                      <span>Paginação</span>
                      <select
                        value={room.floorFinish.pattern}
                        onChange={(event) =>
                          store.updateRoomFloor(room.id, {
                            pattern: event.target
                              .value as import("./types").FloorPattern,
                          })
                        }
                      >
                        <option value="grid">Alinhada</option>
                        <option value="diagonal">Diagonal</option>
                        <option value="alternating">Alternada</option>
                        <option value="brick">Amarração</option>
                        <option value="herringbone">Espinha de peixe</option>
                        <option value="chevron">Chevron</option>
                      </select>
                    </label>
                    <div className="field-row">
                      <Field
                        label="Cor do rejunte"
                        value={room.floorFinish.groutColor}
                        onChange={(groutColor) =>
                          store.updateRoomFloor(room.id, { groutColor })
                        }
                      />
                      <input
                        className="planned-color"
                        type="color"
                        value={room.floorFinish.groutColor}
                        onChange={(event) =>
                          store.updateRoomFloor(room.id, {
                            groutColor: event.target.value,
                          })
                        }
                      />
                      <Field
                        label="Espessura do rejunte"
                        value={room.floorFinish.groutWidth}
                        suffix="m"
                        onChange={(value) =>
                          store.updateRoomFloor(room.id, {
                            groutWidth: Math.max(0, +value),
                          })
                        }
                      />
                    </div>
                    <div className="field-row">
                      <Field
                        label="Brilho"
                        value={room.floorFinish.brightness}
                        onChange={(value) =>
                          store.updateRoomFloor(room.id, {
                            brightness: Math.max(0, +value),
                          })
                        }
                      />
                      <Field
                        label="Rugosidade"
                        value={room.floorFinish.roughness}
                        onChange={(value) =>
                          store.updateRoomFloor(room.id, {
                            roughness: Math.max(0, Math.min(1, +value)),
                          })
                        }
                      />
                    </div>
                    <Field
                      label="Preço por m²"
                      value={room.floorFinish.pricePerSquareMeter}
                      suffix="R$"
                      onChange={(value) =>
                        store.updateRoomFloor(room.id, {
                          pricePerSquareMeter: Math.max(0, +value),
                        })
                      }
                    />
                  </>
                )}
                <div className="floor-actions">
                  <button
                    className="primary"
                    disabled={!room.floorFinish}
                    onClick={() =>
                      room.floorFinish &&
                      store.applyFloorToRoom(room.id, room.floorFinish)
                    }
                  >
                    Aplicar neste cômodo
                  </button>
                  <button
                    disabled={!room.floorFinish}
                    onClick={() =>
                      room.floorFinish &&
                      store.applyFloorToAllRooms(room.floorFinish)
                    }
                  >
                    Aplicar em todos
                  </button>
                  <button
                    disabled={!room.floorFinish}
                    onClick={() => store.copyRoomFloor(room.id)}
                  >
                    Copiar piso
                  </button>
                  <button onClick={() => store.removeRoomFloor(room.id)}>
                    Remover piso
                  </button>
                  <button onClick={() => store.removeRoomFloor(room.id)}>
                    Restaurar piso padrão
                  </button>
                </div>
              </details>
            </div>
          )}
          {wall && (
            <div className="property-form">
              <h3 className="pro-property-heading">Geometria e dimensões</h3>
              <Field
                label="Nome"
                value={wall.name}
                onChange={(name) => store.updateWall(wall.id, { name })}
              />
              <div className="field-row">
                <Field
                  label="Espessura"
                  value={wall.thickness}
                  suffix="m"
                  onChange={(v) =>
                    store.updateWall(wall.id, { thickness: Math.max(0.05, +v) })
                  }
                />
                <Field
                  label="Altura"
                  value={wall.height}
                  suffix="m"
                  onChange={(v) =>
                    store.updateWall(wall.id, { height: Math.max(0.1, +v) })
                  }
                />
              </div>
              <div className="wall-metrics">
                <div>
                  <span>Comprimento</span>
                  <b>{wallLength.toFixed(2)} m</b>
                </div>
                <div>
                  <span>Ângulo</span>
                  <b>{wallAngle.toFixed(1)}°</b>
                </div>
                <div>
                  <span>Área bruta</span>
                  <b>{wallGrossArea.toFixed(2)} m²</b>
                </div>
                <div>
                  <span>Área líquida</span>
                  <b>{wallNetArea.toFixed(2)} m²</b>
                </div>
              </div>
              <details className="pro-property-details" open><summary>Materiais e acabamento</summary>
              {beginner && <PaintSwatches color={wallFaceMaterial?.color ?? wall.color} face={!!store.selectedWallFace} disabled={!!store.interactionSnapshot} onPaint={color=>store.selectedWallFace ? store.updateWallFace(wall.id,store.selectedWallFace,{color}) : store.updateWall(wall.id,{color})} />} 
              <label className="color-field">
                <span>
                  {store.selectedWallFace
                    ? `Cor da face ${store.selectedWallFace === "front" ? "frontal" : "posterior"}`
                    : "Cor da parede"}
                </span>
                <input
                  type="color"
                  value={wallFaceMaterial?.color ?? wall.color}
                  onChange={(e) =>
                    store.selectedWallFace
                      ? store.updateWallFace(wall.id, store.selectedWallFace, {
                          color: e.target.value,
                        })
                      : store.updateWall(wall.id, { color: e.target.value })
                  }
                />
                <code>
                  {(wallFaceMaterial?.color ?? wall.color).toUpperCase()}
                </code>
              </label>
              {store.selectedWallFace && (
                <div className="property-badge">
                  Face{" "}
                  {store.selectedWallFace === "front" ? "frontal" : "posterior"}{" "}
                  selecionada · material independente
                </div>
              )}
              <label className="select-field">
                <span>Tinta ou revestimento</span>
                <select
                  value={wallFaceMaterial?.material ?? wall.material}
                  onChange={(event) =>
                    store.selectedWallFace
                      ? store.updateWallFace(wall.id, store.selectedWallFace, {
                          material: event.target.value,
                        })
                      : store.updateWall(wall.id, {
                          material: event.target.value,
                        })
                  }
                >
                  <option value="Alvenaria">Alvenaria pintada</option>
                  {WALL_FINISHES.map((finish) => (
                    <option key={finish.name} value={finish.material}>
                      {finish.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="select-field">
                <span>Acabamento</span>
                <select
                  value={wallFaceMaterial?.finish ?? "Fosco"}
                  onChange={(event) => {
                    const finish = event.target.value as
                        | "Fosco"
                        | "Acetinado"
                        | "Semibrilho"
                        | "Brilhante"
                        | "Texturizado",
                      roughness =
                        finish === "Fosco"
                          ? 0.9
                          : finish === "Acetinado"
                            ? 0.68
                            : finish === "Semibrilho"
                              ? 0.42
                              : finish === "Brilhante"
                                ? 0.22
                                : 0.82;
                    if (store.selectedWallFace)
                      store.updateWallFace(wall.id, store.selectedWallFace, {
                        finish,
                        roughness,
                      });
                  }}
                >
                  <option>Fosco</option>
                  <option>Acetinado</option>
                  <option>Semibrilho</option>
                  <option>Brilhante</option>
                  <option>Texturizado</option>
                </select>
              </label>
              <div className="wall-finish-swatches">
                {WALL_FINISHES.map((finish) => (
                  <button
                    key={finish.name}
                    title={finish.name}
                    aria-label={finish.name}
                    style={{ background: finish.color }}
                    onClick={() =>
                      store.selectedWallFace
                        ? store.updateWallFace(
                            wall.id,
                            store.selectedWallFace,
                            {
                              material: finish.material,
                              color: finish.color,
                              roughness: /polido|brilho/i.test(finish.material)
                                ? 0.28
                                : /acetinad/i.test(finish.material)
                                  ? 0.62
                                  : 0.88,
                            },
                          )
                        : store.updateWall(wall.id, {
                            material: finish.material,
                            color: finish.color,
                          })
                    }
                  />
                ))}
              </div>
              <div className="floor-actions">
                <button
                  disabled={!store.selectedWallFace}
                  onClick={() =>
                    store.selectedWallFace &&
                    store.updateWallFace(wall.id, store.selectedWallFace, {
                      color: wallFaceMaterial?.color ?? wall.color,
                      material: wallFaceMaterial?.material ?? wall.material,
                    })
                  }
                >
                  Aplicar na face
                </button>
                <button
                  onClick={() =>
                    store.updateWall(wall.id, {
                      material: wallFaceMaterial?.material ?? wall.material,
                      color: wallFaceMaterial?.color ?? wall.color,
                      faceMaterials: undefined,
                    })
                  }
                >
                  Aplicar na parede inteira
                </button>
                <button
                  onClick={() =>
                    store.updateWalls(
                      project.walls.map((item) => item.id),
                      {
                        material: wallFaceMaterial?.material ?? wall.material,
                        color: wallFaceMaterial?.color ?? wall.color,
                        faceMaterials: undefined,
                      },
                    )
                  }
                >
                  Aplicar em todo o projeto
                </button>
              </div>
              </details>
            </div>
          )}
          {electricalPoint && (
            <div className="property-form opening-properties">
              <h3 className="pro-property-heading">Identificação e parâmetros elétricos</h3>
              <Field
                label="Nome"
                value={electricalPoint.name}
                onChange={(name) =>
                  store.updateElectricalPoint(electricalPoint.id, { name })
                }
              />
              <div className="property-badge">
                {electricalPoint.category} · vinculada à parede
              </div>
              <div className="field-row">
                <Field
                  label="Tensão"
                  value={electricalPoint.voltage}
                  suffix="V"
                  onChange={(value) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      voltage: Math.max(0, +value),
                    })
                  }
                />
                <Field
                  label="Corrente"
                  value={electricalPoint.amperage}
                  suffix="A"
                  onChange={(value) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      amperage: Math.max(0, +value),
                    })
                  }
                />
              </div>
              <div className="field-row">
                <Field
                  label="Altura"
                  value={electricalPoint.elevation}
                  suffix="m"
                  onChange={(value) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      elevation: Math.max(0, +value),
                    })
                  }
                />
                <Field
                  label="Módulos"
                  value={electricalPoint.modules}
                  onChange={(value) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      modules: Math.max(1, Math.round(+value)),
                    })
                  }
                />
              </div>
              <label className="select-field">
                <span>Referência de altura</span>
                <select
                  value={electricalPoint.elevation}
                  onChange={(event) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      elevation: +event.target.value,
                    })
                  }
                >
                  <option value={0.3}>0,30 m</option>
                  <option value={0.6}>0,60 m</option>
                  <option value={1.1}>1,10 m</option>
                  <option value={1.2}>1,20 m</option>
                  <option value={1.5}>1,50 m</option>
                  <option value={2.2}>2,20 m</option>
                  <option value={electricalPoint.elevation}>
                    Personalizada ({electricalPoint.elevation.toFixed(2)} m)
                  </option>
                </select>
              </label>
              {electricalPoint.kind === "panel" && (
                <div className="field-row">
                  <Field
                    label="Largura do quadro"
                    value={electricalPoint.width}
                    suffix="m"
                    onChange={(value) =>
                      store.updateElectricalPoint(electricalPoint.id, {
                        width: Math.max(0.2, +value),
                      })
                    }
                  />
                  <Field
                    label="Altura do quadro"
                    value={electricalPoint.height}
                    suffix="m"
                    onChange={(value) =>
                      store.updateElectricalPoint(electricalPoint.id, {
                        height: Math.max(0.2, +value),
                      })
                    }
                  />
                </div>
              )}
              <div className="field-row">
                <Field
                  label="Distância da extremidade"
                  value={+electricalDistance.toFixed(2)}
                  suffix="m"
                  onChange={(value) => {
                    if (electricalWall)
                      store.updateElectricalPoint(electricalPoint.id, {
                        offset: Math.max(
                          0.02,
                          Math.min(
                            0.98,
                            +value /
                              Math.hypot(
                                electricalWall.end.x - electricalWall.start.x,
                                electricalWall.end.y - electricalWall.start.y,
                              ),
                          ),
                        ),
                      });
                  }}
                />
                <Field
                  label="Potência estimada"
                  value={electricalPoint.estimatedPower}
                  suffix="W"
                  onChange={(value) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      estimatedPower: Math.max(0, +value),
                    })
                  }
                />
              </div>
              <label className="select-field">
                <span>Lado da parede</span>
                <select
                  value={electricalPoint.side}
                  onChange={(event) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      side: event.target.value as "inside" | "outside",
                    })
                  }
                >
                  <option value="inside">Interno</option>
                  <option value="outside">Externo</option>
                </select>
              </label>
              <label className="select-field">
                <span>Circuito associado</span>
                <select
                  value={electricalPoint.circuitId ?? ""}
                  onChange={(event) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      circuitId: event.target.value || null,
                    })
                  }
                >
                  <option value="">Sem circuito</option>
                  {(project.electricalCircuits ?? []).map((circuit) => (
                    <option key={circuit.id} value={circuit.id}>
                      {circuit.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="secondary property-action"
                onClick={() => store.addElectricalCircuit()}
              >
                Criar circuito
              </button>
              {electricalCircuit && (
                <div className="circuit-editor">
                  <Field
                    label="Nome do circuito"
                    value={electricalCircuit.name}
                    onChange={(name) =>
                      store.updateElectricalCircuit(electricalCircuit.id, {
                        name,
                      })
                    }
                  />
                  <Field
                    label="Carga estimada"
                    value={electricalCircuit.estimatedLoad}
                    suffix="W"
                    onChange={(value) =>
                      store.updateElectricalCircuit(electricalCircuit.id, {
                        estimatedLoad: Math.max(0, +value),
                      })
                    }
                  />
                  <Field
                    label="Observações do circuito"
                    value={electricalCircuit.notes}
                    onChange={(notes) =>
                      store.updateElectricalCircuit(electricalCircuit.id, {
                        notes,
                      })
                    }
                  />
                  <label className="color-field">
                    <span>Cor do circuito</span>
                    <input
                      type="color"
                      value={electricalCircuit.color}
                      onChange={(event) =>
                        store.updateElectricalCircuit(electricalCircuit.id, {
                          color: event.target.value,
                        })
                      }
                    />
                    <code>{electricalCircuit.color.toUpperCase()}</code>
                  </label>
                </div>
              )}
              {electricalPoint.kind === "switch" && (
                <div className="toggle-list">
                  <b>Luminárias vinculadas</b>
                  {(project.electricalPoints ?? [])
                    .filter((point) => point.kind === "light")
                    .map((light) => (
                      <label key={light.id}>
                        <input
                          type="checkbox"
                          checked={electricalPoint.linkedLightIds.includes(
                            light.id,
                          )}
                          onChange={(event) =>
                            store.updateElectricalPoint(electricalPoint.id, {
                              linkedLightIds: event.target.checked
                                ? [...electricalPoint.linkedLightIds, light.id]
                                : electricalPoint.linkedLightIds.filter(
                                    (id) => id !== light.id,
                                  ),
                            })
                          }
                        />
                        {light.name}
                      </label>
                    ))}
                  {!(project.electricalPoints ?? []).some(
                    (point) => point.kind === "light",
                  ) && (
                    <small>
                      Adicione um ponto de iluminação para vinculá-lo.
                    </small>
                  )}
                </div>
              )}
              <label className="color-field">
                <span>Cor</span>
                <input
                  type="color"
                  value={electricalPoint.color}
                  onChange={(event) =>
                    store.updateElectricalPoint(electricalPoint.id, {
                      color: event.target.value,
                    })
                  }
                />
                <code>{electricalPoint.color.toUpperCase()}</code>
              </label>
              <Field
                label="Material"
                value={electricalPoint.material}
                onChange={(material) =>
                  store.updateElectricalPoint(electricalPoint.id, { material })
                }
              />
              <Field
                label="Preço unitário"
                value={electricalPoint.price}
                suffix="R$"
                onChange={(value) =>
                  store.updateElectricalPoint(electricalPoint.id, {
                    price: Math.max(0, +value),
                  })
                }
              />
              <Field
                label="Observações"
                value={electricalPoint.notes}
                onChange={(notes) =>
                  store.updateElectricalPoint(electricalPoint.id, { notes })
                }
              />
              <div className="danger-actions">
                <button onClick={store.duplicateSelected}>
                  <Copy size={14} />
                  Duplicar
                </button>
                <button onClick={store.removeSelected}>
                  <Trash2 size={14} />
                  Excluir
                </button>
              </div>
              <p className="property-note">
                Referência visual de planejamento. A instalação deve ser
                verificada por profissional habilitado.
              </p>
            </div>
          )}
          {opening && (
            <div className="property-form opening-properties">
              <h3 className="pro-property-heading">Identificação e dimensões</h3>
              <Field
                label="Nome"
                value={opening.name}
                onChange={(name) => store.updateOpening(opening.id, { name })}
              />
              <div className="property-badge">
                {opening.model} · vinculada à parede
              </div>
              <div className="field-row">
                <Field
                  label="Largura"
                  value={opening.width}
                  suffix="m"
                  onChange={(v) =>
                    store.updateOpening(opening.id, {
                      width: Math.max(0.3, +v),
                    })
                  }
                />
                <Field
                  label="Altura"
                  value={opening.height}
                  suffix="m"
                  onChange={(v) =>
                    store.updateOpening(opening.id, {
                      height: Math.max(0.3, +v),
                    })
                  }
                />
              </div>
              <div className="field-row">
                <Field
                  label="Posição na parede"
                  value={Math.round(opening.offset * 100)}
                  suffix="%"
                  onChange={(v) =>
                    store.updateOpening(opening.id, {
                      offset: Math.max(0, Math.min(1, +v / 100)),
                    })
                  }
                />
                <Field
                  label={opening.kind === "door" ? "Elevação" : "Peitoril"}
                  value={opening.sillHeight}
                  suffix="m"
                  onChange={(v) =>
                    store.updateOpening(opening.id, {
                      sillHeight: Math.max(0, +v),
                    })
                  }
                />
              </div>
              <label className="select-field">
                <span>Material</span>
                <select
                  value={opening.material}
                  onChange={(e) =>
                    store.updateOpening(opening.id, {
                      material: e.target.value,
                    })
                  }
                >
                  <option>Madeira</option>
                  <option>MDF</option>
                  <option>Alumínio</option>
                  <option>PVC</option>
                  <option>Vidro</option>
                  <option>Alumínio e vidro</option>
                </select>
              </label>
              <label className="color-field">
                <span>Cor da estrutura</span>
                <input
                  type="color"
                  value={opening.color}
                  onChange={(e) =>
                    store.updateOpening(opening.id, { color: e.target.value })
                  }
                />
                <code>{opening.color.toUpperCase()}</code>
              </label>
              {opening.kind === "door" ? (
                <>
                  <label className="select-field">
                    <span>Tipo de abertura</span>
                    <select
                      value={opening.openingType}
                      onChange={(e) =>
                        store.updateOpening(opening.id, {
                          openingType: e.target.value as
                            | "swing"
                            | "sliding"
                            | "pivot",
                        })
                      }
                    >
                      <option value="swing">Giro</option>
                      <option value="sliding">Deslizante</option>
                      <option value="pivot">Pivotante</option>
                    </select>
                  </label>
                  <label className="select-field">
                    <span>Lado da dobradiça</span>
                    <select
                      value={opening.openingSide}
                      onChange={(e) =>
                        store.updateOpening(opening.id, {
                          openingSide: e.target.value as "left" | "right",
                        })
                      }
                    >
                      <option value="left">Esquerda</option>
                      <option value="right">Direita</option>
                    </select>
                  </label>
                  <label className="range-field">
                    <span>
                      Abertura no 3D <b>{opening.openAngle}°</b>
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="110"
                      value={opening.openAngle}
                      onChange={(e) =>
                        store.updateOpening(opening.id, {
                          openAngle: +e.target.value,
                        })
                      }
                    />
                  </label>
                </>
              ) : (
                <>
                  <label className="select-field">
                    <span>Tipo de vidro</span>
                    <select
                      value={opening.glassType}
                      onChange={(e) =>
                        store.updateOpening(opening.id, {
                          glassType: e.target.value as
                            | "clear"
                            | "smoked"
                            | "frosted"
                            | "reflective",
                        })
                      }
                    >
                      <option value="clear">Transparente</option>
                      <option value="smoked">Fumê</option>
                      <option value="frosted">Fosco</option>
                      <option value="reflective">Refletivo</option>
                    </select>
                  </label>
                  <label className="range-field">
                    <span>
                      Transparência{" "}
                      <b>{Math.round(opening.transparency * 100)}%</b>
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step=".05"
                      value={opening.transparency}
                      onChange={(e) =>
                        store.updateOpening(opening.id, {
                          transparency: +e.target.value,
                        })
                      }
                    />
                  </label>
                </>
              )}
              <Field
                label="Preço"
                value={opening.price}
                suffix="R$"
                onChange={(v) =>
                  store.updateOpening(opening.id, { price: Math.max(0, +v) })
                }
              />
            </div>
          )}
          {furniture && (
            <div className="property-form furniture-properties">
              {isGrassDefinition(furniture.definitionId) && <GrassProperties item={furniture} onUpdate={patch => store.updateFurniture(furniture.id, patch)} onReplace={definitionId => store.replaceFurniture(furniture.id, definitionId, true)}/>}
              <h3 className="pro-property-heading">Identificação do móvel</h3>
              <Field
                label="Nome"
                value={furniture.name}
                onChange={(name) =>
                  store.updateFurniture(furniture.id, { name })
                }
              />
              <div className="property-badge">
                {furniture.category} · {furniture.material}
              </div>
              <details className="replace-model-control pro-property-details"><summary>Substituir modelo</summary>
                <select
                  value={
                    replacementOwnerId === furniture.id ? replacementId : ""
                  }
                  onChange={(event) => {
                    setReplacementId(event.target.value);
                    setReplacementOwnerId(furniture.id);
                  }}
                >
                  <option value="">Escolha um novo modelo…</option>
                  {FURNITURE_CATALOG.filter(
                    (item) => item.id !== furniture.definitionId,
                  ).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.category} · {item.name}
                    </option>
                  ))}
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={keepReplacementDimensions}
                    onChange={(event) =>
                      setKeepReplacementDimensions(event.target.checked)
                    }
                  />
                  Manter dimensões atuais
                </label>
                <button
                  className="property-action"
                  disabled={
                    !replacementId || replacementOwnerId !== furniture.id
                  }
                  onClick={() => {
                    if (!replacementId || replacementOwnerId !== furniture.id)
                      return;
                    store.replaceFurniture(
                      furniture.id,
                      replacementId,
                      keepReplacementDimensions,
                    );
                    setReplacementId("");
                    setReplacementOwnerId("");
                    notify(
                      "Modelo substituído; posição e rotação preservadas.",
                    );
                  }}
                >
                  Aplicar substituição
                </button>
              </details>
              {furniture.customProperties?.planned === true && (
                <button
                  className="property-action"
                  onClick={() => setEditingPlannedId(furniture.id)}
                >
                  Editar móvel planejado
                </button>
              )}
              <h3 className="pro-property-heading">Geometria e posicionamento</h3>
              <div className="field-row">
                <Field
                  label="Largura"
                  value={+furniture.width.toFixed(2)}
                  suffix="m"
                  onChange={(v) =>
                    store.updateFurniture(furniture.id, {
                      width: Math.max(0.1, +v),
                    })
                  }
                />
                <Field
                  label="Profundidade"
                  value={+furniture.depth.toFixed(2)}
                  suffix="m"
                  onChange={(v) =>
                    store.updateFurniture(furniture.id, {
                      depth: Math.max(0.1, +v),
                    })
                  }
                />
              </div>
              <div className="field-row">
                <Field
                  label="Altura"
                  value={furniture.height}
                  suffix="m"
                  onChange={(v) =>
                    store.updateFurniture(furniture.id, {
                      height: Math.max(0.01, +v),
                    })
                  }
                />
                <Field
                  label="Elevação"
                  value={furniture.elevation}
                  suffix="m"
                  onChange={(v) =>
                    store.updateFurniture(furniture.id, {
                      elevation: Math.max(0, +v),
                    })
                  }
                />
              </div>
              <div className="field-row">
                <Field
                  label="Posição X"
                  value={+furniture.x.toFixed(2)}
                  suffix="m"
                  onChange={(v) =>
                    store.updateFurniture(furniture.id, { x: +v })
                  }
                />
                <Field
                  label="Posição Y"
                  value={+furniture.y.toFixed(2)}
                  suffix="m"
                  onChange={(v) =>
                    store.updateFurniture(furniture.id, { y: +v })
                  }
                />
              </div>
              {furnitureRoom && furnitureBounds && (
                <div className="distance-grid">
                  <span>
                    Esq.{" "}
                    <b>
                      {Math.max(
                        0,
                        furniture.x - furnitureBounds.x - furnitureRoom.x,
                      ).toFixed(2)}{" "}
                      m
                    </b>
                  </span>
                  <span>
                    Dir.{" "}
                    <b>
                      {Math.max(
                        0,
                        furnitureRoom.x +
                          furnitureRoom.width -
                          furniture.x -
                          furnitureBounds.x,
                      ).toFixed(2)}{" "}
                      m
                    </b>
                  </span>
                  <span>
                    Sup.{" "}
                    <b>
                      {Math.max(
                        0,
                        furniture.y - furnitureBounds.y - furnitureRoom.y,
                      ).toFixed(2)}{" "}
                      m
                    </b>
                  </span>
                  <span>
                    Inf.{" "}
                    <b>
                      {Math.max(
                        0,
                        furnitureRoom.y +
                          furnitureRoom.length -
                          furniture.y -
                          furnitureBounds.y,
                      ).toFixed(2)}{" "}
                      m
                    </b>
                  </span>
                </div>
              )}
              <Field
                label="Rotação"
                value={Math.round(furniture.rotation)}
                suffix="°"
                onChange={(v) =>
                  store.updateFurniture(furniture.id, {
                    rotation: ((+v % 360) + 360) % 360,
                  })
                }
              />
              <h3 className="pro-property-heading">Materiais e aparência</h3>
              <label className="select-field">
                <span>Material</span>
                <select
                  value={furniture.material}
                  onChange={(e) =>
                    store.updateFurniture(furniture.id, {
                      material: e.target.value,
                    })
                  }
                >
                  {FURNITURE_MATERIALS.map((material) => (
                    <option key={material}>{material}</option>
                  ))}
                  <option>Aço inoxidável</option>
                  <option>Cerâmica</option>
                </select>
              </label>
              <div className="dual-colors">
                <label>
                  <span>Cor principal</span>
                  <input
                    type="color"
                    value={furniture.color}
                    onChange={(e) =>
                      store.updateFurniture(furniture.id, {
                        color: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  <span>Cor secundária</span>
                  <input
                    type="color"
                    value={furniture.secondaryColor}
                    onChange={(e) =>
                      store.updateFurniture(furniture.id, {
                        secondaryColor: e.target.value,
                      })
                    }
                  />
                </label>
              </div>
              <Field
                label="Preço estimado"
                value={furniture.price}
                suffix="R$"
                onChange={(v) =>
                  store.updateFurniture(furniture.id, {
                    price: Math.max(0, +v),
                  })
                }
              />
              <div className="toggle-list">
                <label>
                  <input
                    type="checkbox"
                    checked={furniture.locked}
                    onChange={(e) =>
                      store.updateFurniture(furniture.id, {
                        locked: e.target.checked,
                      })
                    }
                  />
                  Bloquear posição
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={furniture.lockAspectRatio}
                    onChange={(e) =>
                      store.updateFurniture(furniture.id, {
                        lockAspectRatio: e.target.checked,
                      })
                    }
                  />
                  Manter proporção
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={furniture.flipX}
                    onChange={(e) =>
                      store.updateFurniture(furniture.id, {
                        flipX: e.target.checked,
                      })
                    }
                  />
                  Espelhar horizontal
                </label>
              </div>
              <div className="layer-actions">
                <button
                  onClick={() => store.bringFurniture(furniture.id, "front")}
                >
                  Trazer à frente
                </button>
                <button
                  onClick={() => store.bringFurniture(furniture.id, "back")}
                >
                  Enviar atrás
                </button>
              </div>
            </div>
          )}
          {furniture &&
            furnitureDefinition &&
            ["storage", "cabinet", "wardrobe", "shelf"].includes(
              furnitureDefinition.kind,
            ) && (
              <div className="planned-properties">
                <small>MÓVEL PLANEJADO</small>
                <div className="field-row">
                  <Field
                    label="Portas"
                    value={Number(
                      furniture.customProperties?.doors ??
                        (furnitureDefinition.kind === "wardrobe" ? 4 : 2),
                    )}
                    onChange={(value) =>
                      store.updateFurniture(furniture.id, {
                        customProperties: {
                          ...furniture.customProperties,
                          doors: Math.max(0, +value),
                        },
                      })
                    }
                  />
                  <Field
                    label="Gavetas"
                    value={Number(furniture.customProperties?.drawers ?? 2)}
                    onChange={(value) =>
                      store.updateFurniture(furniture.id, {
                        customProperties: {
                          ...furniture.customProperties,
                          drawers: Math.max(0, +value),
                        },
                      })
                    }
                  />
                </div>
                <div className="field-row">
                  <Field
                    label="Prateleiras"
                    value={Number(furniture.customProperties?.shelves ?? 3)}
                    onChange={(value) =>
                      store.updateFurniture(furniture.id, {
                        customProperties: {
                          ...furniture.customProperties,
                          shelves: Math.max(0, +value),
                        },
                      })
                    }
                  />
                  <Field
                    label="Módulos"
                    value={Number(furniture.customProperties?.modules ?? 1)}
                    onChange={(value) =>
                      store.updateFurniture(furniture.id, {
                        customProperties: {
                          ...furniture.customProperties,
                          modules: Math.max(1, +value),
                        },
                      })
                    }
                  />
                </div>
                <label className="select-field">
                  <span>Tipo de puxador</span>
                  <select
                    value={String(
                      furniture.customProperties?.handleType ?? "Barra",
                    )}
                    onChange={(event) =>
                      store.updateFurniture(furniture.id, {
                        customProperties: {
                          ...furniture.customProperties,
                          handleType: event.target.value,
                        },
                      })
                    }
                  >
                    <option>Perfil preto</option>
                    <option>Alça metálica</option>
                    <option>Cava</option>
                    <option>Sem puxador</option>
                  </select>
                </label>
              </div>
            )}
          {wall && <WallProperties wall={wall} walls={project.walls} />}
          {store.selected && !area && (
            <div className="property-actions">
              <button onClick={store.duplicateSelected}>
                <Copy size={16} />
                Duplicar
              </button>
              <button className="danger" disabled={!!room?.locked} onClick={store.removeSelected}>
                <Trash2 size={16} />
                Excluir
              </button>
            </div>
          )}
          <div className="tips">
            <b>
              <Sparkles size={15} />
              Dica rápida
            </b>
            <p>
              Use as setas para mover com precisão. Segure Shift para passos de
              10 cm.
            </p>
          </div>
        </aside>
      </main>
      <footer className="pro-statusbar">
        <form onSubmit={e=>{e.preventDefault();executeCommand(command);}} className="pro-command"><Terminal size={16}/><input ref={commandRef} aria-label="Comando CAD" value={command} onChange={e=>setCommand(e.target.value)} placeholder="Comando CAD… (F2)" list="pro-commands" disabled={!canCad}/><datalist id="pro-commands">{["T","W","R","M","O","TR","EX","J","BR","MI","AR","RECT","POLAR","CHA","F","OSNAP","ORTHO","COPY","PASTE"].map(c=><option key={c} value={c}/>)}</datalist><button type="submit" disabled={!canCad||!command.trim()}>Enter</button></form>
        <span className="pro-feedback" role="status" title={commandFeedback}>{commandFeedback||"Pronto"}</span>
        <span className="tool-spacer"/>
        <button type="button" aria-pressed={store.snap} disabled={view!=="2d"} onClick={()=>store.setSnap(!store.snap)} title="Ajuste à grade"><Grid3X3 size={13}/> SNAP</button>
        <button type="button" aria-pressed={store.wallSettings.osnap!==false} disabled={view!=="2d"} onClick={()=>store.updateWallSettings({osnap:store.wallSettings.osnap===false})} title="Snap de objetos (F3)">OSNAP <kbd>F3</kbd></button>
        <button type="button" aria-pressed={!!store.wallSettings.ortho} disabled={view!=="2d"} onClick={()=>store.updateWallSettings({ortho:!store.wallSettings.ortho})} title="Restrição ortogonal (F8; Shift inverte temporariamente)">ORTHO {store.wallSettings.ortho?"ON":"OFF"} <kbd>F8</kbd></button>
        <span className="pro-grid-size">Grade: {(store.gridSize/80).toFixed(2)} m</span>
        <button type="button" onClick={()=>setPrefs(old=>({...old,dark:!old.dark}))} title={prefs.dark?"Tema claro":"Tema escuro"} aria-label={prefs.dark?"Tema claro":"Tema escuro"}>{prefs.dark?<Sun size={16}/>:<Moon size={16}/>}</button>
        <button type="button" onClick={()=>void toggleFullscreen()} title="Tela cheia" aria-label="Tela cheia" aria-pressed={fullscreen}><Maximize size={16}/></button>
      </footer>
      {presentation&&<button className="pro-exit-presentation" type="button" onClick={()=>setPresentation(false)}>Sair da apresentação (Esc)</button>}
      {contextMenu&&<WorkspaceContextMenu position={contextMenu} onClose={()=>setContextMenu(null)} items={[{label:"Selecionar",action:()=>chooseTool("select")},{label:"Parede",action:()=>chooseTool("wall")},{label:"Offset",action:()=>chooseTool("offset"),disabled:!canCad},{label:"Duplicar seleção",action:store.duplicateSelected,disabled:!store.selected||store.tool!=="select"},{label:"Desfazer",action:store.undo,disabled:!store.history.length},{label:"Refazer",action:store.redo,disabled:!store.future.length}]}/>}

      {editingPlannedFurniture && (
        <Suspense
          fallback={
            <div className="planned-backdrop">
              <div className="loading-3d">Preparando configurador…</div>
            </div>
          }
        >
          <PlannedFurnitureConfigurator
            initial={plannedConfigFromItem(editingPlannedFurniture)}
            existingId={editingPlannedFurniture.id}
            onClose={() => setEditingPlannedId(null)}
          />
        </Suspense>
      )}
      {projectsOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setProjectsOpen(false)
          }
        >
          <div className="modal" ref={projectDialog} role="dialog" aria-modal="true" aria-labelledby="projects-dialog-title" tabIndex={-1}>
            <div className="modal-head">
              <div>
                <small>SEUS PROJETOS</small>
                <h2 id="projects-dialog-title">Projetos recentes</h2>
              </div>
              <button aria-label="Fechar projetos" onClick={() => setProjectsOpen(false)}>
                <X />
              </button>
            </div>
            <button
              className="new-project"
              onClick={() => {
                store.newProject();
                navigate(paths.editor(usePlanStore.getState().activeProjectId, view));
                setProjectsOpen(false);
              }}
            >
              <Plus />
              <span>
                <b>Novo projeto vazio</b>
                <small>Comece uma planta do zero</small>
              </span>
            </button>
            <div className="project-list">
              {store.projects.map((p) => (
                <div
                  className={p.id === project.id ? "current" : ""}
                  key={p.id}
                >
                  <button
                    className="project-open"
                    onClick={() => {
                      store.openProject(p.id);
                      navigate(paths.editor(p.id, view));
                      setProjectsOpen(false);
                    }}
                  >
                    <span className="project-thumb">
                      <Home />
                    </span>
                    <span>
                      <b>{p.name}</b>
                      <small>
                        {p.rooms.length} cômodos · {p.walls.length} paredes
                      </small>
                    </span>
                  </button>
                  <button
                    title="Duplicar"
                    onClick={() => store.duplicateProject(p.id)}
                  >
                    <Copy />
                  </button>
                  <button
                    title="Excluir"
                    disabled={store.projects.length === 1}
                    onClick={() => { if(window.confirm(`Excluir ${p.name}? Esta ação não pode ser desfeita. Exporte um backup antes de continuar.`)) { const nextId = store.activeProjectId === p.id ? store.projects.find(item => item.id !== p.id)?.id : store.activeProjectId; if(!nextId)return; store.deleteProject(p.id); navigate(paths.editor(nextId, view), {replace:true}); setProjectsOpen(false); } }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {saveTemplateOpen && (
        <SaveAsTemplateDialog
          project={{...project,vertical:undefined}}
          onClose={() => setSaveTemplateOpen(false)}
          onSaved={(name) => notify(`Template “${name}” salvo`)}
        />
      )}
      {verticalOpen && <VerticalPanel key={project.id} onClose={()=>setVerticalOpen(false)} onPlace={view==='2d'&&!electricalMode?placement=>{const target=placement.kind==='stair'?placement.value.from:placement.value.floorId;store.changeFloor(target);store.setTool('select');setVerticalPlacement(placement);setVerticalOpen(false);}:undefined}/>}
      {documentationOpen && (
        <Suspense fallback={<div className="loading-3d">Preparando documentação…</div>}>
          <DocumentationModal key={floorKey} project={{...project,name:`${project.name} — ${verticalModel.levels.find(l=>l.id===verticalModel.activeId)?.name??"Térreo"}`}} onClose={() => setDocumentationOpen(false)} onSave={(settings) => store.saveDocumentation(project.id, settings)} onHumanized={() => { setDocumentationOpen(false); setHumanizedOpen(true); }} />
        </Suspense>
      )}
      {humanizedOpen && (
        <Suspense
          fallback={<div className="loading-3d">Preparando exportação…</div>}
        >
          <HumanizedExportModal
            project={project}
            initial={store.humanizedSettingsByProject[humanizedKey]}
            onClose={() => setHumanizedOpen(false)}
            onSave={(settings) => {
              store.saveHumanizedSettings(humanizedKey, settings);
              notify("Apresentação salva no projeto");
            }}
          />
        </Suspense>
      )}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <i>✓</i>
          {toast}
        </div>
      )}
    </div>
  );
}
