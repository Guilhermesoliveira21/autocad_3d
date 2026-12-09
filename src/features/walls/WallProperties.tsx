import { useState } from "react";

import { usePlanStore } from "../../store";

import type { Point, Wall, WallSurfaceMaterial } from "../../types";

import { WallAngleEditor } from "./WallAngleEditor";
import { WallLengthEditor } from "./WallLengthEditor";

import {
  calculateWallAngle,
  calculateWallLength,
  relativeWallAngle,
  type FixedEndpoint,
} from "./wallGeometry";

import {
  WALL_FINISHES,
  wallMaterialProfile,
} from "../editor3d/materialProfiles";

/* =========================================
   TYPES
========================================= */

type WallTab = "geometry" | "finish";

type WallFace = "front" | "back" | "both";

type CoordinateFieldProps = {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onCommit: (value: number) => void;
};

/* =========================================
   STYLES
========================================= */

const panelStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 12,
} as const;

const sectionStyle = {
  padding: 12,
  border: "1px solid #E2E8E5",
  borderRadius: 8,
  display: "flex",
  flexDirection: "column",
  gap: 12,
} as const;

const titleStyle = {
  fontSize: 11,
  fontWeight: 600,
  color: "#64746D",
  letterSpacing: "0.05em",
} as const;

const tabsStyle = {
  display: "flex",
  padding: 3,
  gap: 4,
  background: "#F0F3F1",
  borderRadius: 8,
} as const;

const tabStyle = (active: boolean) =>
  ({
    flex: 1,
    padding: "9px 6px",
    border: "none",
    borderRadius: 6,
    background: active ? "#FFFFFF" : "transparent",
    color: active ? "#174C3B" : "#718078",
    fontWeight: active ? 600 : 400,
    boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
    cursor: "pointer",
    fontSize: 12,
  }) as const;

/* =========================================
   MATERIAL CATALOG
========================================= */

const CONSTRUCTION_MATERIALS = [
  "Alvenaria",
  "Drywall",
  "Concreto",
  "Madeira",
  "Vidro",
  "Gesso",
  "Tijolo",
];

/* =========================================
   NUMERIC FIELD
========================================= */

