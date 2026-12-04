import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Box,
  ChevronDown,
  Copy,
  DoorOpen,
  Download,
  Grid3X3,
  Hand,
  Home,
  Layers3,
  LayoutGrid,
  MousePointer2,
  PaintBucket,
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
import { getDefinition } from "./features/furniture/catalog";
import { WallProperties } from "./features/walls/WallProperties";
import { calculateWallAngle } from "./features/walls/wallGeometry";
import { activeProject, usePlanStore } from "./store";
import type { Project } from "./types";
import "./App.css";
import "./Editor.css";
import "./features/furniture/furniture.css";
import "./features/construction/construction.css";
import "./features/dimensions/dimensions.css";
import "./features/walls/walls.css";

const tools = [
  { id: "select", label: "Selecionar", icon: MousePointer2, key: "V" },
  { id: "wall", label: "Parede", icon: Ruler, key: "W" },
  { id: "room", label: "Cômodo", icon: Square, key: "R" },
  { id: "measure", label: "Medir", icon: Ruler, key: "M" },
  { id: "pan", label: "Mover tela", icon: Hand, key: "H" },
] as const;
const Editor3D = lazy(() =>
  import("./features/furniture/Furniture3D").then((module) => ({
    default: module.Editor3D,
  })),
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

export default function AppRoot() {
  const store = usePlanStore(),
    project = usePlanStore(activeProject),
    fileRef = useRef<HTMLInputElement>(null);
  const [projectsOpen, setProjectsOpen] = useState(false),
    [toast, setToast] = useState(""),
    [leftOpen, setLeftOpen] = useState(true),
    [rightOpen, setRightOpen] = useState(true);
  const [view, setView] = useState<"2d" | "3d">("2d"),
    [library, setLibrary] = useState<
      "construction" | "furniture" | "doors" | "windows"
    >("construction");
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const room =
    store.selected?.type === "room"
      ? project.rooms.find((r) => r.id === store.selected?.id)
      : undefined;
  const wall =
    store.selected?.type === "wall"
      ? project.walls.find((w) => w.id === store.selected?.id)
      : undefined;
  const furniture =
    store.selected?.type === "furniture"
      ? (project.furniture ?? []).find((f) => f.id === store.selected?.id)
      : undefined;
  const furnitureDefinition = furniture
    ? getDefinition(furniture.definitionId)
    : undefined;
  const opening =
    store.selected?.type === "door" || store.selected?.type === "window"
      ? (project.openings ?? []).find((o) => o.id === store.selected?.id)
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

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setProjectsOpen(true)}>
          <span>
            <Home size={18} />
          </span>
          <b>ArqPlan</b>
          <small>STUDIO</small>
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
              onClick={() => setView("2d")}
            >
              2D
            </button>
            <button
              className={view === "3d" ? "active" : ""}
              onClick={() => setView("3d")}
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
            Exportar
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
            <button onClick={() => setLibrary("furniture")}>
              <Sparkles />
              Decoração
            </button>
            <button>
              <PaintBucket />
              Pisos e pintura
            </button>
            <button>
              <Zap />
              Iluminação
            </button>
          </nav>
          {library === "furniture" ? (
            <FurnitureCatalog onAdd={(id) => store.addFurniture(id)} />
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
            <Editor2D />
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
                {opening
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
          {!room && !wall && !furniture && !opening && (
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
                <span>Cor da parede</span>
                <input
                  type="color"
                  value={wall.color}
                  onChange={(e) =>
                    store.updateWall(wall.id, { color: e.target.value })
                  }
                />
                <code>{wall.color.toUpperCase()}</code>
              </label>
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
                  <option>Linho</option>
                  <option>Veludo</option>
                  <option>Couro</option>
                  <option>Madeira natural</option>
                  <option>MDF branco</option>
                  <option>MDF amadeirado</option>
                  <option>Metal</option>
                  <option>Vidro</option>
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
                      furniture.customProperties?.handle ?? "Perfil preto",
                    )}
                    onChange={(event) =>
                      store.updateFurniture(furniture.id, {
                        customProperties: {
                          ...furniture.customProperties,
                          handle: event.target.value,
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
      {toast && (
        <div className="toast">
          <i>✓</i>
          {toast}
        </div>
      )}
    </div>
  );
}
