import { asset } from "@/lib/utils";

export interface CatalogProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  price: number;
  rating: number;
  sizes: string[];
  frontImage: string;
  /** Dejado en null hasta cargar las fotos reales de espalda en Drive (02_ESPALDA) */
  backImage: string | null;
  /** Dejado en null hasta cargar las tomas macro reales en Drive (03_DETALLE_ZOOM) */
  zoomImage: string | null;
}

export const CATALOGO_MODELOS: CatalogProduct[] = [
  {
    id: "chq-018",
    code: "R4-CHQ-018",
    name: "Amazonas Élite",
    category: "Camufladas",
    description: "Cortaviento micro-ripstop sublimado 4K. Resistente al roce y lavados.",
    price: 55.99,
    rating: 4.9,
    sizes: ["XS", "S", "M", "L", "XL", "2XL"],
    frontImage: asset("images/catalogo/02_R4-CHQ-018_AMAZONAS_ELITE_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
  },
  {
    id: "chq-077",
    code: "R4-CHQ-077",
    name: "Costa Naval Pro",
    category: "Tácticas",
    description: "Tejido técnico hidro-repelente con cierre frontal blindado y capucha ergonómica.",
    price: 55.99,
    rating: 4.9,
    sizes: ["XS", "S", "M", "L", "XL", "2XL"],
    frontImage: asset("images/catalogo/07_R4-CHQ-077_COSTA_NAVAL_PRO_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
  },
  {
    id: "chq-055",
    code: "R4-CHQ-055",
    name: "Arena Blindada",
    category: "Camufladas",
    description: "Corte táctico ligero de secado rápido para jornadas exigentes en terreno.",
    price: 55.99,
    rating: 5.0,
    sizes: ["XS", "S", "M", "L", "XL", "2XL"],
    frontImage: asset("images/catalogo/05_R4-CHQ-055_ARENA_BLINDADA_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
  },
  {
    id: "chq-042",
    code: "R4-CHQ-042",
    name: "Mucubají Nocturno",
    category: "Tácticas",
    description: "Acabado mate de alta definición, costuras reforzadas y bolsillos con cremallera.",
    price: 55.99,
    rating: 4.9,
    sizes: ["XS", "S", "M", "L", "XL", "2XL"],
    frontImage: asset("images/catalogo/04_R4-CHQ-042_MUCUBAJI_NOCTURNO_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
  },
  {
    id: "chq-009",
    code: "R4-CHQ-009",
    name: "Sierra Nevada",
    category: "Edición Especial",
    description: "Sublimado integral en tonos árticos con protección cortaviento ultraligera.",
    price: 55.99,
    rating: 4.8,
    sizes: ["XS", "S", "M", "L", "XL", "2XL"],
    frontImage: asset("images/catalogo/01_R4-CHQ-009_SIERRA_NEVADA_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
  },
  {
    id: "chq-031",
    code: "R4-CHQ-031",
    name: "Ávila Neblina",
    category: "Corporativas",
    description: "Estética limpia de alto rendimiento lista para personalización institucional.",
    price: 55.99,
    rating: 4.9,
    sizes: ["XS", "S", "M", "L", "XL", "2XL"],
    frontImage: asset("images/catalogo/03_R4-CHQ-031_AVILA_NEBLINA_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
  },
];
