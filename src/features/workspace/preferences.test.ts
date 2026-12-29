import { describe, expect, it } from 'vitest'
import { readWorkspacePreferences, PROFILES } from './preferences'
import { enableUxMetrics, recordUxClick, recordUxTool, startUxFlow, finishUxFlow, getUxMetrics, abandonUxFlows } from './uxMetrics'
describe('preferências de trabalho', () => {
  it('migra preferências antigas sem perder largura e favoritos', () => {
    expect(readWorkspacePreferences('{"left":300,"dark":true,"favorites":["wall"]}')).toMatchObject({ left:300, dark:true, favorites:['wall'], profile:'beginner', leftOpen:true, analytics:false })
  })
  it('valida limites, perfil e ferramentas', () => {
    expect(readWorkspacePreferences('{"left":-1,"right":999,"profile":"unknown","favorites":["secret","area","area"]}')).toMatchObject({left:200,right:480,profile:'beginner',favorites:['area']})
  })
  it.each(PROFILES)('preserva perfil $id e painéis recolhidos', profile => {
    expect(readWorkspacePreferences(JSON.stringify({profile:profile.id,leftOpen:false,rightOpen:false}))).toMatchObject({profile:profile.id,leftOpen:false,rightOpen:false})
  })
})
describe('métricas locais com consentimento', () => {
  it('não coleta sem consentimento e limpa ao revogar', () => {
    enableUxMetrics(false);recordUxClick();recordUxTool('wall')
    expect(getUxMetrics()).toMatchObject({clicks:0,tools:{}})
    enableUxMetrics(true);recordUxClick();enableUxMetrics(false)
    expect(getUxMetrics().clicks).toBe(0)
  })
  it('registra somente códigos permitidos e resultados agregados', () => {
    enableUxMetrics(true);recordUxTool('nome privado de cliente');recordUxTool('wall')
    startUxFlow('import');recordUxClick();finishUxFlow('import','failed')
    startUxFlow('export');abandonUxFlows()
    const result=getUxMetrics()
    expect(result.tools).toEqual({wall:1})
    expect(result.flows.map(f=>f.outcome)).toEqual(['failed','abandoned'])
    expect(result.errors).toBe(1)
    expect(JSON.stringify(result)).not.toContain('cliente')
    enableUxMetrics(false)
  })
})


it('preserva favoritos personalizados de cada perfil e rejeita dados extras', () => {
  expect(readWorkspacePreferences(JSON.stringify({profileFavorites:{architect:['wall','area'],joiner:['measure','private'],unknown:['wall']}})).profileFavorites).toEqual({architect:['wall','area'],joiner:['measure']})
})
