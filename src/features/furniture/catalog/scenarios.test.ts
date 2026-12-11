import { describe, expect, it } from 'vitest';
import { scenariosCatalog } from './scenarios';
import { sceneParts } from './sceneGeometry';
import { getDefinition } from '../catalog';
describe('Cenários',()=>{
 it('registra 55 objetos sem IDs repetidos',()=>{expect(scenariosCatalog).toHaveLength(55);expect(new Set(scenariosCatalog.map(x=>x.id)).size).toBe(55);for(const x of scenariosCatalog)expect(getDefinition(x.id)).toEqual(x)});
 it('disponibiliza cinco subcategorias',()=>{expect(new Set(scenariosCatalog.map(x=>x.subcategory)).size).toBe(5)});
 it('gera geometria local válida sem modelos externos',()=>{for(const x of scenariosCatalog){expect(x.modelFormat).toBe('procedural');expect(x.placementType).toBe('floor');const parts=sceneParts(x.id,x.color,x.secondaryColor);expect(parts.length).toBeGreaterThan(0);for(const p of parts){expect([p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)).toBe(true);expect(Math.min(p.w,p.h,p.d)).toBeGreaterThan(0)}}});
});
