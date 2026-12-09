import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Box,
  ChevronDown,
  Copy,
  CircuitBoard,
  DoorOpen,
  Download,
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
  Search,
  Settings2,
  Shapes,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { Editor2D } from "./Editor2D";
import { FurnitureCatalog } from "./features/furniture/FurnitureCatalog";
import { OpeningsCatalog } from "./features/construction/OpeningCatalogView";
import { DimensionSettingsPanel } from "./features/dimensions/DimensionSettings";
import { FURNITURE_CATALOG, getDefinition } from "./features/furniture/catalog";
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
import type { Project } from "./types";
import { Logo } from "./shared/components/brand/Logo";
import { SaveAsTemplateDialog } from "./features/templates/components/SaveAsTemplateDialog";
import { LayersPanel } from "./features/layers/components/LayersPanel";
import {
  FURNITURE_MATERIALS,
  WALL_FINISHES,
} from "./features/editor3d/materialProfiles";
import "./App.css";
import "./Editor.css";
import "./features/furniture/furniture.css";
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
  { id: "wall", label: "Parede", icon: Ruler, key: "W" },
  { id: "room", label: "Cômodo", icon: Square, key: "R" },
  { id: "measure", label: "Medir", icon: Ruler, key: "M" },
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
const HumanizedExportModal = lazy(
  () =>
    import("./features/humanized-floor-plan/components/HumanizedExportModal"),
);
function Field({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  suffix?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <div>
        <input
          value={value}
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
  const store = usePlanStore(),
    project = usePlanStore(activeProject),
    fileRef = useRef<HTMLInputElement>(null);
  const [projectsOpen, setProjectsOpen] = useState(false),
    [toast, setToast] = useState(""),
    [leftOpen, setLeftOpen] = useState(true),
    [rightOpen, setRightOpen] = useState(true);
  const [view, setView] = useState<"2d" | "3d">(initialView),
    [library, setLibrary] = useState<
      | "construction"
      | "furniture"
      | "doors"
      | "windows"
      | "electrical"
      | "materials"
      | "planned"
      | "floors"
      | "layers"
    >("construction");
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [electricalMode, setElectricalMode] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [humanizedOpen, setHumanizedOpen] = useState(false);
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
  }, []);
  const [editingPlannedId, setEditingPlannedId] = useState<string | null>(null);
  const [replacementId, setReplacementId] = useState("");
  const [replacementOwnerId, setReplacementOwnerId] = useState("");
  const [keepReplacementDimensions, setKeepReplacementDimensions] =
    useState(false);
  useEffect(() => {
    document.body.classList.add("editor-active");
    return () => document.body.classList.remove("editor-active");
  }, []);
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
    (sum, r) => sum + r.width * r.length,
    0,
  );
  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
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
      const target = e.target as HTMLElement;
      if (target.matches("input,textarea,select") || target.isContentEditable)
        return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === "z") {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
      } else if ((e.ctrlKey || e.metaKey) && key === "s") {
        e.preventDefault();
        notify("Projeto salvo no navegador");
      } else if ((e.ctrlKey || e.metaKey) && key === "d") {
        e.preventDefault();
        store.duplicateSelected();
      } else if (key === "delete" || key === "backspace")
        store.removeSelected();
      else if (key === "escape") {
        store.setSelected(null);
        store.setTool("select");
      } else if (key.startsWith("arrow")) {
        e.preventDefault();
        const d = e.shiftKey ? 0.1 : 0.02;
        store.moveSelected(
          key === "arrowleft" ? -d : key === "arrowright" ? d : 0,
          key === "arrowup" ? -d : key === "arrowdown" ? d : 0,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const exportProject = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
        type: "application/json",
      }),
      a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${project.name.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    notify("Backup JSON exportado");
  };
  const importProject = async (file?: File) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text()) as Project;
      if (
        !data.name ||
        !Array.isArray(data.walls) ||
        !Array.isArray(data.rooms)
      )
        throw Error();
      store.importProject(data);
      notify("Projeto importado com sucesso");
    } catch {
      notify("Arquivo de projeto inválido");
    }
  };
  const installOpening = (id: string) => notify(store.addOpening(id).message);
  const installElectrical = (id: string) =>
    notify(store.addElectricalPoint(id).message);

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setProjectsOpen(true)}>
          <Logo tone="light" />
        </button>
        <div className="project-title">
          <input
            aria-label="Nome do projeto"
            value={project.name}
            onChange={(e) => store.renameProject(e.target.value)}
          />
          <button onClick={() => setProjectsOpen(true)}>
            <ChevronDown size={15} />
          </button>
          <span className="save-state">
            <i /> Salvo agora
          </span>
        </div>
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
                setView("3d");
                onViewChange?.("3d");
              }}
            >
              <Box size={14} />
              3D
            </button>
          </div>
          <button
            className="secondary"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={16} />
            Importar
          </button>
          <button className="secondary" onClick={exportProject}>
            <Download size={16} />
            Backup JSON
          </button>
          <button className="secondary" onClick={() => setHumanizedOpen(true)}>
            <Layers3 size={16} />
            Planta humanizada
          </button>
          <button
            className="secondary"
            onClick={() => setSaveTemplateOpen(true)}
          >
            <Sparkles size={16} />
            Salvar como template
          </button>
          <button
            className="primary"
            onClick={() => notify("Projeto salvo no navegador")}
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
      <div className="toolstrip">
        <button className="collapse" onClick={() => setLeftOpen(!leftOpen)}>
          <Layers3 size={17} />
        </button>
        {tools.map(({ id, label, icon: Icon, key }) => (
          <button
            key={id}
            className={store.tool === id ? "active" : ""}
            onClick={() => store.setTool(id)}
          >
            <Icon size={17} />
            <span>{label}</span>
            <kbd>{key}</kbd>
          </button>
        ))}
        <span className="tool-spacer" />
        <button
          className={`dimension-toggle ${electricalMode ? "active" : ""}`}
          onClick={() => setElectricalMode(!electricalMode)}
          title="Exibir somente a planta elétrica"
        >
          <CircuitBoard size={16} />
          Planta elétrica
        </button>
        <button
          className={`dimension-toggle ${dimensionsOpen ? "active" : ""}`}
          onClick={() => setDimensionsOpen(!dimensionsOpen)}
        >
          <Ruler size={16} />
          Medidas
        </button>
        <label className="snap">
          <input
            type="checkbox"
            checked={store.snap}
            onChange={(e) => store.setSnap(e.target.checked)}
          />
          <Grid3X3 size={16} />
          Ajustar à grade
        </label>
        <span className="scale">
          <Ruler size={15} />1 quadrado = 0,5 m
        </span>
        <button className="collapse" onClick={() => setRightOpen(!rightOpen)}>
          <Settings2 size={17} />
        </button>
      </div>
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
            <span>Biblioteca</span>
            <Search size={16} />
          </div>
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
              Construção<span>4</span>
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
            <button>
              <Zap />
              Iluminação
            </button>
          </nav>
          {library === "layers" ? (
            <LayersPanel />
          ) : library === "furniture" ? (
            <FurnitureCatalog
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
          ) : library === "electrical" ? (
            <ElectricalCatalog onAdd={installElectrical} />
          ) : library === "doors" ? (
            <OpeningsCatalog kind="door" onAdd={installOpening} />
          ) : library === "windows" ? (
            <OpeningsCatalog kind="window" onAdd={installOpening} />
          ) : (
            <>
              <div className="library-content">
                <small>CONSTRUÇÃO</small>
                <div className="asset-grid">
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
                <small>RESUMO DO PROJETO</small>
                <div>
                  <span>Área total</span>
                  <b>{totalArea.toFixed(1)} m²</b>
                </div>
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
        <section className="editor">
          {view === "2d" ? (
            <Editor2D electricalOnly={electricalMode} />
          ) : (
            <Suspense
              fallback={
                <div className="loading-3d">Preparando ambiente 3D…</div>
              }
            >
              <Editor3D />
            </Suspense>
          )}
        </section>
        <aside className="rightbar">
          <div className="properties-title">
            <div>
              <small>PROPRIEDADES</small>
              <b>
                {electricalPoint
                  ? "Componente elétrico"
                  : opening
                    ? opening.kind === "door"
                      ? "Porta selecionada"
                      : "Janela selecionada"
                    : furniture
                      ? "Móvel selecionado"
                      : room
                        ? "Cômodo selecionado"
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
          {!room && !wall && !furniture && !opening && !electricalPoint && (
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
              <Field
                label="Nome"
                value={room.name}
                onChange={(name) => store.updateRoom(room.id, { name })}
              />
              <div className="field-row">
                <Field
                  label="Largura"
                  value={room.width}
                  suffix="m"
                  onChange={(v) =>
                    store.updateRoom(room.id, { width: Math.max(0.1, +v) })
                  }
                />
                <Field
                  label="Comprimento"
                  value={room.length}
                  suffix="m"
                  onChange={(v) =>
                    store.updateRoom(room.id, { length: Math.max(0.1, +v) })
                  }
                />
              </div>
              <div className="field-row">
                <Field
                  label="Posição X"
                  value={+room.x.toFixed(2)}
                  suffix="m"
                  onChange={(v) => store.updateRoom(room.id, { x: +v })}
                />
                <Field
                  label="Posição Y"
                  value={+room.y.toFixed(2)}
                  suffix="m"
                  onChange={(v) => store.updateRoom(room.id, { y: +v })}
                />
              </div>
              <div className="area-card">
                <span>Área calculada</span>
                <b>{(room.width * room.length).toFixed(2)} m²</b>
              </div>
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
              <section className="floor-property-section">
                <h4>Piso e acabamento</h4>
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
              </section>
            </div>
          )}
          {wall && (
            <div className="property-form">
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
            </div>
          )}
          {electricalPoint && (
            <div className="property-form opening-properties">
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
              <section className="replace-model-control">
                <h4>Substituir modelo</h4>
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
              </section>
              {furniture.customProperties?.planned === true && (
                <button
                  className="property-action"
                  onClick={() => setEditingPlannedId(furniture.id)}
                >
                  Editar móvel planejado
                </button>
              )}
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
          {store.selected && (
            <div className="property-actions">
              <button onClick={store.duplicateSelected}>
                <Copy size={16} />
                Duplicar
              </button>
              <button className="danger" onClick={store.removeSelected}>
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
          <div className="modal">
            <div className="modal-head">
              <div>
                <small>SEUS PROJETOS</small>
                <h2>Projetos recentes</h2>
              </div>
              <button onClick={() => setProjectsOpen(false)}>
                <X />
              </button>
            </div>
            <button
              className="new-project"
              onClick={() => {
                store.newProject();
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
                    onClick={() => store.deleteProject(p.id)}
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
          project={project}
          onClose={() => setSaveTemplateOpen(false)}
          onSaved={(name) => notify(`Template “${name}” salvo`)}
        />
      )}
      {humanizedOpen && (
        <Suspense
          fallback={<div className="loading-3d">Preparando exportação…</div>}
        >
          <HumanizedExportModal
            project={project}
            initial={store.humanizedSettingsByProject[project.id]}
            onClose={() => setHumanizedOpen(false)}
            onSave={(settings) => {
              store.saveHumanizedSettings(project.id, settings);
              notify("Apresentação salva no projeto");
            }}
          />
        </Suspense>
      )}
      {toast && (
        <div className="toast">
          <i>✓</i>
          {toast}
        </div>
      )}
    </div>
  );
}
