import { describe, it, expect } from 'vitest';
import type { Project, Wall } from '../../types';
import { syncAutoRooms } from './autoRooms';
import { shapeArea } from '../geometry/roomShape';
const wall=(id:string,x:number,y:number,X:number,Y:number):Wall=>({id,name:id,start:{x,y},end:{x:X,y:Y},thickness:.2,height:2.7,color:'#fff',material:'Alvenaria'});
const walls=[wall('a',0,0,4,0),wall('b',4,0,4,3),wall('c',4,3,0,3),wall('d',0,3,0,0)];
describe('automatic rooms',()=>{
 it('creates only closed rooms, subtracts wall thickness and preserves finish on split',()=>{
  let n=0;const uid=()=>String(++n);const p={walls:walls.slice(0,3),rooms:[]} as unknown as Project;
  expect(syncAutoRooms(p,uid).rooms).toHaveLength(0);
  const closed=syncAutoRooms({...p,walls},uid);expect(closed.rooms).toHaveLength(1);expect(shapeArea(closed.rooms[0])).toBeCloseTo(10.64);
  closed.rooms[0].floor='Madeira';const split=syncAutoRooms({...closed,walls:[...walls,wall('e',2,0,2,3)]},uid);
  expect(split.rooms).toHaveLength(2);expect(split.rooms.every(r=>r.floor==='Madeira')).toBe(true);expect(split.rooms.some(r=>r.id===closed.rooms[0].id)).toBe(true);
 });
});
