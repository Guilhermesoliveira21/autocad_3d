import { beforeAll, expect, it } from "vitest";

const values = new Map<string,string>();
beforeAll(() => Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => values.set(key, value),
  removeItem: (key: string) => values.delete(key),
}}));

async function setup() {
  const { usePlanStore, activeProject } = await import("../../store");
  const store = usePlanStore.getState();
  store.cancelInteraction();
  store.newProject();
  store.updateWallSettings({ ortho: true, connectedMode: true });
  store.addWall({ x: 0, y: 0 }, { x: 10, y: 0 });
  store.addWall({ x: 0, y: 0 }, { x: 0, y: 4 });
  store.addWall({ x: 3, y: 0 }, { x: 3, y: 4 });
  store.addWall({ x: 10, y: 0 }, { x: 10, y: 4 });
  store.addWall({ x: 0, y: 4 }, { x: 10, y: 4 });
  const project = () => activeProject(usePlanStore.getState());
  const [top,left,divider,right,bottom] = project().walls.map(w=>w.id);
  const wall = (id:string) => project().walls.find(w=>w.id===id)!;
  usePlanStore.setState({ history: [], future: [] });
  return { store, usePlanStore, project, wall, top, left, divider, right, bottom };
}
it("grip ON: preview, commit, dois cômodos, histórico único e undo/redo", async () => {
  const {store,usePlanStore,project,wall,right,bottom,divider} = await setup();
  const before = project().rooms.filter(r=>r.source==="walls");
  expect(before).toHaveLength(2);
  store.beginInteraction();
  store.previewWallEndpoint(right,"end",{x:10.2,y:3.5},true);
  store.previewWallEndpoint(right,"end",{x:10.2,y:3},true);
  expect(wall(bottom).start.y).toBe(3);
  expect(wall(bottom).end.y).toBe(3);
  expect(wall(divider).end.y).toBe(3);
  store.commitInteraction();
  const after = project().rooms.filter(r=>r.source==="walls");
  expect(after).toHaveLength(2);
  // Automatic rooms are measured between internal wall faces, not axes.
  for (const r of after) expect(r.length).toBeCloseTo(before.find(old=>old.id===r.id)!.length-1);
  expect(usePlanStore.getState().history).toHaveLength(1);
  store.undo();
  expect(wall(bottom).end.y).toBe(4);
  store.redo();
  expect(wall(bottom).end.y).toBe(3);
});

it("arraste OFF permite inclinação; ON durante a mesma interação restaura o eixo original", async () => {
  const {store,wall,right,bottom} = await setup();
  store.beginInteraction();
  store.updateWallSettings({ortho:false});
  store.previewWallEndpoint(right,"end",{x:10,y:3},true);
  expect(wall(bottom).start.y).toBe(4);
  expect(wall(bottom).end.y).toBe(3);
  store.updateWallSettings({ortho:true});
  store.previewWallEndpoint(right,"end",{x:10,y:3},true);
  expect(wall(bottom).start.y).toBe(3);
  expect(wall(bottom).end.y).toBe(3);
  store.cancelInteraction();
  expect(wall(bottom).start.y).toBe(4);
  expect(wall(bottom).end.y).toBe(4);
});

it("arraste do corpo usa posição absoluta e não acumula nem deixa inclinação ao voltar", async () => {
  const {store,wall,bottom,divider} = await setup();
  store.beginInteraction();
  store.previewWallTranslate(bottom,.2,-.5,true);
  store.previewWallTranslate(bottom,.2,-1,true);
  expect(wall(bottom).start).toEqual({x:0,y:3});
  expect(wall(divider).end.y).toBe(3);
  store.previewWallTranslate(bottom,0,0,true);
  expect(wall(bottom).start).toEqual({x:0,y:4});
  expect(wall(divider).end.y).toBe(4);
  store.commitInteraction();
});

it("teclado, coordenada e comprimento numérico respeitam as conexões com ORTHO ON", async () => {
  const {store,wall,bottom,right,divider} = await setup();
  store.setSelected({type:"wall",id:bottom});
  store.moveSelected(0,-.5);
  expect(wall(divider).end.y).toBe(3.5);
  store.updateWall(right,{end:{x:10,y:3}});
  expect(wall(bottom).start.y).toBe(3);
  expect(wall(divider).end.y).toBe(3);
  expect(store.setWallMetrics(right,2.5,270,"start",true)).toBe(true);
  expect(wall(bottom).start.y).toBeCloseTo(2.5);
  expect(wall(divider).end.y).toBeCloseTo(2.5);
});

it("se uma prévia livre ficou diagonal, tentativa ON inválida restaura a planta de origem", async () => {
  const {store,wall,right,bottom} = await setup();
  store.beginInteraction();
  store.previewWallEndpoint(right,"end",{x:10,y:3},true,false);
  expect(wall(bottom).start.y).not.toBe(wall(bottom).end.y);
  store.previewWallEndpoint(right,"end",{x:10,y:0.02},true,true);
  expect(wall(bottom).start.y).toBe(4);
  expect(wall(bottom).end.y).toBe(4);
  store.cancelInteraction();
});
