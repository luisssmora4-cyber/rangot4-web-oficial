import { asset } from "@/lib/utils";

export const MAX_ORDER_QTY = 5000;
export const ADULT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
export const KID_SIZES = ["6", "8", "10", "12", "14", "16"] as const;

export interface ColorSwatch {
  name: string;
  hex: string;
  code: string;
}

export interface ToneVariant {
  id: string;
  label: string;
  swatches: ColorSwatch[];
}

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
  /** Paleta de sublimación oficial preestablecida por RangoT4 */
  colorFamily: string;
  basePalette: ColorSwatch[];
  /** Tonos alternativos permitidos dentro de la misma familia cromática del modelo */
  allowedTones: ToneVariant[];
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
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    frontImage: asset("images/catalogo/02_R4-CHQ-018_AMAZONAS_ELITE_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
    colorFamily: "Verde Selva",
    basePalette: [
      { name: "Verde Selva", hex: "#284426", code: "PMS 5747 C" },
      { name: "Oliva Táctico", hex: "#4d5e35", code: "PMS 5753 C" },
      { name: "Musgo Militar", hex: "#6f7f4e", code: "PMS 5763 C" },
      { name: "Carbón Mate", hex: "#161816", code: "PMS Black 6 C" },
    ],
    allowedTones: [
      {
        id: "original",
        label: "Verde Selva Original (Estándar)",
        swatches: [
          { name: "Verde Selva", hex: "#284426", code: "PMS 5747 C" },
          { name: "Oliva Táctico", hex: "#4d5e35", code: "PMS 5753 C" },
          { name: "Musgo Militar", hex: "#6f7f4e", code: "PMS 5763 C" },
          { name: "Carbón Mate", hex: "#161816", code: "PMS Black 6 C" },
        ],
      },
      {
        id: "bosque-profundo",
        label: "Verde Bosque Profundo",
        swatches: [
          { name: "Bosque Oscuro", hex: "#163020", code: "PMS 3435 C" },
          { name: "Pino Táctico", hex: "#2b5239", code: "PMS 343 C" },
          { name: "Salvia Seca", hex: "#54735a", code: "PMS 5555 C" },
          { name: "Negro Táctico", hex: "#111312", code: "PMS Black C" },
        ],
      },
      {
        id: "oliva-comando",
        label: "Oliva Comando Claro",
        swatches: [
          { name: "Oliva Base", hex: "#5a6b3b", code: "PMS 575 C" },
          { name: "Verde Liquen", hex: "#84945c", code: "PMS 5773 C" },
          { name: "Tierra Seca", hex: "#6a5c44", code: "PMS 7531 C" },
          { name: "Grafito", hex: "#252824", code: "PMS 447 C" },
        ],
      },
      {
        id: "esmeralda-tactico",
        label: "Esmeralda Nocturno",
        swatches: [
          { name: "Esmeralda Oscuro", hex: "#0f3d2e", code: "PMS 3305 C" },
          { name: "Verde Operativo", hex: "#1f6b4e", code: "PMS 341 C" },
          { name: "Jade Mate", hex: "#479474", code: "PMS 556 C" },
          { name: "Obsidiana", hex: "#121515", code: "PMS 426 C" },
        ],
      },
    ],
  },
  {
    id: "chq-077",
    code: "R4-CHQ-077",
    name: "Costa Naval Pro",
    category: "Tácticas",
    description: "Tejido técnico hidro-repelente con cierre frontal blindado y capucha ergonómica.",
    price: 55.99,
    rating: 4.9,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    frontImage: asset("images/catalogo/07_R4-CHQ-077_COSTA_NAVAL_PRO_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
    colorFamily: "Azul Naval",
    basePalette: [
      { name: "Azul Marino", hex: "#0f2347", code: "PMS 282 C" },
      { name: "Azul Naval", hex: "#1c4587", code: "PMS 287 C" },
      { name: "Acero Celeste", hex: "#5b89c4", code: "PMS 279 C" },
      { name: "Blanco Técnico", hex: "#f2f5f9", code: "PMS Cool Gray 1" },
    ],
    allowedTones: [
      {
        id: "original",
        label: "Azul Naval Original (Estándar)",
        swatches: [
          { name: "Azul Marino", hex: "#0f2347", code: "PMS 282 C" },
          { name: "Azul Naval", hex: "#1c4587", code: "PMS 287 C" },
          { name: "Acero Celeste", hex: "#5b89c4", code: "PMS 279 C" },
          { name: "Blanco Técnico", hex: "#f2f5f9", code: "PMS Cool Gray 1" },
        ],
      },
      {
        id: "azul-cobalto",
        label: "Azul Cobalto Institucional",
        swatches: [
          { name: "Cobalto Base", hex: "#16388f", code: "PMS 286 C" },
          { name: "Azul Real", hex: "#2563eb", code: "PMS 2728 C" },
          { name: "Cielo Táctico", hex: "#6aa2f5", code: "PMS 278 C" },
          { name: "Marino Noche", hex: "#0b1933", code: "PMS 289 C" },
        ],
      },
      {
        id: "azul-petroleo",
        label: "Azul Petróleo Oscuro",
        swatches: [
          { name: "Petróleo", hex: "#103242", code: "PMS 3035 C" },
          { name: "Atlántico", hex: "#1f5a73", code: "PMS 308 C" },
          { name: "Niebla Marina", hex: "#6593a6", code: "PMS 549 C" },
          { name: "Pizarra", hex: "#171d22", code: "PMS 433 C" },
        ],
      },
      {
        id: "azul-electrico",
        label: "Azul Eléctrico Deportivo",
        swatches: [
          { name: "Marino Fuerte", hex: "#0d1f4d", code: "PMS 281 C" },
          { name: "Azul Eléctrico", hex: "#0ea5e9", code: "PMS 299 C" },
          { name: "Cian Frío", hex: "#38bdf8", code: "PMS 298 C" },
          { name: "Blanco Puro", hex: "#ffffff", code: "PMS White" },
        ],
      },
    ],
  },
  {
    id: "chq-055",
    code: "R4-CHQ-055",
    name: "Arena Blindada",
    category: "Camufladas",
    description: "Corte táctico ligero de secado rápido para jornadas exigentes en terreno.",
    price: 55.99,
    rating: 5.0,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    frontImage: asset("images/catalogo/05_R4-CHQ-055_ARENA_BLINDADA_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
    colorFamily: "Arena Desierto",
    basePalette: [
      { name: "Arena Táctica", hex: "#c7b18a", code: "PMS 7502 C" },
      { name: "Tierra Coyote", hex: "#8e6f48", code: "PMS 7504 C" },
      { name: "Caqui Mate", hex: "#a49473", code: "PMS 7503 C" },
      { name: "Negro Terreno", hex: "#1b1a18", code: "PMS 419 C" },
    ],
    allowedTones: [
      {
        id: "original",
        label: "Arena Blindada Original (Estándar)",
        swatches: [
          { name: "Arena Táctica", hex: "#c7b18a", code: "PMS 7502 C" },
          { name: "Tierra Coyote", hex: "#8e6f48", code: "PMS 7504 C" },
          { name: "Caqui Mate", hex: "#a49473", code: "PMS 7503 C" },
          { name: "Negro Terreno", hex: "#1b1a18", code: "PMS 419 C" },
        ],
      },
      {
        id: "duna-clara",
        label: "Duna Clara Solar",
        swatches: [
          { name: "Duna Suave", hex: "#dfd0b4", code: "PMS 7500 C" },
          { name: "Arena Dorada", hex: "#c5a775", code: "PMS 466 C" },
          { name: "Ocre Seco", hex: "#9c7c4f", code: "PMS 465 C" },
          { name: "Café Oscuro", hex: "#3d2f22", code: "PMS 412 C" },
        ],
      },
      {
        id: "coyote-oscuro",
        label: "Coyote Tierra Profunda",
        swatches: [
          { name: "Coyote Fuerte", hex: "#7c5f3b", code: "PMS 4645 C" },
          { name: "Bronce Mate", hex: "#5a432a", code: "PMS 4625 C" },
          { name: "Piedra Cálida", hex: "#a39178", code: "PMS 7530 C" },
          { name: "Negro Carbón", hex: "#171513", code: "PMS Black 7 C" },
        ],
      },
    ],
  },
  {
    id: "chq-042",
    code: "R4-CHQ-042",
    name: "Mucubají Nocturno",
    category: "Tácticas",
    description: "Acabado mate de alta definición, costuras reforzadas y bolsillos con cremallera.",
    price: 55.99,
    rating: 4.9,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    frontImage: asset("images/catalogo/04_R4-CHQ-042_MUCUBAJI_NOCTURNO_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
    colorFamily: "Negro & Grafito",
    basePalette: [
      { name: "Negro Obsidiana", hex: "#0e0f12", code: "PMS Black 6 C" },
      { name: "Grafito Oscuro", hex: "#2a2e35", code: "PMS 432 C" },
      { name: "Acero Táctico", hex: "#525864", code: "PMS 431 C" },
      { name: "Titanio", hex: "#8e95a3", code: "PMS 429 C" },
    ],
    allowedTones: [
      {
        id: "original",
        label: "Mucubají Nocturno Original (Estándar)",
        swatches: [
          { name: "Negro Obsidiana", hex: "#0e0f12", code: "PMS Black 6 C" },
          { name: "Grafito Oscuro", hex: "#2a2e35", code: "PMS 432 C" },
          { name: "Acero Táctico", hex: "#525864", code: "PMS 431 C" },
          { name: "Titanio", hex: "#8e95a3", code: "PMS 429 C" },
        ],
      },
      {
        id: "carbon-puro",
        label: "Carbón Puro Stealth",
        swatches: [
          { name: "Negro Jet", hex: "#09090b", code: "PMS Black C" },
          { name: "Carbón Mate", hex: "#1b1c20", code: "PMS 426 C" },
          { name: "Plomo Medio", hex: "#3d4047", code: "PMS 425 C" },
          { name: "Humo", hex: "#6d717a", code: "PMS 424 C" },
        ],
      },
      {
        id: "acero-frio",
        label: "Acero Frío Urbano",
        swatches: [
          { name: "Pizarra Oscura", hex: "#1c2430", code: "PMS 539 C" },
          { name: "Gris Azulado", hex: "#3d4a5c", code: "PMS 5405 C" },
          { name: "Plata Oscura", hex: "#768496", code: "PMS 5425 C" },
          { name: "Hielo Mate", hex: "#c3ccd6", code: "PMS 5445 C" },
        ],
      },
    ],
  },
  {
    id: "chq-009",
    code: "R4-CHQ-009",
    name: "Sierra Nevada",
    category: "Edición Especial",
    description: "Sublimado integral en tonos árticos con protección cortaviento ultraligera.",
    price: 55.99,
    rating: 4.8,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    frontImage: asset("images/catalogo/01_R4-CHQ-009_SIERRA_NEVADA_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
    colorFamily: "Blanco Ártico",
    basePalette: [
      { name: "Blanco Nieve", hex: "#f5f7fa", code: "PMS White" },
      { name: "Gris Hielo", hex: "#cfd7e3", code: "PMS Cool Gray 2" },
      { name: "Plata Táctica", hex: "#8e9aad", code: "PMS Cool Gray 7" },
      { name: "Carbón", hex: "#1d2128", code: "PMS 433 C" },
    ],
    allowedTones: [
      {
        id: "original",
        label: "Blanco Ártico Original (Estándar)",
        swatches: [
          { name: "Blanco Nieve", hex: "#f5f7fa", code: "PMS White" },
          { name: "Gris Hielo", hex: "#cfd7e3", code: "PMS Cool Gray 2" },
          { name: "Plata Táctica", hex: "#8e9aad", code: "PMS Cool Gray 7" },
          { name: "Carbón", hex: "#1d2128", code: "PMS 433 C" },
        ],
      },
      {
        id: "glaciar-azul",
        label: "Glaciar Azul Frío",
        swatches: [
          { name: "Blanco Puro", hex: "#ffffff", code: "PMS White" },
          { name: "Celeste Glaciar", hex: "#cfe2f3", code: "PMS 2707 C" },
          { name: "Azul Niebla", hex: "#7ea1c4", code: "PMS 542 C" },
          { name: "Marino Frío", hex: "#1f3247", code: "PMS 534 C" },
        ],
      },
      {
        id: "perla-titanio",
        label: "Perla & Titanio Suave",
        swatches: [
          { name: "Blanco Perla", hex: "#f4f2ee", code: "PMS Warm Gray 1" },
          { name: "Piedra Clara", hex: "#d6d3cd", code: "PMS Warm Gray 3" },
          { name: "Titanio Medio", hex: "#949088", code: "PMS Warm Gray 8" },
          { name: "Grafito Cálido", hex: "#353330", code: "PMS 411 C" },
        ],
      },
    ],
  },
  {
    id: "chq-031",
    code: "R4-CHQ-031",
    name: "Ávila Neblina",
    category: "Corporativas",
    description: "Estética limpia de alto rendimiento lista para personalización institucional.",
    price: 55.99,
    rating: 4.9,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    frontImage: asset("images/catalogo/03_R4-CHQ-031_AVILA_NEBLINA_FRENTE.webp"),
    backImage: null,
    zoomImage: null,
    colorFamily: "Gris Neblina",
    basePalette: [
      { name: "Gris Neblina", hex: "#b8bec8", code: "PMS Cool Gray 5" },
      { name: "Grafito Medio", hex: "#3e444e", code: "PMS Cool Gray 11" },
      { name: "Blanco Puro", hex: "#f8f9fb", code: "PMS White" },
      { name: "Negro Pizarra", hex: "#17191e", code: "PMS Black 6 C" },
    ],
    allowedTones: [
      {
        id: "original",
        label: "Gris Neblina Original (Estándar)",
        swatches: [
          { name: "Gris Neblina", hex: "#b8bec8", code: "PMS Cool Gray 5" },
          { name: "Grafito Medio", hex: "#3e444e", code: "PMS Cool Gray 11" },
          { name: "Blanco Puro", hex: "#f8f9fb", code: "PMS White" },
          { name: "Negro Pizarra", hex: "#17191e", code: "PMS Black 6 C" },
        ],
      },
      {
        id: "plata-ejecutiva",
        label: "Plata Ejecutiva Clara",
        swatches: [
          { name: "Plata Suave", hex: "#d5d9e0", code: "PMS Cool Gray 3" },
          { name: "Gris Urbano", hex: "#8c939e", code: "PMS Cool Gray 8" },
          { name: "Blanco Nítido", hex: "#ffffff", code: "PMS White" },
          { name: "Carbón", hex: "#23262c", code: "PMS 432 C" },
        ],
      },
      {
        id: "cemento-tactico",
        label: "Cemento Táctico Oscuro",
        swatches: [
          { name: "Cemento", hex: "#787e87", code: "PMS Cool Gray 9" },
          { name: "Antracita", hex: "#32363d", code: "PMS 432 C" },
          { name: "Humo Claro", hex: "#c6cbd2", code: "PMS Cool Gray 4" },
          { name: "Negro Mate", hex: "#111215", code: "PMS Black C" },
        ],
      },
    ],
  },
];

export interface ExclusiveTextureProduct {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  rating: number;
  src: string;
  colorFamily: string;
  basePalette: ColorSwatch[];
  allowedTones: ToneVariant[];
}

const TEXTURE_NAMES = [
  "Trama Carbono 01",
  "Geo Táctica 02",
  "Malla Nocturna 03",
  "Camo Digital 04",
  "Relieve Selva 05",
  "Pulso Neón 06",
  "Acero Ripstop 07",
  "Duna Táctica 08",
  "Naval Vector 09",
  "Escama Blindada 10",
  "Ártico Prisma 11",
  "Ónix Fractal 12",
  "Comando Hex 13",
  "Titanio Grid 14",
  "Élite 2027 · 15",
];

export const TEXTURAS_EXCLUSIVAS: ExclusiveTextureProduct[] = TEXTURE_NAMES.map((name, i) => {
  const num = String(i + 1).padStart(2, "0");
  return {
    id: `tx-${num}`,
    code: `R4-TX-${num}`,
    name,
    description: "Textura VIP de sublimación 4K exclusiva para confección RangoT4 a medida.",
    price: 58.99,
    rating: 5.0,
    src: asset(`images/texturas/tex_${num}.webp`),
    colorFamily: "Textura Exclusiva VIP",
    basePalette: [
      { name: "Base Textura", hex: "#1e232a", code: `TX-${num}A` },
      { name: "Trama Media", hex: "#4a5564", code: `TX-${num}B` },
      { name: "Contraste", hex: "#94a3b8", code: `TX-${num}C` },
      { name: "Acento RangoT4", hex: "#c5ff33", code: "PMS 380 C" },
    ],
    allowedTones: [
      {
        id: "original",
        label: `${name} (Tono Original VIP)`,
        swatches: [
          { name: "Base Textura", hex: "#1e232a", code: `TX-${num}A` },
          { name: "Trama Media", hex: "#4a5564", code: `TX-${num}B` },
          { name: "Contraste", hex: "#94a3b8", code: `TX-${num}C` },
          { name: "Acento RangoT4", hex: "#c5ff33", code: "PMS 380 C" },
        ],
      },
      {
        id: "tactico-oscuro",
        label: "Variante Nocturna (Más Oscura)",
        swatches: [
          { name: "Obsidiana", hex: "#0d0f12", code: "PMS Black 6 C" },
          { name: "Grafito", hex: "#282c34", code: "PMS 432 C" },
          { name: "Titanio", hex: "#646d7a", code: "PMS 430 C" },
          { name: "Blanco Mate", hex: "#e5e7eb", code: "PMS Cool Gray 1" },
        ],
      },
      {
        id: "militar-oliva",
        label: "Variante Oliva / Selva",
        swatches: [
          { name: "Verde Selva", hex: "#284426", code: "PMS 5747 C" },
          { name: "Oliva", hex: "#4f6138", code: "PMS 5753 C" },
          { name: "Arena Seca", hex: "#a89878", code: "PMS 7503 C" },
          { name: "Negro Mate", hex: "#161816", code: "PMS Black C" },
        ],
      },
      {
        id: "naval-azul",
        label: "Variante Azul Naval",
        swatches: [
          { name: "Azul Marino", hex: "#0f2347", code: "PMS 282 C" },
          { name: "Azul Real", hex: "#1d4ed8", code: "PMS 286 C" },
          { name: "Acero Azul", hex: "#608bc4", code: "PMS 279 C" },
          { name: "Blanco", hex: "#f4f6f9", code: "PMS White" },
        ],
      },
    ],
  };
});

/** Busca la paleta base y variantes permitidas de cualquier modelo del catálogo o textura VIP */
export function getProductColorConfig(code: string) {
  const cat = CATALOGO_MODELOS.find((p) => p.code === code);
  if (cat) return { colorFamily: cat.colorFamily, basePalette: cat.basePalette, allowedTones: cat.allowedTones };
  const tex = TEXTURAS_EXCLUSIVAS.find((t) => t.code === code);
  if (tex) return { colorFamily: tex.colorFamily, basePalette: tex.basePalette, allowedTones: tex.allowedTones };
  const fallback = CATALOGO_MODELOS[0];
  return { colorFamily: fallback.colorFamily, basePalette: fallback.basePalette, allowedTones: fallback.allowedTones };
}
