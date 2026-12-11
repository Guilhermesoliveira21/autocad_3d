/** Original, resolution-independent top-view vehicle artwork. Front points toward -Y. */
export const carIds = ['scene-hatch','scene-sedan','scene-suv','scene-pickup','scene-compact','scene-sport','scene-van','scene-wagon'] as const;
export function isDetailedCar(id:string):boolean { return carIds.some(value=>value===id); }
export function carProfile(id:string){
 const pickup=id==='scene-pickup',van=id==='scene-van',sport=id==='scene-sport',longRoof=['scene-suv','scene-wagon','scene-hatch','scene-compact'].includes(id);
 return {pickup,van,sport,front:van?50:sport?83:67,rear:pickup?154:van?216:longRoof?199:179,roofStart:van?78: sport?111:99,roofEnd:pickup?141:van?193:longRoof?174:153};
}
const caches=new Map<string,HTMLCanvasElement>();
export function drawDetailedCar(ctx:CanvasRenderingContext2D,id:string,color:string,w:number,d:number){
 const v=carProfile(id);const paint=/^#[0-9a-f]{6}$/i.test(color)?color:'#d5d9dc';
 ctx.save();ctx.translate(-w/2,-d/2);ctx.scale(w/120,d/250);
 ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor='transparent';
 const fill=(path:string,c:string|CanvasGradient,stroke?:string,lw=1)=>{const p=new Path2D(path);ctx.fillStyle=c;ctx.fill(p);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke(p);}};
 const line=(path:string,c:string,lw=1)=>{ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.stroke(new Path2D(path));};
 const grad=(x:number,y:number,x2:number,y2:number,stops:[number,string][])=>{const g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach(([p,c])=>g.addColorStop(p,c));return g;};
 const shade=(n:number)=>{const a=[1,3,5].map(i=>parseInt(paint.slice(i,i+2),16));return '#'+a.map(c=>Math.round(n>=0?c+(255-c)*n:c*(1+n)).toString(16).padStart(2,'0')).join('');};
 const body=`M60 5 C31 5 17 12 12 29 Q7 44 8 70 L8 182 Q7 220 19 235 Q31 245 60 245 Q89 245 101 235 Q113 220 112 182 L112 70 Q113 44 108 29 C103 12 89 5 60 5 Z`;
 // Soft contact shadow, tires and mirror housings.
 fill(body,'#29313622');
 for(const x of [6,104])for(const y of [42,190])fill(`M${x} ${y} h10 v29 h-10 Z`,'#21272b');
 for(const side of [-1,1]){ctx.save();ctx.translate(60,0);ctx.scale(side,1);fill('M47 78 Q56 71 59 76 L59 83 Q55 87 47 84Z',shade(-.2),'#50575b',.8);ctx.restore();}
 fill(body,grad(8,0,112,0,[[0,shade(-.36)],[.12,shade(.18)],[.28,shade(.42)],[.52,paint],[.82,shade(.10)],[1,shade(-.42)]]),'#566064',.8);
 fill('M17 32 Q30 11 60 11 Q90 11 103 32 L91 58 Q60 51 29 58 Z',grad(0,10,0,65,[[0,shade(-.12)],[.4,shade(.50)],[1,paint]]));
 line('M25 28 Q28 44 32 55 M95 28 Q92 44 88 55',shade(-.28),.75);
 const {front,rear,roofStart,roofEnd}=v;
 const glass=grad(23,front,96,rear,[[0,'#080f16'],[.34,'#263b49'],[.55,'#111d27'],[.78,'#344b5b'],[1,'#090f14']]);
 fill(`M27 ${front} Q60 ${front-9} 93 ${front} Q101 ${front+13} 100 ${rear-10} Q99 ${rear+4} 86 ${rear+7} L34 ${rear+7} Q21 ${rear+4} 20 ${rear-10} Q19 ${front+13} 27 ${front} Z`,glass,'#11191e',1.4);
 // Painted pillars and roof with panoramic glass panel.
 for(const side of [-1,1]){ctx.save();ctx.translate(60,0);ctx.scale(side,1);fill(`M32 ${front+5} L39 ${roofStart+1} L39 ${roofEnd} L31 ${rear+1} L27 ${rear-5} L31 ${roofEnd-1} L31 ${roofStart+7} L25 ${front+8} Z`,grad(23,0,40,0,[[0,shade(-.22)],[.6,shade(.48)],[1,paint]]));line(`M34 ${roofStart+16} L27 ${roofStart+16} M34 ${roofEnd-8} L28 ${roofEnd-8}`,'#141d22',1.7);ctx.restore();}
 fill(`M24 ${roofStart} Q60 ${roofStart-5} 96 ${roofStart} L94 ${roofEnd} Q60 ${roofEnd+4} 26 ${roofEnd} Z`,grad(23,0,97,0,[[0,shade(-.1)],[.16,shade(.52)],[.45,paint],[.8,shade(.15)],[1,shade(-.22)]]),'#556168',.55);
 const sunEnd=Math.max(roofStart+10,roofEnd-8);
 if(!v.pickup&&!v.van){fill(`M35 ${roofStart+8} Q60 ${roofStart+4} 85 ${roofStart+8} L84 ${sunEnd} Q60 ${sunEnd+2} 36 ${sunEnd} Z`,grad(30,roofStart,90,sunEnd,[[0,'#111d24'],[.48,'#344b5b'],[1,'#0c151c']]),'#17232b',.7);line(`M37 ${roofStart+10} L82 ${roofStart+7}`,'#b8d6e055',1.2);}
 line(`M30 ${front+3} Q60 ${front-4} 90 ${front+3}`,'#c9e4f080',1.5);
 fill(`M29 ${front+4} L44 ${roofStart-5} L55 ${roofStart-5} L39 ${front+3} Z`,'#effaff18');
 if(v.pickup){fill('M23 163 Q60 158 97 163 L97 226 Q60 233 23 226 Z',grad(23,0,97,0,[[0,'#273036'],[.5,'#586168'],[1,'#222a2f']]),shade(-.32));for(let x=31;x<97;x+=9)line(`M${x} 169 V224`,'#1d272d',.8);}else{line(`M21 ${rear+10} Q60 ${rear+18} 99 ${rear+10}`,shade(-.25),.9);}
 // Headlamps, grille, rear lamps, side panel seams and highlights.
 for(const side of [-1,1]){ctx.save();ctx.translate(60,0);ctx.scale(side,1);fill('M18 15 Q37 12 43 25 L39 34 Q27 29 18 22 Z',grad(18,15,43,34,[[0,'#f5ffff'],[.45,'#d6e6ed'],[1,'#677f90']]),'#65747d',.6);line('M20 18 Q34 17 40 26','#ffffff',1.8);fill('M21 230 Q37 234 43 225 L43 236 Q30 241 21 235 Z',grad(20,225,42,240,[[0,'#ffb8a9'],[.3,'#c92738'],[1,'#650f22']]),'#7e3038',.6);line('M23 233 L38 234','#ffdddd',1.1);line(`M49 96 L49 ${rear-8} M47 126 L42 126 M47 158 L42 158`,shade(-.32),.8);line('M48 45 L48 65 M49 187 L48 217','#ffffff70',1.5);ctx.restore();}
 fill('M43 7 Q60 5 77 7 L75 12 H45 Z','#303b40');fill('M45 239 H75 L73 242 H47 Z','#465057');
 ctx.restore();
}
export function vehicleCanvas(id:string,color:string):HTMLCanvasElement {
 const key=id+':'+color;const cached=caches.get(key);if(cached)return cached;
 const c=document.createElement('canvas');c.width=360;c.height=750;const ctx=c.getContext('2d');if(ctx){ctx.translate(c.width/2,c.height/2);drawDetailedCar(ctx,id,color,c.width,c.height);}
 caches.set(key,c);if(caches.size>64){const first=caches.keys().next().value;if(first!==undefined)caches.delete(first);}return c;
}
