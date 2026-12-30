import { describe, expect, it } from "vitest";
import type { Project, Wall, WallOpening } from "../../types";
import { createDefaultLayers } from "../layers/layerModel";
import { planOrthoWallEdit, planOrthoWallEndpoint, planOrthoWallTranslation, hasOrthoDrift } from "./orthoMovement";
import { translateWall, replaceWallEndpoint } from "./wallGeometry";

const wall = (id: string, x: number, y: number, X: number, Y: number): Wall => ({
  id, name: id, start: { x, y }, end: { x: X, y: Y }, thickness: .15, height: 2.7, color: "#ddd", material: "Alvenaria",
});
const project = (walls: Wall[]): Project => ({
  id: "test", name: "Dois ambientes", createdAt: "", updatedAt: "", walls, rooms: [], furniture: [],
  openings: [], measurements: [], electricalPoints: [], electricalCircuits: [], electricalPaths: [], layers: createDefaultLayers(),
});
const byId = (p: Project, id: string) => p.walls.find(w => w.id === id)!;
const layout = () => project([
  wall("top", 0, 0, 10, 0),
  wall("left", 0, 0, 0, 4),
  wall("divider", 3, 0, 3, 4),
  wall("right", 10, 0, 10, 4),
  wall("bottom", 0, 4, 10, 4),
  wall("unrelated", 0, 9, 10, 9),
]);

describe("ORTHO — movimentação conectada", () => {
  it("reproduz a imagem: subir a ponta direita da parede inferior mantém toda a base horizontal", () => {
    const original = layout();
    const result = planOrthoWallEndpoint(original, "right", "end", { x: 10.1, y: 3 }, true);
    expect(result.error).toBeUndefined();
    const p = result.project;
    expect(byId(p, "bottom").start).toEqual({ x: 0, y: 3 });
    expect(byId(p, "bottom").end).toEqual({ x: 10, y: 3 });
    expect(byId(p, "left").end.y).toBe(3);
    expect(byId(p, "divider").end.y).toBe(3);
    expect(byId(p, "right").end.y).toBe(3);
    expect(byId(p, "top")).toBe(byId(original, "top"));
    expect(byId(p, "unrelated")).toBe(byId(original, "unrelated"));
    expect(byId(original, "bottom").end.y).toBe(4);
  });
  it("ORTHO OFF preserva o mesmo movimento livre diagonal", () => {
    const original = layout();
    const free = replaceWallEndpoint(original, "right", "end", { x: 10, y: 3 }, true);
    expect(byId(free, "bottom").start.y).toBe(4);
    expect(byId(free, "bottom").end.y).toBe(3);
    expect(hasOrthoDrift(original, free)).toBe(true);
  });
  it("arrasta a parede inteira no eixo dominante e acompanha junções T", () => {
    const result = planOrthoWallTranslation(layout(), "bottom", .35, -1, true);
    expect(result.error).toBeUndefined();
    expect(byId(result.project, "bottom").start).toEqual({ x: 0, y: 3 });
    expect(byId(result.project, "divider").end).toEqual({ x: 3, y: 3 });
    expect(byId(result.project, "left").end).toEqual({ x: 0, y: 3 });
    expect(byId(result.project, "right").end).toEqual({ x: 10, y: 3 });
  });
  it("propaga através de segmentos colineares unidos em T nos dois sentidos", () => {
    const p = layout();
    p.walls = p.walls.filter(w => w.id !== "bottom").concat(wall("bottomA", 3, 4, 0, 4), wall("bottomB", 10, 4, 3, 4));
    const result = planOrthoWallTranslation(p, "bottomB", 0, -1.5, true);
    expect(result.error).toBeUndefined();
    expect(byId(result.project, "bottomA").start.y).toBe(2.5);
    expect(byId(result.project, "bottomA").end.y).toBe(2.5);
    expect(byId(result.project, "divider").end.y).toBe(2.5);
    expect(byId(result.project, "left").end.y).toBe(2.5);
  });
  it("redimensiona horizontalmente sem inclinar paredes verticais", () => {
    const result = planOrthoWallEndpoint(layout(), "top", "end", { x: 8, y: .1 }, true);
    expect(result.error).toBeUndefined();
    expect(byId(result.project, "right").start.x).toBe(8);
    expect(byId(result.project, "right").end.x).toBe(8);
    expect(byId(result.project, "bottom").end.x).toBe(8);
    expect(byId(result.project, "divider").start.x).toBe(3);
  });
  it("arraste OFF mantém as conexões livres e permite inclinar vizinhas", () => {
    const original = layout();
    const result = translateWall(original, "right", 1, -1, true);
    expect(byId(result, "top").end).toEqual({ x: 11, y: -1 });
    expect(byId(result, "top").start).toEqual({ x: 0, y: 0 });
  });
  it("respeita o modo desconectado e não altera entidades não ligadas", () => {
    const p = layout();
    const result = planOrthoWallEndpoint(p, "bottom", "end", { x: 10, y: 2 }, false);
    expect(byId(result.project, "bottom").start.y).toBe(2);
    expect(byId(result.project, "right")).toBe(byId(p, "right"));
  });
  it("não modifica uma camada bloqueada nem aplica movimento parcial", () => {
    const p = layout();
    byId(p, "divider").layerId = "structure";
    p.layers!.find(l => l.id === "structure")!.locked = true;
    const result = planOrthoWallEndpoint(p, "right", "end", { x: 10, y: 3 }, true);
    expect(result.error).toMatch(/bloqueada/);
    expect(result.project).toBe(p);
  });
  it("bloqueia comprimentos insuficientes e inversão das paredes", () => {
    const p = layout();
    expect(planOrthoWallTranslation(p, "bottom", 0, -3.95, true).error).toMatch(/10 cm/);
    expect(planOrthoWallTranslation(p, "bottom", 0, -5, true).error).toMatch(/inverter/);
  });
  it("não perde uma conexão T quando o host se move para fora do alcance do ramo", () => {
    const p = layout();
    expect(planOrthoWallTranslation(p, "bottom", 8, 0, true).error).toMatch(/junção em T/);
  });
  it("bloqueia redimensionamento incompatível com uma abertura", () => {
    const p = layout();
    const opening: WallOpening = {
      id: "door", name: "Porta", definitionId: "door", wallId: "divider", kind: "door",
      openingType: "swing", openingSide: "left", openingDirection: "inside", openAngle: 90,
      offset: .5, width: 1, height: 2.1, depth: .15, sillHeight: 0, material: "Madeira",
      model: "Giro", price: 0, color: "#ddd", leaves: 1, notes: "",
    };
    p.openings = [opening];
    const result = planOrthoWallTranslation(p, "bottom", 0, -3.2, true);
    expect(result.error).toMatch(/porta|abertura/);
    expect(result.project).toBe(p);
  });
  it("entrada numérica aumenta o comprimento sem deformar a parede perpendicular", () => {
    const p = layout();
    const result = planOrthoWallEdit(p, "right", { start: { x: 10, y: 0 }, end: { x: 10, y: 5 } }, true, true);
    expect(result.error).toBeUndefined();
    expect(byId(result.project, "bottom").start.y).toBe(5);
    expect(byId(result.project, "divider").end.y).toBe(5);
  });
});
