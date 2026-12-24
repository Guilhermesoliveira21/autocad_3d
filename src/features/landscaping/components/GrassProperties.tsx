import type { FurnitureInstance } from "../../../types";
import { GRASS_SPECIES } from "../catalog/grassCatalog";
import { grassProperties } from "../utils/grassProperties";

type Props = { item: FurnitureInstance; onUpdate: (patch: Partial<FurnitureInstance>) => void; onReplace: (definitionId: string) => void };
const Range = ({ label, value, min, max, step, suffix = "", onChange }: { label: string; value: number; min: number; max: number; step: number; suffix?: string; onChange: (value: number) => void }) => <label className="landscape-range"><span>{label}<b>{value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}{suffix}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))}/></label>;

export function GrassProperties({ item, onUpdate, onReplace }: Props) {
  const p = grassProperties(item), custom = (key: string, value: string | number | boolean) => onUpdate({ customProperties: { ...item.customProperties, [key]: value } });
  const area = item.width * item.depth, materialArea = area * (1 + p.wastePercentage / 100), total = materialArea * p.pricePerSquareMeter + area * p.installationPerSquareMeter;
  return <section className="grass-properties">
    <h3 className="pro-property-heading">Paisagismo profissional</h3>
    <label className="select-field"><span>Espécie</span><select value={item.definitionId} onChange={event => onReplace(event.target.value)}>{GRASS_SPECIES.map(species => <option key={species.id} value={species.id}>{species.name}</option>)}</select></label>
    <div className="landscape-metrics"><span>Área líquida <b>{area.toFixed(2)} m²</b></span><span>Com desperdício <b>{materialArea.toFixed(2)} m²</b></span><span>Custo estimado <b>{total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</b></span></div>
    <details open><summary>Aparência</summary>
      <Range label="Densidade" value={p.density} min={0} max={1} step={.02} onChange={value => custom("density", value)}/><Range label="Altura das folhas" value={p.bladeHeight} min={.005} max={.5} step={.005} suffix=" m" onChange={value => custom("bladeHeight", value)}/><Range label="Largura das folhas" value={p.bladeWidth} min={.002} max={.04} step={.001} suffix=" m" onChange={value => custom("bladeWidth", value)}/><Range label="Irregularidade" value={p.irregularity} min={0} max={1} step={.02} onChange={value => custom("irregularity", value)}/><Range label="Variação de tonalidade" value={p.toneVariation} min={0} max={1} step={.02} onChange={value => custom("toneVariation", value)}/><Range label="Escala da textura" value={p.textureScale} min={.1} max={10} step={.1} onChange={value => custom("textureScale", value)}/><Range label="Rotação da textura" value={p.textureRotation} min={0} max={360} step={1} suffix="°" onChange={value => custom("textureRotation", value)}/><Range label="Vegetação seca" value={p.dryPercentage} min={0} max={100} step={1} suffix="%" onChange={value => custom("dryPercentage", value)}/><Range label="Solo visível" value={p.soilPercentage} min={0} max={100} step={1} suffix="%" onChange={value => custom("soilPercentage", value)}/>
    </details>
    <details><summary>Renderização e custos</summary>
      <label className="select-field"><span>Qualidade individual</span><select value={p.quality} onChange={event => custom("quality", event.target.value)}><option value="inherit">Herdar do projeto</option><option value="performance">Baixa</option><option value="balanced">Média</option><option value="high">Alta</option><option value="ultra">Ultra</option></select></label>
      <Range label="Intensidade do vento" value={p.windStrength} min={0} max={2} step={.05} onChange={value => custom("windStrength", value)}/><Range label="Desperdício" value={p.wastePercentage} min={0} max={50} step={.5} suffix="%" onChange={value => custom("wastePercentage", value)}/><Range label="Preço por m²" value={p.pricePerSquareMeter} min={0} max={500} step={1} suffix=" R$" onChange={value => custom("pricePerSquareMeter", value)}/><Range label="Instalação por m²" value={p.installationPerSquareMeter} min={0} max={500} step={1} suffix=" R$" onChange={value => custom("installationPerSquareMeter", value)}/>
      <div className="toggle-list">{[["wind","Movimento pelo vento",p.wind],["showBlades","Exibir folhas 3D",p.showBlades],["castShadow","Projetar sombras",p.castShadow],["receiveShadow","Receber sombras",p.receiveShadow],["naturalEdges","Bordas naturais",p.naturalEdges]].map(([key,label,checked]) => <label key={String(key)}><input type="checkbox" checked={Boolean(checked)} onChange={event => custom(String(key),event.target.checked)}/>{String(label)}</label>)}</div>
    </details>
  </section>;
}
