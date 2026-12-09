import type { Project } from "@/types";

/* =========================================
   TEMPLATE CATEGORIES
========================================= */

export const TEMPLATE_CATEGORIES = [
  // Residenciais
  "Apartamentos",
  "Casas térreas",
  "Sobrados",
  "Studios",

  // Garagens e áreas externas
  "Garagens",
  "Áreas de lazer",
  "Áreas gourmet",
  "Edículas",
  "Jardins",
  "Varandas",

  // Ambientes internos
  "Cozinhas",
  "Dormitórios",
  "Salas",
  "Banheiros",
  "Lavanderias",

  // Comerciais
  "Escritórios",
  "Lojas",
  "Restaurantes",
  "Clínicas",
  "Academias",
  "Salões de beleza",
  "Projetos comerciais",

  // Educação e projetos pessoais
  "Projetos acadêmicos",
  "ArqPlan Education",
  "Pessoal",
] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

/* =========================================
   ARCHITECTURAL STYLE
========================================= */

export type ArchitecturalStyle =
  | "Moderno"
  | "Minimalista"
  | "Industrial"
  | "Escandinavo"
  | "Japandi"
  | "Contemporâneo"
  | "Rústico"
  | "Clássico"
  | "Luxuoso";

/* =========================================
   ACCESS
========================================= */

export type TemplateAccess = "free" | "premium" | "academic" | "personal";

/* =========================================
   IMPORT MODE
========================================= */

export type TemplateImportMode =
  | "complete"
  | "structure"
  | "structure-furniture"
  | "structure-finishes"
  | "without-decoration"
  | "without-installations";

/* =========================================
   PROJECT TEMPLATE
========================================= */

export type ProjectTemplate = {
  id: string;
  name: string;
  description: string;

  category: TemplateCategory;
  style: ArchitecturalStyle;

  access: TemplateAccess;
  featured: boolean;

  bedrooms: number;
  bathrooms: number;
  floors: number;
  furnished: boolean;

  author: string;
  license: string;

  publicationStatus: "published" | "draft";
  publishedAt: string;

  project: Project;

  personal?: boolean;
  price?: number | null;
  usageCount?: number;
  rating?: number;

  // Informações arquitetônicas adicionais
  area?: number;
  garageSpaces?: number;
  suites?: number;
  hasBalcony?: boolean;
  hasGarden?: boolean;
  hasPool?: boolean;
  hasGourmetArea?: boolean;

  // Apresentação
  thumbnailUrl?: string;
  preview3DUrl?: string;
  tags?: string[];
};

/* =========================================
   TEMPLATE FILTERS
========================================= */

export type TemplateFilters = {
  query: string;

  category: "all" | TemplateCategory;
  access: "all" | TemplateAccess;
  furnished: "all" | "yes" | "no";
  style: "all" | ArchitecturalStyle;

  bedrooms: "all" | number;
  bathrooms: "all" | number;
  floors: "all" | number;

  minArea: number;
  maxArea: number;

  favoritesOnly: boolean;
  recentOnly: boolean;

  sort: "recent" | "used" | "area-asc" | "area-desc" | "name";

  // Filtros adicionais opcionais
  garageSpaces?: "all" | number;
  suites?: "all" | number;

  hasBalcony?: "all" | "yes" | "no";
  hasGarden?: "all" | "yes" | "no";
  hasPool?: "all" | "yes" | "no";
  hasGourmetArea?: "all" | "yes" | "no";
};

/* =========================================
   SAVE TEMPLATE
========================================= */

export type SaveTemplateInput = Pick<
  ProjectTemplate,
  "name" | "description" | "category" | "style"
> & {
  visibility: "private" | "shared";

  includeFurniture: boolean;
  includeFinishes: boolean;
  includeInstallations: boolean;
};
