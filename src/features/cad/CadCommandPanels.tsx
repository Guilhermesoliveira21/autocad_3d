import type { OffsetSettings, OffsetState } from "../../types";

export type TrimMode = "quick" | "standard";
export type TrimSelection = "single" | "fence" | "crossing";
type TrimProps = {
  mode:TrimMode; selectingBoundaries:boolean; boundaryCount:number; extendEdges:boolean; eraseUncut:boolean;
  selection:TrimSelection; anchored:boolean; previewError:string; completed:number;
  onMode:(value:TrimMode)=>void; onEdges:(value:boolean)=>void; onEraseUncut:(value:boolean)=>void; onSelection:(value:TrimSelection)=>void;
  onBoundaries:()=>void; onConfirmBoundaries:()=>void; onUndo:()=>void; onFinish:()=>void; canUndo:boolean;
};
export function TrimControls(props:TrimProps){
  const {mode,selectingBoundaries,boundaryCount,extendEdges,eraseUncut,selection,anchored,previewError,completed,onMode,onEdges,onEraseUncut,onSelection,onBoundaries,onConfirmBoundaries,onUndo,onFinish,canUndo}=props;
  const hint=selectingBoundaries?"Selecione as paredes de limite na planta; confirme os limites.":selection==="single"?"Passe o cursor sobre o trecho a remover e clique. Segure Shift para estender.":anchored?"Clique no segundo ponto da seleção.":selection==="fence"?"Indique o primeiro ponto da linha de seleção.":"Indique o primeiro canto da região.";
  return <>
    <div className="cad-mode-tabs" role="group" aria-label="Modo de aparar"><button type="button" aria-pressed={mode==="quick"} onClick={()=>onMode("quick")}>Rápido</button><button type="button" aria-pressed={mode==="standard"} onClick={()=>onMode("standard")}>Por limites</button></div>
    <div className="cad-command-hint" role="status"><b>{selectingBoundaries?"1. Limites de corte":mode==="standard"?"2. Aparar trecho":"Aparar trecho"}</b><span>{hint}</span></div>
    {mode==="standard"&&<div className="cad-tools-row"><button type="button" onClick={selectingBoundaries?onConfirmBoundaries:onBoundaries}>{selectingBoundaries?boundaryCount?`Confirmar (${boundaryCount})`:"Usar todos os limites":"Redefinir limites"}</button></div>}
    {!selectingBoundaries&&<label>Seleção de trechos<select value={selection} onChange={e=>onSelection(e.target.value as TrimSelection)}><option value="single">Clique individual</option><option value="fence">Linha de seleção (Fence)</option><option value="crossing">Janela de cruzamento</option></select></label>}
    <label className="cad-check"><input type="checkbox" checked={extendEdges} onChange={e=>onEdges(e.target.checked)}/> Considerar prolongamento dos limites</label>
    {mode==="quick"&&<label className="cad-check"><input type="checkbox" checked={eraseUncut} onChange={e=>onEraseUncut(e.target.checked)}/> Excluir parede sem interseção (opcional)</label>}
    <div className="cad-legend"><span><i className="cut"/> Remover</span><span><i className="keep"/> Preservar / estender</span></div>
    {previewError&&<small className="cad-error" role="status">{previewError}</small>}
    {completed>0&&<small>{completed} operação(ões) concluída(s) nesta sessão.</small>}
    <div className="cad-tools-row"><button type="button" disabled={!canUndo} onClick={onUndo}>Desfazer</button><button className="cad-primary" type="button" onClick={onFinish}>{selectingBoundaries?"Concluir":"Concluir · Enter"}</button></div>
  </>;
}

