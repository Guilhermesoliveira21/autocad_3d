import { Eye, EyeOff, X } from "lucide-react";
import { usePlanStore } from "../../store";
export function DimensionSettingsPanel({ onClose }: { onClose: () => void }) {
  const settings = usePlanStore((s) => s.dimensionSettings),
    update = usePlanStore((s) => s.updateDimensionSettings);
  return (
    <div className="dimension-settings">
      <header>
        <div>
          <small>EXIBIÇÃO</small>
          <b>Medidas e cotas</b>
        </div>
        <button onClick={onClose}>
          <X />
        </button>
      </header>
      <button
        className="visibility"
        onClick={() => update({ visible: !settings.visible })}
      >
        {settings.visible ? <Eye /> : <EyeOff />}
        {settings.visible ? "Cotas visíveis" : "Cotas ocultas"}
      </button>
      <label>
        Exibir
        <select
          value={settings.scope}
          onChange={(e) =>
            update({ scope: e.target.value as "all" | "selected" })
          }
        >
          <option value="all">Todos os cômodos</option>
          <option value="selected">Somente selecionado</option>
        </select>
      </label>
      <label>
        Unidade
        <select
          value={settings.unit}
          onChange={(e) =>
            update({ unit: e.target.value as "m" | "cm" | "mm" })
          }
        >
          <option value="m">Metros</option>
          <option value="cm">Centímetros</option>
          <option value="mm">Milímetros</option>
        </select>
      </label>
      <div className="settings-row">
        <label>
          Casas
          <input
            type="number"
            min="0"
            max="3"
            value={settings.decimals}
            onChange={(e) => update({ decimals: +e.target.value })}
          />
        </label>
        <label>
          Fonte
          <input
            type="number"
            min="8"
            max="18"
            value={settings.fontSize}
            onChange={(e) => update({ fontSize: +e.target.value })}
          />
        </label>
      </div>
      <label>
        Distância das paredes
        <input
          type="range"
          min=".12"
          max=".8"
          step=".04"
          value={settings.offset}
          onChange={(e) => update({ offset: +e.target.value })}
        />
        <span>{Math.round(settings.offset * 100)} cm</span>
      </label>
      <div className="settings-row colors">
        <label>
          Linha
          <input
            type="color"
            value={settings.lineColor}
            onChange={(e) => update({ lineColor: e.target.value })}
          />
        </label>
        <label>
          Texto
          <input
            type="color"
            value={settings.textColor}
            onChange={(e) => update({ textColor: e.target.value })}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={settings.showArea}
          onChange={(e) => update({ showArea: e.target.checked })}
        />
        Mostrar área e perímetro
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={settings.show3D}
          onChange={(e) => update({ show3D: e.target.checked })}
        />
        Mostrar medidas no 3D
      </label>
    </div>
  );
}
