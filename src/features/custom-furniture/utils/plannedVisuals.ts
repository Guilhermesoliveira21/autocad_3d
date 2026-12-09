export function plannedMaterialAppearance(material:string,color:string) {
  const value=material.toLowerCase()
  if(value.includes('vidro'))return {color:value.includes('fum')?'#536465':value.includes('fosco')?'#dce5e2':'#b9d8db',roughness:value.includes('fosco')?.42:.06,metalness:.04,transmission:value.includes('fosco')?.2:.72,opacity:value.includes('fosco')?.72:.5}
  if(value.includes('espelho'))return {color:'#b9cccf',roughness:.04,metalness:.92,transmission:0,opacity:1}
  if(value.includes('metal')||value.includes('aço')||value.includes('alum'))return {color,roughness:.25,metalness:.88,transmission:0,opacity:1}
  if(value.includes('laca brilhante'))return {color,roughness:.16,metalness:.02,transmission:0,opacity:1}
  if(value.includes('laca'))return {color,roughness:.48,metalness:0,transmission:0,opacity:1}
  if(value.includes('mármore')||value.includes('granito'))return {color,roughness:.28,metalness:0,transmission:0,opacity:1}
  if(/freij|carvalho|nogueira|madeira|amadeirado/.test(value))return {color,roughness:.58,metalness:0,transmission:0,opacity:1}
  return {color,roughness:.72,metalness:0,transmission:0,opacity:1}
}

export function plannedHandleVariant(type:string):'bar'|'loop'|'shell'|'knob'|'recessed'|'profile'|'none' {
  const value=type.toLowerCase()
  if(value.includes('sem')||value.includes('toque'))return 'none'
  if(value.includes('bot')||value.includes('ponto'))return 'knob'
  if(value.includes('concha'))return 'shell'
  if(value.includes('cava')||value.includes('embutido'))return 'recessed'
  if(value.includes('perfil'))return 'profile'
  if(value.includes('alça'))return 'loop'
  return 'bar'
}