type OffsetProps = {settings:OffsetSettings;state:OffsetState;distanceText:string;distanceValid:boolean;measuring:boolean;measureStarted:boolean;onMeasure:()=>void;onDistance:(value:string)=>void;onReference:(v:"center"|"face")=>void;onRepeat:(v:boolean)=>void;onCopyOpenings:(v:boolean)=>void;onOptions:(v:Pick<Partial<OffsetSettings>,"distanceMode"|"eraseSource"|"layerMode">)=>void;onNewSource:()=>void;onUndo:()=>void;onFinish:()=>void;canUndo:boolean;};
export function OffsetControls({settings,state,distanceText,distanceValid,measuring,measureStarted,onMeasure,onDistance,onReference,onRepeat,onCopyOpenings,onOptions,onNewSource,onUndo,onFinish,canUndo}:OffsetProps){
  const through=settings.distanceMode==="through";
  return <section className="cad-tools-panel offset-professional" aria-label="Comando Offset">
    <div className="cad-tools-head"><b>OFFSET · Paralelas</b><button type="button" onClick={onFinish}>Fechar</button></div>
    <div className="cad-mode-tabs" role="group" aria-label="Método de offset"><button type="button" aria-pressed={!through} onClick={()=>onOptions({distanceMode:"fixed"})}>Distância</button><button type="button" aria-pressed={through} onClick={()=>onOptions({distanceMode:"through"})}>Por ponto</button></div>
    {!through&&<><label>Distância (m)<input inputMode="decimal" value={distanceText} aria-invalid={!distanceValid} onChange={e=>onDistance(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.stopPropagation();e.currentTarget.blur()}}}/></label>
    <label>Medir distância<select value={settings.reference} onChange={e=>onReference(e.target.value as "center"|"face")}><option value="center">Entre eixos</option><option value="face">Vão livre entre faces</option></select></label></>}
    {!through&&<button type="button" aria-pressed={measuring} onClick={onMeasure}>{measuring?"Cancelar medição":"Medir distância na planta"}</button>}
    <div className="cad-command-hint" role="status"><b>{measuring?(measureStarted?"2. Segundo ponto":"1. Primeiro ponto"):state.step==="select-source"?"1. Selecione a origem":"2. Indique "+(through?"o ponto":"o lado")}</b><span>{measuring?"Indique dois pontos para definir a distância de offset.":!distanceValid?"Informe uma distância maior que zero.":state.step==="select-source"?"Clique sobre uma parede na planta.":through?"Mova o cursor para posicionar o eixo da nova parede. Clique para confirmar.":"A prévia mostra a parede paralela e sua distância. Clique no lado desejado."}</span></div>
    {state.preview&&<small className={state.preview.valid?"cad-measure":"cad-error"}>{state.preview.valid?`${state.preview.distance.toLocaleString("pt-BR",{maximumFractionDigits:6})} m · ${state.preview.side==="left"?"esquerda":"direita"}`:state.preview.error??"Posição inválida"}</small>}
    <label className="cad-check"><input type="checkbox" checked={settings.repeat} onChange={e=>onRepeat(e.target.checked)}/> Múltiplos consecutivos</label>
    <details><summary>Opções de cópia</summary><label>Camada de destino<select value={settings.layerMode??"source"} onChange={e=>onOptions({layerMode:e.target.value as "source"|"current"})}><option value="source">Mesma da origem</option><option value="current">Camada ativa</option></select></label>
      <label className="cad-check"><input type="checkbox" checked={settings.copyOpenings} disabled={settings.eraseSource} onChange={e=>onCopyOpenings(e.target.checked)}/> Copiar portas e janelas</label>
      <label className="cad-check"><input type="checkbox" checked={!!settings.eraseSource} onChange={e=>onOptions({eraseSource:e.target.checked})}/> Apagar parede de origem</label>
      {settings.eraseSource&&<small>Origens com elementos vinculados são protegidas.</small>}
    </details>
    {state.step==="select-side"&&<button type="button" onClick={onNewSource}>Selecionar outra parede</button>}
    <div className="cad-tools-row"><button type="button" disabled={!canUndo} onClick={onUndo}>Desfazer</button><button className="cad-primary" type="button" onClick={onFinish}>Concluir · Enter</button></div>
  </section>;
}
