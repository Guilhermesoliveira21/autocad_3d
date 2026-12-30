import { beforeAll,expect,it } from "vitest";
const values=new Map<string,string>();
beforeAll(()=>Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)}}));
it("TRIM registra um único histórico e permite undo/redo",async()=>{
 const {usePlanStore,activeProject}=await import("../../store");
 const state=usePlanStore.getState();
 state.newProject();
 state.addWall({x:0,y:0},{x:10,y:0});state.addWall({x:3,y:-2},{x:3,y:2});state.addWall({x:7,y:-2},{x:7,y:2});
 const p=activeProject(usePlanStore.getState());const [main,...limits]=p.walls;state.setTool("cad");
 usePlanStore.setState({history:[],future:[]});
 expect(state.runTrim([{wallId:main.id,point:{x:5,y:0},boundaryIds:limits.map(w=>w.id)}])).toBe(true);
 expect(activeProject(usePlanStore.getState()).walls).toHaveLength(4);expect(usePlanStore.getState().history).toHaveLength(1);
 state.undo();expect(activeProject(usePlanStore.getState()).walls).toHaveLength(3);
 state.redo();expect(activeProject(usePlanStore.getState()).walls).toHaveLength(4);
});
it("OFFSET em sequência mantém comando ativo, verifica duplicata e desfaz",async()=>{
 const {usePlanStore,activeProject}=await import("../../store");
 const state=usePlanStore.getState();state.newProject();state.addWall({x:0,y:0},{x:4,y:0});
 const origin=activeProject(usePlanStore.getState()).walls[0];state.setTool("offset");state.setOffsetDistance(1);state.setOffsetRepeat(false);
 state.setOffsetOptions({distanceMode:"fixed",eraseSource:false,layerMode:"source"});usePlanStore.setState({history:[],future:[]});
 expect(state.setOffsetSource(origin.id)).toBe(true);state.setOffsetPreview({x:2,y:2});
 expect(usePlanStore.getState().offsetState.preview?.valid).toBe(true);expect(state.confirmOffset({x:2,y:2})).toBe(true);
 expect(usePlanStore.getState().tool).toBe("offset");expect(usePlanStore.getState().offsetState.step).toBe("select-source");
 state.setOffsetSource(origin.id);state.setOffsetPreview({x:2,y:2});
 expect(usePlanStore.getState().offsetState.preview?.valid).toBe(false);expect(state.confirmOffset({x:2,y:2})).toBe(false);
 expect(activeProject(usePlanStore.getState()).walls).toHaveLength(2);expect(usePlanStore.getState().history).toHaveLength(1);
 state.undo();expect(activeProject(usePlanStore.getState()).walls).toHaveLength(1);
});

it("TRIM recalcula o ambiente fechado e undo restaura seus limites",async()=>{
 const {usePlanStore,activeProject}=await import("../../store");
 const state=usePlanStore.getState();state.newProject();
 state.addWall({x:-2,y:0},{x:6,y:0});state.addWall({x:0,y:0},{x:0,y:4});
 state.addWall({x:0,y:4},{x:4,y:4});state.addWall({x:4,y:4},{x:4,y:0});
 const project=()=>activeProject(usePlanStore.getState());
 expect(project().rooms.filter(r=>r.source==="walls")).toHaveLength(1);
 const [main,...limits]=project().walls;state.setTool("cad");
 expect(state.runTrim([{wallId:main.id,point:{x:-1,y:0},boundaryIds:limits.map(w=>w.id)}])).toBe(true);
 expect(project().rooms.filter(r=>r.source==="walls")).toHaveLength(1);
 expect(state.runTrim([{wallId:main.id,point:{x:2,y:0},boundaryIds:limits.map(w=>w.id)}])).toBe(true);
 expect(project().rooms.filter(r=>r.source==="walls")).toHaveLength(0);
 state.undo();expect(project().rooms.filter(r=>r.source==="walls")).toHaveLength(1);
});
it("OFFSET múltiplo usa a última cópia como origem",async()=>{
 const {usePlanStore,activeProject}=await import("../../store");
 const state=usePlanStore.getState();state.newProject();state.addWall({x:0,y:0},{x:5,y:0});
 const project=()=>activeProject(usePlanStore.getState());
 state.setTool("offset");state.setOffsetOptions({distanceMode:"fixed",eraseSource:false,layerMode:"source"});
 state.setOffsetDistance(1);state.setOffsetRepeat(true);
 expect(state.setOffsetSource(project().walls[0].id)).toBe(true);
 expect(state.confirmOffset({x:2,y:3})).toBe(true);
 expect(usePlanStore.getState().offsetState.sourceWallId).toBe(project().walls[1].id);
 expect(state.confirmOffset({x:2,y:3})).toBe(true);
 expect(project().walls.map(w=>w.start.y)).toEqual([0,1,2]);
 state.undo();expect(project().walls).toHaveLength(2);
});
