import { Filter, Heart, Search, Sparkles, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { TemplateCard } from "@/features/templates/components/TemplateCard";
import { UseTemplateDialog } from "@/features/templates/components/UseTemplateDialog";
import {
  filterTemplates,
  useTemplates,
} from "@/features/templates/hooks/useTemplates";
import {
  TEMPLATE_CATEGORIES,
  type ArchitecturalStyle,
  type ProjectTemplate,
  type TemplateFilters,
} from "@/features/templates/types/template.types";
import "@/features/templates/templates.css";

const styles: ArchitecturalStyle[] = [
  "Moderno",
  "Minimalista",
  "Industrial",
  "Escandinavo",
  "Japandi",
  "Contemporâneo",
  "Rústico",
  "Clássico",
  "Luxuoso",
];
const initial: TemplateFilters = {
  query: "",
  category: "all",
  access: "all",
  furnished: "all",
  style: "all",
  bedrooms: "all",
  bathrooms: "all",
  floors: "all",
  minArea: 0,
  maxArea: 500,
  favoritesOnly: false,
  recentOnly: false,
  sort: "recent",
};

export default function TemplatesPage() {
  const api = useTemplates(),
    [filters, setFilters] = useState(initial),
    [selected, setSelected] = useState<ProjectTemplate | null>(null);
  const results = useMemo(
    () => filterTemplates(api.templates, filters, api.favorites, api.recent),
    [api.templates, api.favorites, api.recent, filters],
  );
  const featured = api.templates.filter((item) => item.featured).slice(0, 4);
  const update = <K extends keyof TemplateFilters>(
    key: K,
    value: TemplateFilters[K],
  ) => setFilters((current) => ({ ...current, [key]: value }));
  const card = (template: ProjectTemplate) => (
    <TemplateCard
      key={template.id}
      template={template}
      favorite={api.favorites.includes(template.id)}
      onFavorite={() => api.toggleFavorite(template.id)}
      onUse={() => setSelected(template)}
      onRename={
        template.personal
          ? () => {
              const name = window.prompt(
                "Novo nome do template",
                template.name,
              );
              if (name) api.renamePersonal(template.id, name);
            }
          : undefined
      }
      onDuplicate={
        template.personal ? () => api.duplicatePersonal(template.id) : undefined
      }
      onDelete={
        template.personal
          ? () =>
              window.confirm(`Excluir “${template.name}”?`) &&
              api.removePersonal(template.id)
          : undefined
      }
    />
  );
  return (
    <section className="dashboard-content templates-page">
      <div className="dashboard-title">
        <div>
          <span className="eyebrow">Biblioteca ArqPlan</span>
          <h1>Templates profissionais</h1>
          <p>
            Comece com uma planta real e edite cada parede, abertura, piso e
            móvel.
          </p>
        </div>
        <span className="template-count">{results.length} modelos</span>
      </div>
      <div className="template-toolbar">
        <div className="template-search">
          <Search />
          <input
            value={filters.query}
            onChange={(event) => update("query", event.target.value)}
            placeholder="Buscar studio, apartamento, casa..."
          />
        </div>
        <button
          className={
            filters.favoritesOnly ? "filter-toggle active" : "filter-toggle"
          }
          onClick={() => update("favoritesOnly", !filters.favoritesOnly)}
        >
          <Heart />
          Favoritos
        </button>
        <button
          className={
            filters.recentOnly ? "filter-toggle active" : "filter-toggle"
          }
          onClick={() => update("recentOnly", !filters.recentOnly)}
        >
          <Sparkles />
          Recentes
        </button>
      </div>
      {!filters.query &&
        filters.category === "all" &&
        !filters.favoritesOnly &&
        !filters.recentOnly && (
          <section className="featured-templates">
            <div className="template-section-title">
              <Star />
              <div>
                <h2>Em destaque</h2>
                <p>Modelos completos para iniciar rapidamente.</p>
              </div>
            </div>
            <div className="template-grid featured">{featured.map(card)}</div>
          </section>
        )}
      <div className="templates-layout">
        <aside className="template-filters">
          <h2>
            <Filter />
            Filtros
          </h2>
          <label>
            Categoria
            <select
              value={filters.category}
              onChange={(event) =>
                update(
                  "category",
                  event.target.value as TemplateFilters["category"],
                )
              }
            >
              <option value="all">Todas</option>
              {TEMPLATE_CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Estilo
            <select
              value={filters.style}
              onChange={(event) =>
                update("style", event.target.value as TemplateFilters["style"])
              }
            >
              <option value="all">Todos</option>
              {styles.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <div className="filter-row">
            <label>
              Área mínima
              <input
                type="number"
                min="0"
                value={filters.minArea}
                onChange={(event) =>
                  update("minArea", Number(event.target.value))
                }
              />
            </label>
            <label>
              Área máxima
              <input
                type="number"
                min="0"
                value={filters.maxArea}
                onChange={(event) =>
                  update("maxArea", Number(event.target.value))
                }
              />
            </label>
          </div>
          <div className="filter-row">
            <label>
              Dormitórios
              <select
                value={filters.bedrooms}
                onChange={(event) =>
                  update(
                    "bedrooms",
                    event.target.value === "all"
                      ? "all"
                      : Number(event.target.value),
                  )
                }
              >
                <option value="all">Todos</option>
                {[0, 1, 2, 3].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Banheiros
              <select
                value={filters.bathrooms}
                onChange={(event) =>
                  update(
                    "bathrooms",
                    event.target.value === "all"
                      ? "all"
                      : Number(event.target.value),
                  )
                }
              >
                <option value="all">Todos</option>
                {[1, 2, 3].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Acesso
            <select
              value={filters.access}
              onChange={(event) =>
                update(
                  "access",
                  event.target.value as TemplateFilters["access"],
                )
              }
            >
              <option value="all">Todos</option>
              <option value="free">Gratuito</option>
              <option value="premium">Premium</option>
              <option value="academic">Acadêmico</option>
              <option value="personal">Pessoal</option>
            </select>
          </label>
          <label>
            Mobiliário
            <select
              value={filters.furnished}
              onChange={(event) =>
                update(
                  "furnished",
                  event.target.value as TemplateFilters["furnished"],
                )
              }
            >
              <option value="all">Todos</option>
              <option value="yes">Com móveis</option>
              <option value="no">Sem móveis</option>
            </select>
          </label>
          <label>
            Ordenar
            <select
              value={filters.sort}
              onChange={(event) =>
                update("sort", event.target.value as TemplateFilters["sort"])
              }
            >
              <option value="recent">Mais recentes</option>
              <option value="used">Mais utilizados</option>
              <option value="area-asc">Menor área</option>
              <option value="area-desc">Maior área</option>
              <option value="name">Nome</option>
            </select>
          </label>
          <button onClick={() => setFilters(initial)}>Limpar filtros</button>
        </aside>
        <div>
          {results.length ? (
            <div className="template-grid">{results.map(card)}</div>
          ) : (
            <div className="empty-state">
              <Search />
              <h2>Nenhum template encontrado</h2>
              <p>Ajuste os filtros para ver outros modelos.</p>
            </div>
          )}
        </div>
      </div>
      {selected && (
        <UseTemplateDialog
          template={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
