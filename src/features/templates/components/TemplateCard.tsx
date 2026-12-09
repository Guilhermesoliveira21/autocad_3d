import { memo, useMemo } from "react";

import {
  Copy,
  Eye,
  Heart,
  MoreHorizontal,
  Pencil,
  Ruler,
  Sparkles,
  Trash2,
  BedDouble,
  Bath,
  Car,
  Layers,
  Armchair,
  House,
} from "lucide-react";

import { Link } from "react-router-dom";

import { paths } from "@/app/router/paths";

import type { ProjectTemplate, TemplateAccess } from "../types/template.types";

import { calculateProjectStatistics } from "../services/template.service";

import { TemplatePreview2D } from "./TemplatePreview2D";

/* =========================================
   TYPES
========================================= */

type Props = {
  template: ProjectTemplate;
  favorite: boolean;

  onFavorite: () => void;
  onUse: () => void;

  onRename?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
};

/* =========================================
   ACCESS LABELS
========================================= */

const ACCESS_LABELS: Record<TemplateAccess, string> = {
  free: "Gratuito",
  premium: "Premium",
  academic: "Education",
  personal: "Pessoal",
};

const areaFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/* =========================================
   TEMPLATE CARD
========================================= */

export const TemplateCard = memo(function TemplateCard({
  template,
  favorite,
  onFavorite,
  onUse,
  onRename,
  onDuplicate,
  onDelete,
}: Props) {
  const statistics = useMemo(
    () => calculateProjectStatistics(template.project),
    [template.project],
  );

  const access = ACCESS_LABELS[template.access];

  const bedrooms = template.bedrooms;

  const bathrooms = template.bathrooms;

  const suites = template.suites ?? statistics.suites;

  const garageSpaces = template.garageSpaces ?? 0;

  const furnished = statistics.furnished;

  const features = [
    suites > 0 ? `${suites} ${suites === 1 ? "suíte" : "suítes"}` : null,

    (template.hasBalcony ?? statistics.hasBalcony) ? "Varanda" : null,

    (template.hasGarden ?? statistics.hasGarden) ? "Jardim" : null,

    (template.hasPool ?? statistics.hasPool) ? "Piscina" : null,

    (template.hasGourmetArea ?? statistics.hasGourmetArea)
      ? "Área gourmet"
      : null,
  ].filter((feature): feature is string => feature !== null);

  return (
    <article className="template-card">
      {/* =================================
            THUMBNAIL
        ================================= */}

      <div className="template-thumbnail">
        <TemplatePreview2D project={template.project} />

        <span className={`template-access ${template.access}`}>{access}</span>

        <button
          type="button"
          className={favorite ? "favorite active" : "favorite"}
          onClick={onFavorite}
          aria-pressed={favorite}
          aria-label={
            favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"
          }
          title={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
        >
          <Heart size={18} fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>

      {/* =================================
            BODY
        ================================= */}

      <div className="template-card-body">
        <div className="template-card-heading">
          <div>
            <small>{template.category}</small>

            <h3 title={template.name}>{template.name}</h3>
          </div>

          {/* PERSONAL TEMPLATE MENU */}

          {template.personal && (
            <details className="template-menu">
              <summary aria-label="Ações do template">
                <MoreHorizontal size={18} />
              </summary>

              <div>
                {onRename && (
                  <button type="button" onClick={onRename}>
                    <Pencil size={15} />
                    Renomear
                  </button>
                )}

                {onDuplicate && (
                  <button type="button" onClick={onDuplicate}>
                    <Copy size={15} />
                    Duplicar
                  </button>
                )}

                {onDelete && (
                  <button type="button" className="danger" onClick={onDelete}>
                    <Trash2 size={15} />
                    Excluir
                  </button>
                )}
              </div>
            </details>
          )}
        </div>

        {/* DESCRIPTION */}

        <p title={template.description}>{template.description}</p>

        {/* =================================
              ARCHITECTURAL INFORMATION
          ================================= */}

        <div className="template-meta">
          <span title="Área calculada dos ambientes">
            <Ruler size={15} />
            {areaFormatter.format(statistics.area)} m²
          </span>

          {bedrooms > 0 && (
            <span title="Dormitórios">
              <BedDouble size={15} />
              {bedrooms} {bedrooms === 1 ? "quarto" : "quartos"}
            </span>
          )}

          {bathrooms > 0 && (
            <span title="Banheiros">
              <Bath size={15} />
              {bathrooms} {bathrooms === 1 ? "banheiro" : "banheiros"}
            </span>
          )}

          {garageSpaces > 0 && (
            <span title="Vagas de garagem">
              <Car size={15} />
              {garageSpaces} {garageSpaces === 1 ? "vaga" : "vagas"}
            </span>
          )}

          {template.floors > 1 && (
            <span title="Pavimentos">
              <Layers size={15} />
              {template.floors} pavimentos
            </span>
          )}

          <span title="Quantidade de ambientes">
            <House size={15} />
            {statistics.rooms}{" "}
            {statistics.rooms === 1 ? "ambiente" : "ambientes"}
          </span>
        </div>

        {/* =================================
              STYLE AND FURNITURE
          ================================= */}

        <div className="template-meta">
          <span title="Estilo arquitetônico">{template.style}</span>

          <span
            title={
              furnished
                ? `${statistics.furniture} móveis`
                : "Projeto sem mobiliário"
            }
          >
            <Armchair size={15} />

            {furnished ? "Mobiliado" : "Sem móveis"}
          </span>
        </div>

        {/* =================================
              ADDITIONAL FEATURES
          ================================= */}

        {features.length > 0 && (
          <div className="template-meta">
            {features.map((feature) => (
              <span key={feature}>{feature}</span>
            ))}
          </div>
        )}

        {/* =================================
              ACTIONS
          ================================= */}

        <div className="template-card-actions">
          <Link
            to={paths.template(template.id)}
            title={`Visualizar ${template.name}`}
          >
            <Eye size={16} />
            Visualizar
          </Link>

          <button
            type="button"
            onClick={onUse}
            title={`Criar projeto com ${template.name}`}
          >
            <Sparkles size={16} />
            Utilizar
          </button>
        </div>
      </div>
    </article>
  );
});
