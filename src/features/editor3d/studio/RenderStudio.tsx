import { useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrthographicCamera, PerspectiveCamera, Vector2 } from 'three';
import type { EffectComposer } from 'postprocessing';
import type { WallDisplayMode } from "../types";
import { LIGHTING_PRESETS, type VisualLightingPreset } from '../lightingPresets';

export type RenderRequest = { id: number; width: number; height: number; format: 'png' | 'jpeg' };
export type RenderResult = { id: number; message: string; error: boolean };
export function RenderCapture({ request, composer, onResult }: {request: RenderRequest | null; composer: RefObject<EffectComposer | null>; onResult: (result: RenderResult) => void}) {
  const {gl, camera, scene} = useThree();
  const handled = useRef(0);
  useFrame(() => {
    if (!request || request.id === handled.current) return;
    handled.current = request.id;
    const {width, height, format, id} = request;
    const size = gl.getSize(new Vector2());
    const pixelRatio = gl.getPixelRatio();
    const context = gl.getContext();
    const limit = Math.min(gl.capabilities.maxTextureSize, context.getParameter(context.MAX_RENDERBUFFER_SIZE));
    if (width > limit || height > limit) {onResult({id, message: 'Resolução acima do limite da GPU. Escolha uma resolução menor.', error: true}); return;}
    const originalAspect = camera instanceof PerspectiveCamera ? camera.aspect : null;
    const originalFrustum = camera instanceof OrthographicCamera ? [camera.left, camera.right] : null;
    try {
      if (camera instanceof PerspectiveCamera) {camera.aspect = width / height; camera.updateProjectionMatrix();}
      if (camera instanceof OrthographicCamera) {const mid = (camera.left + camera.right) / 2; const half = (camera.top - camera.bottom) * width / height / 2; camera.left = mid - half; camera.right = mid + half; camera.updateProjectionMatrix();}
      gl.setPixelRatio(1);
      gl.setSize(width, height, false);
      composer.current?.setSize(width, height, false);
      if (composer.current) composer.current.render(0); else gl.render(scene, camera);
      gl.domElement.toBlob(blob => {
        if (!blob) {onResult({id, message: 'Não foi possível gerar a imagem.', error: true}); return;}
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = `arqplan-render-${width}x${height}.${format === 'jpeg' ? 'jpg' : 'png'}`;
        a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 30000);
        onResult({id, message: `Imagem ${width} × ${height} exportada.`, error: false});
      }, `image/${format}`, 0.95);
    } catch (error) {onResult({id, message: error instanceof Error ? error.message : 'Falha ao renderizar.', error: true});}
    finally {
      if (camera instanceof PerspectiveCamera && originalAspect !== null) {camera.aspect = originalAspect; camera.updateProjectionMatrix();}
      if (camera instanceof OrthographicCamera && originalFrustum) {camera.left = originalFrustum[0]; camera.right = originalFrustum[1]; camera.updateProjectionMatrix();}
      gl.setPixelRatio(pixelRatio); gl.setSize(size.x, size.y, false); composer.current?.setSize(size.x, size.y, false);
    }
  }, 2);
  return null;
}

export function RenderStudioPanel({lighting, onLighting, exposure, onExposure, onClose, onExport, result, busy, cameraMode, onCameraMode, wallMode, onWallMode}: {
  lighting: VisualLightingPreset; onLighting: (value: VisualLightingPreset) => void;
  exposure: number; onExposure: (value: number) => void; onClose: () => void;
  onExport: (width: number, height: number, format: RenderRequest['format']) => void;
  result: RenderResult | null; busy: boolean; cameraMode: string; wallMode: WallDisplayMode; onWallMode: (value: WallDisplayMode)=>void; onCameraMode: (mode: 'perspective'|'isometric'|'walkthrough'|'top'|'front'|'side') => void;
}) {
  const [resolution, setResolution] = useState('1920');
  const [ratio, setRatio] = useState('16:9');
  const [format, setFormat] = useState<RenderRequest['format']>('png');
  const longSide = Number(resolution);
  const [rw,rh] = ratio.split(':').map(Number);
  const width = Math.round(longSide * rw / Math.max(rw,rh));
  const height = Math.round(longSide * rh / Math.max(rw,rh));
  useEffect(() => {const escape = (e:KeyboardEvent) => {if(e.key==='Escape' && !busy) onClose();}; window.addEventListener('keydown',escape); return()=>window.removeEventListener('keydown',escape);},[onClose,busy]);
  return <section className="render-studio-panel" aria-label="Render Studio">
    <header><div><small>ARQPLAN STUDIO</small><strong>Render Studio</strong></div><button onClick={onClose} disabled={busy} aria-label="Fechar Render Studio">×</button></header>
    <p>Enquadre o projeto com o mouse. A imagem será exportada sem os controles do editor.</p>
    <label>Câmera<select value={cameraMode} onChange={e=>onCameraMode(e.target.value as 'perspective'|'isometric'|'walkthrough'|'top'|'front'|'side')} disabled={busy}><option value="perspective">Perspectiva</option><option value="isometric">Isométrica</option><option value="walkthrough">Interior</option><option value="top">Superior</option><option value="front">Frontal</option><option value="side">Lateral</option></select></label>
    <label>Paredes<select value={wallMode} disabled={busy} onChange={e=>onWallMode(e.target.value as WallDisplayMode)}><option value="full">Completas</option><option value="low">Baixas</option><option value="cutaway">Corte automático</option><option value="open">Planta aberta</option></select></label>
    <label>Iluminação<select value={lighting} disabled={busy} onChange={e=>onLighting(e.target.value as VisualLightingPreset)}>{Object.entries(LIGHTING_PRESETS).map(([key,preset])=><option key={key} value={key}>{preset.label}</option>)}</select></label>
    <label>Intensidade da luz <span>{exposure.toFixed(1)}×</span><input type="range" min="0.4" max="2" step="0.1" value={exposure} disabled={busy} onChange={e=>onExposure(+e.target.value)}/></label>
    <label>Resolução<select value={resolution} onChange={e=>setResolution(e.target.value)} disabled={busy}><option value="1920">Full HD · 1920</option><option value="2560">2K · 2560</option><option value="3840">4K · 3840</option></select></label>
    <label>Proporção<select value={ratio} onChange={e=>setRatio(e.target.value)} disabled={busy}><option>16:9</option><option>4:3</option><option>1:1</option><option>9:16</option></select></label>
    <label>Formato<select value={format} onChange={e=>setFormat(e.target.value as RenderRequest['format'])} disabled={busy}><option value="png">PNG</option><option value="jpeg">JPEG</option></select></label>
    <small>{width} × {height} px · Qualidade Ultra</small>
    <button className="studio-primary" disabled={busy} onClick={()=>onExport(width,height,format)}>{busy?'Gerando imagem…':'Exportar render'}</button>
    {result&&<output role="status" className={result.error?'studio-error':''}>{result.message}</output>}
    <small>Renderização em tempo real. O enquadramento pode variar conforme a proporção da imagem.</small>
  </section>;
}
