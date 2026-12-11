// Local normalized geometry: x/z centered, y measured from ground.
export type ScenePart={x:number;y:number;z:number;w:number;h:number;d:number;color:string;round:boolean};
export function sceneParts(id:string,color:string,secondary:string):ScenePart[]{
 const a:ScenePart[]=[]; const p=(x:number,y:number,z:number,w:number,h:number,d:number,c=color,round=false)=>a.push({x,y,z,w,h,d,color:c,round});
 const has=(s:string)=>id.includes(s); const dark='#28343a',wood='#80654b',leaf='#416b36';
 if(['hatch','sedan','suv','pickup','compact','sport','van','wagon','moto','bike'].some(s=>has('scene-'+s))){
 const two=has('moto')||has('bike');
 if(two){for(const z of [-.35,.35])p(0,.22,z,.35,.44,.26,dark,true);p(0,.42,0,.35,.3,.65);p(0,.65,.05,.5,.12,.25,dark);p(0,.88,-.25,.95,.08,.12,secondary);p(0,.55,-.29,.12,.65,.12,secondary);}
 else{for(const x of [-.43,.43])for(const z of [-.32,.32])p(x,.19,z,.14,.38,.18,dark,true);p(0,.35,0,.86,.43,.97);const cabin=has('van')?.75:has('pickup')?.44:has('sedan')?.48:.57;p(0,.69,has('pickup')?-.17:0,.72,.48,cabin,dark,true);p(0,.91,has('pickup')?-.17:0,.60,.10,cabin*.58);for(const x of [-.31,.31]){p(x,.42,-.46,.17,.08,.05,'#f7ebcc');p(x,.42,.46,.17,.08,.05,'#bb3e39');p(x*1.48,.62,-.15,.08,.10,.10);}if(has('pickup'))p(0,.58,.28,.66,.08,.35,secondary);}
 }else if(has('grass')||has('deck')||has('sidewalk')||has('paver')||has('path')||has('driveway')||has('parking')){
 p(0,.35,0,1,.7,1);if(has('grass')){for(let i=0;i<64;i++){const x=((i*37)%67)/67*.94-.47,z=((i*23)%71)/71*.94-.47;p(x,.84,z,.035,.26,.045,i%3===0?secondary:'#90ad62',true);}}else if(has('driveway')){p(-.3,.85,0,.28,.3,1,'#d4d2ca');p(.3,.85,0,.28,.3,1,'#d4d2ca');}else if(has('parking')){for(const x of [-.46,.46])p(x,.9,0,.035,.2,1,'#ffffff');p(0,.9,.46,.94,.2,.035,'#ffffff');}else for(let i=0;i<8;i++)p(-.44+i*.125,.85,0,.009,.2,1,secondary);
 }else if(['tree','palm','shrub','hedge','flower','agave','planter'].some(has)){
 const tree=has('tree')||has('palm'); if(tree)p(0,.35,0,.13,.7,.13,wood);if(has('planter')||has('flower'))p(0,.18,0,.98,.36,.95,wood);
 const count=has('hedge')?8:has('palm')?9:has('flower')?12:7;
 for(let i=0;i<count;i++){const angle=i*2.39996;const x=has('hedge')?(i/(count-1)-.5)*.75:Math.cos(angle)*.23;const z=Math.sin(angle)*.23;const y=tree?.72+(i%3)*.05:.58+(i%3)*.07;p(x,y,z,has('hedge')?.28:.42,tree?.36:.60,has('palm')?.38:.42,i%3===0?leaf:color,true);if(has('flower'))p(x,.89,z,.09,.12,.09,has('pink')?'#d76b9d':'#f0ca75',true);}
 }else if(has('rock'))p(0,.5,0,.95,1,.92,color,true);
 else if(has('pool')||has('spa')){const round=has('round');p(0,.42,0,1,.84,1,'#e1ded4',round);p(0,.85,0,.85,.18,.85,color,round);for(let i=0;i<3;i++)p(0,.95,-.28+i*.28,.60,.025,.014,'#b1e1e8');}
 else if(has('table')||has('chair')||has('bench')||has('lounger')){const table=has('table'),low=has('low'),seat=table?.91:low?.88:.48;for(const x of [-.36,.36])for(const z of [-.36,.36])p(x,seat/2,z,.09,seat,.09,secondary);p(0,seat,0,1,.12,1,color,has('round'));if(!table&&!low)p(0,.78,.43,.96,.44,.10,secondary);if(has('arm'))for(const x of [-.45,.45])p(x,.66,0,.1,.12,.85,secondary);}
 else if(has('pergola')||has('swing')){for(const x of [-.43,.43])for(const z of [-.43,.43])p(x,.48,z,.07,.96,.07,wood);for(let i=0;i<7;i++)p(-.45+i*.15,.96,0,.06,.08,1,wood);if(has('swing')){p(0,.32,0,.65,.06,.5);for(const x of [-.3,.3])p(x,.65,0,.02,.62,.02,dark);}}
 else if(has('umbrella')){p(0,.45,0,.05,.9,.05,wood);p(0,.88,0,1,.22,1,color,true);p(0,.03,0,.25,.06,.25,secondary,true);}
 else if(has('gate')||has('wall')){if(has('wall'))p(0,.5,0,1,1,1);else {for(let i=0;i<12;i++)p(-.46+i*.084,.5,0,.045,1,.7,secondary);for(const y of [.08,.92])p(0,y,0,1,.08,1);}}
 else if(has('grill')){p(0,.36,0,.75,.72,.8);p(0,.66,0,.9,.17,1,dark);for(let i=0;i<6;i++)p(-.36+i*.14,.77,0,.035,.04,.85,'#aab1b0');if(!has('mobile'))p(0,.88,.25,.55,.24,.45,secondary);}
 else if(has('shower')){p(0,.035,0,1,.07,1);p(0,.5,.38,.08,1,.08,secondary);p(0,.96,.13,.12,.04,.55,secondary);p(0,.93,-.1,.32,.06,.24,secondary,true);}
 else if(has('ramp')){for(let i=0;i<12;i++){const h=(i+1)/12;p(0,h/2,-.46+i/12,1,h,1/12);}}
 else p(0,.5,0,1,1,1);
 return a.sort((a,b)=>a.y+a.h/2-b.y-b.h/2);
}