function CoordinateField({
  label,
  value,
  min,
  max,
  step = 0.01,
  unit = "m",
  onCommit,
}: CoordinateFieldProps) {
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);

  const formatted = value.toFixed(2);

  const commit = () => {
    setEditing(false);

    if (!draft.trim()) return;

    const parsed = Number(draft.replace(",", "."));

    if (!Number.isFinite(parsed)) return;

    const safeValue = Math.min(
      max ?? Infinity,
      Math.max(min ?? -Infinity, parsed),
    );

    if (safeValue !== value) {
      onCommit(safeValue);
    }
  };

  return (
    <label className="wall-coordinate">
      <span>{label}</span>

      <div>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={editing ? draft : formatted}
          onFocus={() => {
            setDraft(formatted);
            setEditing(true);
          }}
          onChange={(event) => {
            setDraft(event.target.value);
            setEditing(true);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
        />

        <em>{unit}</em>
      </div>
    </label>
  );
}

/* =========================================
   WALL PROPERTIES
========================================= */

export function WallProperties({ wall, walls }: { wall: Wall; walls: Wall[] }) {
  /* =======================================
     STORE
  ======================================= */

  const updateWall = usePlanStore((state) => state.updateWall);

  const updateWallFace = usePlanStore((state) => state.updateWallFace);

  const setMetrics = usePlanStore((state) => state.setWallMetrics);

  const settings = usePlanStore((state) => state.wallSettings);

  const updateSettings = usePlanStore((state) => state.updateWallSettings);

  /* =======================================
     LOCAL STATE
  ======================================= */

  const [tab, setTab] = useState<WallTab>("geometry");

  const [face, setFace] = useState<WallFace>("front");

  const [fixed, setFixed] = useState<FixedEndpoint>("start");

  const [error, setError] = useState("");

  /* =======================================
     GEOMETRY
  ======================================= */

  const length = calculateWallLength(wall);

  const angle = calculateWallAngle(wall);

  const relative = relativeWallAngle(wall, walls);

  const area = length * wall.height;

  const volume = length * wall.height * wall.thickness;

  /* =======================================
     MATERIAL
  ======================================= */

  const baseProfile = wallMaterialProfile(wall);

  const defaultSurface: WallSurfaceMaterial = {
    color: wall.color,
    material: wall.material,
    finish: "Fosco",
    roughness: baseProfile.roughness,
    scale: 1,
    rotation: 0,
    groutColor: "#D8D2C8",
    groutWidth: 0.002,
  };

  const currentSurface =
    wall.faceMaterials?.[face === "back" ? "back" : "front"] ?? defaultSurface;

  /* =======================================
     UPDATE FUNCTIONS
  ======================================= */

  const setPoint = (endpoint: "start" | "end", patch: Partial<Point>) => {
    updateWall(wall.id, {
      [endpoint]: {
        ...wall[endpoint],
        ...patch,
      },
    });
  };

  const setDimension = (key: "height" | "thickness", value: number) => {
    if (!Number.isFinite(value) || value <= 0) {
      setError("Informe uma dimensão válida.");
      return;
    }

    const candidate = {
      ...wall,
      [key]: value,
    };

    // O store é responsável pela persistência.
    // A validação completa das aberturas deve
    // continuar centralizada nas ações do store.

    if (
      !Number.isFinite(candidate.height) ||
      !Number.isFinite(candidate.thickness)
    ) {
      setError("Dimensões inválidas.");
      return;
    }

    setError("");

    updateWall(wall.id, {
      [key]: value,
    });
  };

  const updateSurface = (patch: Partial<WallSurfaceMaterial>) => {
    const applyFace = (target: "front" | "back") => {
      const previous = wall.faceMaterials?.[target] ?? defaultSurface;

      updateWallFace(wall.id, target, {
        ...previous,
        ...patch,
      });
    };

    if (face === "both") {
      applyFace("front");
      applyFace("back");
      return;
    }

    applyFace(face);
  };

  const applyPreset = (preset: (typeof WALL_FINISHES)[number]) => {
    const profile = wallMaterialProfile({
      ...wall,
      color: preset.color,
      material: preset.material,
    });

    const finish = /acetinad/i.test(preset.material)
      ? "Acetinado"
      : /polid|brilho/i.test(preset.material)
        ? "Brilhante"
        : "Fosco";

    updateSurface({
      color: preset.color,
      material: preset.material,
      roughness: profile.roughness,
      finish,
    });
  };

  /* =======================================
     RENDER
  ======================================= */

  return (
    <div className="wall-geometry-properties" style={panelStyle}>
      {/* TABS */}

      <div style={tabsStyle}>
        <button
          type="button"
          style={tabStyle(tab === "geometry")}
          onClick={() => setTab("geometry")}
        >
          Geometria
        </button>

        <button
          type="button"
          style={tabStyle(tab === "finish")}
          onClick={() => setTab("finish")}
        >
          Acabamento
        </button>
      </div>

      {/* =================================
          GEOMETRY
      ================================= */}

      {tab === "geometry" && (
        <>
          <section style={sectionStyle}>
            <div className="wall-section-title">
              <small>GEOMETRIA</small>

              <label>
                Extremidade fixa
                <select
                  value={fixed}
                  onChange={(event) =>
                    setFixed(event.target.value as FixedEndpoint)
                  }
                >
                  <option value="start">Início</option>

                  <option value="end">Final</option>
                </select>
              </label>
            </div>

            <WallLengthEditor
              value={length}
              onChange={(value) =>
                setMetrics(wall.id, value, angle, fixed, settings.connectedMode)
              }
            />

            <WallAngleEditor
              value={angle}
              onChange={(value) =>
                setMetrics(
                  wall.id,
                  length,
                  value,
                  fixed,
                  settings.connectedMode,
                )
              }
            />

            <div className="wall-relative">
              Ângulo relativo à parede conectada
              <b>{relative.toFixed(1)}°</b>
            </div>

            <div className="wall-coordinate-grid">
              <CoordinateField
                label="Início X"
                value={wall.start.x}
                onCommit={(x) => setPoint("start", { x })}
              />

              <CoordinateField
                label="Início Y"
                value={wall.start.y}
                onCommit={(y) => setPoint("start", { y })}
              />

              <CoordinateField
                label="Final X"
                value={wall.end.x}
                onCommit={(x) => setPoint("end", { x })}
              />

              <CoordinateField
                label="Final Y"
                value={wall.end.y}
                onCommit={(y) => setPoint("end", { y })}
              />
            </div>
          </section>

          {/* DIMENSIONS */}

          <section style={sectionStyle}>
            <small style={titleStyle}>DIMENSÕES CONSTRUTIVAS</small>

            <div className="wall-coordinate-grid">
              <CoordinateField
                label="Altura"
                value={wall.height}
                min={0.12}
                step={0.05}
                onCommit={(value) => setDimension("height", value)}
              />

              <CoordinateField
                label="Espessura"
                value={wall.thickness}
                min={0.02}
                step={0.01}
                onCommit={(value) => setDimension("thickness", value)}
              />
            </div>

            <label className="select-field">
              <span>Material construtivo</span>

              <select
                value={wall.material ?? "Alvenaria"}
                onChange={(event) =>
                  updateWall(wall.id, {
                    material: event.target.value,
                  })
                }
              >
                {Array.from(
                  new Set([
                    ...CONSTRUCTION_MATERIALS,
                    wall.material ?? "Alvenaria",
                  ]),
                ).map((material) => (
                  <option key={material} value={material}>
                    {material}
                  </option>
                ))}
              </select>
            </label>

            {error && <small style={{ color: "#DC2626" }}>{error}</small>}
          </section>

          {/* QUANTITIES */}

          <section style={sectionStyle}>
            <small style={titleStyle}>QUANTITATIVOS</small>

            <div className="wall-summary">
              <span>
                Comprimento
                <b>{length.toFixed(2)} m</b>
              </span>

              <span>
                Área bruta (uma face)
                <b>{area.toFixed(2)} m²</b>
              </span>

              <span>
                Área bruta (duas faces)
                <b>{(area * 2).toFixed(2)} m²</b>
              </span>

              <span>
                Volume bruto
                <b>{volume.toFixed(3)} m³</b>
              </span>
            </div>

            <small
              style={{
                fontSize: 10,
                color: "#84918A",
              }}
            >
              Valores sem descontar portas, janelas ou sobreposições entre
              paredes.
            </small>
          </section>

          {/* SNAP SETTINGS */}

          <section style={sectionStyle}>
            <small style={titleStyle}>PRECISÃO E ALINHAMENTO</small>

            <div className="wall-snap-settings">
              <label>
                <input
                  type="checkbox"
                  checked={settings.snapEnabled}
                  onChange={(event) =>
                    updateSettings({
                      snapEnabled: event.target.checked,
                    })
                  }
                />
                Alinhamento automático
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={settings.connectedMode}
                  onChange={(event) =>
                    updateSettings({
                      connectedMode: event.target.checked,
                    })
                  }
                />
                Editar paredes conectadas
              </label>

              <div>
                <label>
                  Ângulo
                  <select
                    value={settings.angleIncrement}
                    onChange={(event) =>
                      updateSettings({
                        angleIncrement: +event.target.value as
                          | 1
                          | 5
                          | 15
                          | 30
                          | 45
                          | 90,
                      })
                    }
                  >
                    {[1, 5, 15, 30, 45, 90].map((value) => (
                      <option key={value} value={value}>
                        {value}°
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Comprimento
                  <select
                    value={settings.lengthIncrement}
                    onChange={(event) =>
                      updateSettings({
                        lengthIncrement: +event.target.value as
                          | 0.01
                          | 0.05
                          | 0.1
                          | 0.25
                          | 0.5,
                      })
                    }
                  >
                    <option value=".01">1 cm</option>
                    <option value=".05">5 cm</option>
                    <option value=".1">10 cm</option>
                    <option value=".25">25 cm</option>
                    <option value=".5">50 cm</option>
                  </select>
                </label>
              </div>
            </div>
          </section>
        </>
      )}

      {/* =================================
          FINISH
      ================================= */}

      {tab === "finish" && (
        <>
          <section style={sectionStyle}>
            <small style={titleStyle}>SUPERFÍCIE DA PAREDE</small>

            <div style={tabsStyle}>
              {[
                { value: "front", label: "Frente" },
                { value: "back", label: "Verso" },
                { value: "both", label: "Ambas" },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  style={tabStyle(face === item.value)}
                  onClick={() => setFace(item.value as WallFace)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* MATERIAL PREVIEW */}

            <div
              style={{
                height: 110,
                borderRadius: 8,
                overflow: "hidden",
                border: "1px solid #DCE2DE",
                position: "relative",
                backgroundColor: currentSurface.color,
                boxShadow: "inset 0 1px 12px rgba(0,0,0,0.06)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 10,
                  background: "#F8F7F2",
                  borderTop: "1px solid #D4D6D0",
                }}
              />
            </div>

            <div
              style={{
                fontSize: 12,
                color: "#55665D",
              }}
            >
              {currentSurface.material}
            </div>

            {face === "both" && (
              <small>As alterações serão aplicadas nas duas faces.</small>
            )}
          </section>

          {/* PRESET MATERIALS */}

          <section style={sectionStyle}>
            <small style={titleStyle}>MATERIAIS E REVESTIMENTOS</small>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 8,
                maxHeight: 300,
                overflowY: "auto",
              }}
            >
              {WALL_FINISHES.map((preset) => {
                const selected =
                  currentSurface.color === preset.color &&
                  currentSurface.material === preset.material;

                return (
                  <button
                    key={preset.name}
                    type="button"
                    title={preset.name}
                    onClick={() => applyPreset(preset)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 5,
                      padding: 4,
                      borderRadius: 7,
                      border: selected
                        ? "2px solid #168B67"
                        : "1px solid #E1E6E3",
                      background: "#FFFFFF",
                      cursor: "pointer",
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: 46,
                        borderRadius: 4,
                        background: preset.color,
                        border: "1px solid rgba(0,0,0,0.05)",
                      }}
                    />

                    <span
                      style={{
                        fontSize: 10,
                        color: "#52625A",
                        lineHeight: 1.3,
                        textAlign: "center",
                      }}
                    >
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* CUSTOM COLOR */}

          <section style={sectionStyle}>
            <small style={titleStyle}>COR PERSONALIZADA</small>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <input
                type="color"
                value={currentSurface.color}
                onChange={(event) =>
                  updateSurface({
                    color: event.target.value,
                  })
                }
                style={{
                  width: 45,
                  height: 38,
                  padding: 3,
                  background: "#FFFFFF",
                  border: "1px solid #E1E6E3",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              />

              <span
                style={{
                  fontSize: 12,
                  fontFamily: "monospace",
                  color: "#55665D",
                }}
              >
                {currentSurface.color.toUpperCase()}
              </span>
            </div>
          </section>

          {/* PHYSICAL FINISH */}

          <section style={sectionStyle}>
            <small style={titleStyle}>ACABAMENTO DA SUPERFÍCIE</small>

            <div style={tabsStyle}>
              {[
                {
                  name: "Fosco",
                  roughness: 0.94,
                },
                {
                  name: "Acetinado",
                  roughness: 0.65,
                },
                {
                  name: "Brilhante",
                  roughness: 0.24,
                },
              ].map((item) => (
                <button
                  key={item.name}
                  type="button"
                  style={tabStyle(currentSurface.finish === item.name)}
                  onClick={() =>
                    updateSurface({
                      finish: item.name as WallSurfaceMaterial["finish"],
                      roughness: item.roughness,
                    })
                  }
                >
                  {item.name}
                </button>
              ))}
            </div>

            <label className="select-field">
              <span>Rugosidade: {currentSurface.roughness.toFixed(2)}</span>

              <input
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={currentSurface.roughness}
                onChange={(event) =>
                  updateSurface({
                    roughness: Number(event.target.value),
                  })
                }
                style={{
                  width: "100%",
                  accentColor: "#168B67",
                }}
              />
            </label>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 10,
                color: "#84918A",
              }}
            >
              <span>Brilhante</span>
              <span>Fosco</span>
            </div>
          </section>

          {/* TEXTURE SETTINGS */}

          <section style={sectionStyle}>
            <small style={titleStyle}>CONFIGURAÇÕES DO REVESTIMENTO</small>

            <div className="wall-coordinate-grid">
              <CoordinateField
                label="Escala"
                value={currentSurface.scale}
                min={0.1}
                max={10}
                step={0.1}
                unit="×"
                onCommit={(scale) => updateSurface({ scale })}
              />

              <CoordinateField
                label="Rotação"
                value={currentSurface.rotation}
                min={0}
                max={360}
                step={15}
                unit="°"
                onCommit={(rotation) => updateSurface({ rotation })}
              />

              <CoordinateField
                label="Rejunte"
                value={currentSurface.groutWidth * 1000}
                min={0}
                max={20}
                step={0.5}
                unit="mm"
                onCommit={(value) =>
                  updateSurface({
                    groutWidth: value / 1000,
                  })
                }
              />
            </div>

            <label className="select-field">
              <span>Cor do rejunte</span>

              <input
                type="color"
                value={currentSurface.groutColor}
                onChange={(event) =>
                  updateSurface({
                    groutColor: event.target.value,
                  })
                }
                style={{
                  width: "100%",
                  height: 36,
                  border: "1px solid #E1E6E3",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              />
            </label>

            <small
              style={{
                fontSize: 10,
                color: "#84918A",
              }}
            >
              Escala, rotação e rejunte serão visualizados após a integração das
              texturas PBR.
            </small>
          </section>

          {/* RESET */}

          <button
            type="button"
            onClick={() => updateSurface(defaultSurface)}
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1px solid #DCE4DF",
              borderRadius: 7,
              background: "#FFFFFF",
              color: "#52625A",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Restaurar acabamento padrão
          </button>
        </>
      )}
    </div>
  );
}
