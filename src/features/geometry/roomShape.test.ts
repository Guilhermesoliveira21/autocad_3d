import { describe, expect, it } from 'vitest';
import { addShapeCut, shapeArea, shapeContains, shapePerimeter } from './roomShape';
const base={x:0,y:0,width:6,length:4};
const corner={...base,cutouts:addShapeCut(base,{x:4,y:0},{x:6,y:2})};
describe('Recortes ortogonais',()=>{
 it('preserva retângulos antigos',()=>expect(shapeArea(base)).toBe(24));
 it('recorta canto em L e recalcula o contorno',()=>{expect(shapeArea(corner)).toBe(20);expect(shapePerimeter(corner)).toBe(20);expect(shapeContains(corner,{x:5,y:1})).toBe(false);});
 it('recorta vazio interno',()=>{const room={...base,cutouts:addShapeCut(base,{x:2,y:1},{x:3,y:2})};expect(shapeArea(room)).toBe(23);expect(shapePerimeter(room)).toBe(24);});
 it('não desconta duas vezes áreas sobrepostas',()=>expect(shapeArea({...corner,cutouts:addShapeCut(corner,{x:3,y:0},{x:5,y:2})})).toBe(18));
 it('rejeita recorte que separa o cômodo',()=>expect(()=>addShapeCut(base,{x:2,y:0},{x:3,y:4})).toThrow());
 it('rejeita recorte total',()=>expect(()=>addShapeCut(base,{x:0,y:0},{x:6,y:4})).toThrow());
 it('mantém recortes em mudanças de posição e escala',()=>expect(shapeArea({...corner,x:10,width:12})).toBe(40));
 it('desconta vãos de escada sem repetir áreas',()=>expect(shapeArea(corner,[{x:0,y:0,width:1,length:1}])).toBe(19));
});
