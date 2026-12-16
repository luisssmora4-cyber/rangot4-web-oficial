import { asset } from "@/lib/utils";

export const MAX_ORDER_QTY = 5000;
export const ADULT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
export const KID_SIZES = ["6", "8", "10", "12", "14", "16"] as const;
export const SHOE_SIZES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"] as const;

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

export type JacketSubType = "cortaviento" | "cuello-mao" | "cuello-presentacion";
export type ShirtSubType = "manga-corta" | "manga-larga" | "sin-manga";

export interface CatalogProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  subType?: JacketSubType | ShirtSubType;
  description: string;
  price: number;
  rating: number;
  sizes: string[];
  frontImage: string | null;
  backImage: string | null;
  zoomImage: string | null;
  colorFamily: string;
  basePalette: ColorSwatch[];
  allowedTones: ToneVariant[];
}

/* ============================================================================
   PALETAS BASE REUTILIZABLES PARA FAMILIAS CROMÁTICAS (SUBLIMACIÓN RANGOT4)
   ============================================================================ */
const PALETTE_DARK: { base: ColorSwatch[]; tones: ToneVariant[] } = {
  base: [
    { name: "Negro Obsidiana", hex: "#0e0f12", code: "PMS Black 6 C" },
    { name: "Grafito Oscuro", hex: "#2a2e35", code: "PMS 432 C" },
    { name: "Acero Táctico", hex: "#525864", code: "PMS 431 C" },
    { name: "Titanio", hex: "#8e95a3", code: "PMS 429 C" },
  ],
  tones: [
    {
      id: "original",
      label: "Oscuro Original (Estándar)",
      swatches: [
        { name: "Negro Obsidiana", hex: "#0e0f12", code: "PMS Black 6 C" },
        { name: "Grafito Oscuro", hex: "#2a2e35", code: "PMS 432 C" },
        { name: "Acero Táctico", hex: "#525864", code: "PMS 431 C" },
        { name: "Titanio", hex: "#8e95a3", code: "PMS 429 C" },
      ],
    },
    {
      id: "carbon-stealth",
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
};

const PALETTE_BLUE: { base: ColorSwatch[]; tones: ToneVariant[] } = {
  base: [
    { name: "Azul Marino", hex: "#0f2347", code: "PMS 282 C" },
    { name: "Azul Naval", hex: "#1c4587", code: "PMS 287 C" },
    { name: "Acero Celeste", hex: "#5b89c4", code: "PMS 279 C" },
    { name: "Blanco Técnico", hex: "#f2f5f9", code: "PMS Cool Gray 1" },
  ],
  tones: [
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
  ],
};

const PALETTE_GREEN: { base: ColorSwatch[]; tones: ToneVariant[] } = {
  base: [
    { name: "Verde Selva", hex: "#284426", code: "PMS 5747 C" },
    { name: "Oliva Táctico", hex: "#4d5e35", code: "PMS 5753 C" },
    { name: "Musgo Militar", hex: "#6f7f4e", code: "PMS 5763 C" },
    { name: "Carbón Mate", hex: "#161816", code: "PMS Black 6 C" },
  ],
  tones: [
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
  ],
};

const PALETTE_LIGHT: { base: ColorSwatch[]; tones: ToneVariant[] } = {
  base: [
    { name: "Blanco Nieve", hex: "#f5f7fa", code: "PMS White" },
    { name: "Gris Hielo", hex: "#cfd7e3", code: "PMS Cool Gray 2" },
    { name: "Arena Táctica", hex: "#c7b18a", code: "PMS 7502 C" },
    { name: "Carbón", hex: "#1d2128", code: "PMS 433 C" },
  ],
  tones: [
    {
      id: "original",
      label: "Claro / Arena Original (Estándar)",
      swatches: [
        { name: "Blanco Nieve", hex: "#f5f7fa", code: "PMS White" },
        { name: "Gris Hielo", hex: "#cfd7e3", code: "PMS Cool Gray 2" },
        { name: "Arena Táctica", hex: "#c7b18a", code: "PMS 7502 C" },
        { name: "Carbón", hex: "#1d2128", code: "PMS 433 C" },
      ],
    },
    {
      id: "perla-suave",
      label: "Perla & Titanio Suave",
      swatches: [
        { name: "Blanco Perla", hex: "#f4f2ee", code: "PMS Warm Gray 1" },
        { name: "Piedra Clara", hex: "#d6d3cd", code: "PMS Warm Gray 3" },
        { name: "Titanio Medio", hex: "#949088", code: "PMS Warm Gray 8" },
        { name: "Grafito Cálido", hex: "#353330", code: "PMS 411 C" },
      ],
    },
  ],
};

const PALETTE_RED: { base: ColorSwatch[]; tones: ToneVariant[] } = {
  base: [
    { name: "Rojo Escarlata", hex: "#b91c1c", code: "PMS 186 C" },
    { name: "Vinotinto Pro", hex: "#681322", code: "PMS 209 C" },
    { name: "Carmesí Táctico", hex: "#991b1b", code: "PMS 187 C" },
    { name: "Negro Mate", hex: "#121215", code: "PMS Black 6 C" },
  ],
  tones: [
    {
      id: "original",
      label: "Rojo / Vinotinto Original (Estándar)",
      swatches: [
        { name: "Rojo Escarlata", hex: "#b91c1c", code: "PMS 186 C" },
        { name: "Vinotinto Pro", hex: "#681322", code: "PMS 209 C" },
        { name: "Carmesí Táctico", hex: "#991b1b", code: "PMS 187 C" },
        { name: "Negro Mate", hex: "#121215", code: "PMS Black 6 C" },
      ],
    },
    {
      id: "vinotinto-soberano",
      label: "Vinotinto Profundo",
      swatches: [
        { name: "Vinotinto Oscuro", hex: "#4a0e19", code: "PMS 504 C" },
        { name: "Borgoña", hex: "#7a1628", code: "PMS 208 C" },
        { name: "Granate", hex: "#9e2438", code: "PMS 201 C" },
        { name: "Obsidiana", hex: "#101013", code: "PMS Black C" },
      ],
    },
    {
      id: "rojo-vivo",
      label: "Rojo Deportivo Intenso",
      swatches: [
        { name: "Rojo Fuego", hex: "#dc2626", code: "PMS 485 C" },
        { name: "Carmín", hex: "#991b1b", code: "PMS 187 C" },
        { name: "Grafito", hex: "#27272a", code: "PMS 432 C" },
        { name: "Negro Puro", hex: "#09090b", code: "PMS Black C" },
      ],
    },
  ],
};

function makeCV(
  code: string,
  name: string,
  category: string,
  description: string,
  colorFamily: string,
  pal: { base: ColorSwatch[]; tones: ToneVariant[] },
  rating = 4.9,
): CatalogProduct {
  return {
    id: code.toLowerCase(),
    code,
    name,
    category,
    subType: "cortaviento",
    description,
    price: 69.99,
    rating,
    sizes: [...ADULT_SIZES],
    frontImage: asset(`images/catalogo/cv/${code}.webp`),
    backImage: null,
    zoomImage: null,
    colorFamily,
    basePalette: pal.base,
    allowedTones: pal.tones,
  };
}

/** 40 Chaquetas Cortaviento reales ordenadas por color ($69,99 tasa BCV):
 *  Oscuros (001–014) → Azules (015–023) → Verdes (024–032) → Claros/Arena & Fuertes (033–040) */
export const CATALOGO_MODELOS: CatalogProduct[] = [
  // === 1. OSCUROS (14) ===
  makeCV("R4-CV-001", "Ónix Sigilo", "Oscuros", "Cortaviento micro-ripstop negro mate con trama geométrica tono sobre tono.", "Negro & Grafito", PALETTE_DARK, 5.0),
  makeCV("R4-CV-002", "Mucubají Nocturno", "Oscuros", "Acabado carbón micro-hexagonal hidro-repelente con cierre blindado.", "Negro & Grafito", PALETTE_DARK, 4.9),
  makeCV("R4-CV-003", "Grafito Comando", "Oscuros", "Camuflado táctico en grafito y negro carbón de alta definición 4K.", "Negro & Grafito", PALETTE_DARK, 4.9),
  makeCV("R4-CV-004", "Obsidiana Topo", "Oscuros", "Negro carbón con relieve geométrico topo y hombros en grafito satinado.", "Negro & Grafito", PALETTE_DARK, 5.0),
  makeCV("R4-CV-005", "Tricolor Sigilo", "Oscuros", "Camo oscuro sobrio con destello tricolor táctico en manga izquierda.", "Negro & Tricolor", PALETTE_DARK, 5.0),
  makeCV("R4-CV-006", "Ébano Tierra", "Oscuros", "Negro profundo con vetas orgánicas bronce oscuro y corte ergonómico.", "Ébano & Bronce", PALETTE_DARK, 4.9),
  makeCV("R4-CV-007", "Rayo Ámbar", "Oscuros", "Base negro profundo energizada con destellos tácticos amarillo ámbar.", "Negro & Ámbar", PALETTE_DARK, 5.0),
  makeCV("R4-CV-008", "Brasa Nocturna", "Oscuros", "Negro mate con partículas incandescentes cobre y rojo fuego en 4K.", "Negro & Brasa", PALETTE_RED, 5.0),
  makeCV("R4-CV-009", "Patria Vinotinto", "Oscuros", "Borgoña oscuro táctico con banda tricolor vibrante en manga izquierda.", "Vinotinto & Tricolor", PALETTE_RED, 5.0),
  makeCV("R4-CV-010", "Sombra Carmesí", "Oscuros", "Camuflado negro mate con paneles laterales rojo carmesí de alto contraste.", "Negro & Carmesí", PALETTE_RED, 4.9),
  makeCV("R4-CV-011", "Borgoña Nocturno", "Oscuros", "Degradado táctico desde negro superior hacia vinotinto oscuro granulado.", "Negro & Vinotinto", PALETTE_RED, 4.9),
  makeCV("R4-CV-012", "Cobalto Sombra", "Oscuros", "Negro mate atravesado por diagonales azul zafiro nocturno de precisión.", "Negro & Zafiro", PALETTE_BLUE, 4.9),
  makeCV("R4-CV-013", "Escuadrón Acero", "Oscuros", "Negro y plata con gráfica aeronáutica táctica de alto impacto visual.", "Negro & Plata", PALETTE_DARK, 5.0),
  makeCV("R4-CV-014", "Ávila Neblina", "Oscuros", "Degradado diagonal carbón hacia plata clara, ideal para equipos corporativos.", "Carbón & Plata", PALETTE_DARK, 4.9),

  // === 2. AZULES (9) ===
  makeCV("R4-CV-015", "Atlántico Profundo", "Azules", "Azul marino oscuro con trazos vectoriales tono sobre tono y capucha técnica.", "Azul Naval", PALETTE_BLUE, 4.9),
  makeCV("R4-CV-016", "Zafiro Topográfico", "Azules", "Azul marino profundo con curvas topográficas sutiles en sublimación 4K.", "Azul Naval", PALETTE_BLUE, 4.9),
  makeCV("R4-CV-017", "Relámpago Naval", "Azules", "Azul marino intenso con destellos diagonales en celeste eléctrico.", "Azul & Celeste", PALETTE_BLUE, 5.0),
  makeCV("R4-CV-018", "Acero Atlántico", "Azules", "Azul petróleo y celeste ártico en trama digital pixelada de alta precisión.", "Azul Petróleo", PALETTE_BLUE, 4.9),
  makeCV("R4-CV-019", "Costa Naval Pro", "Azules", "Sublimado pixelado digital en azul rey y marino con protección cortaviento.", "Azul Naval", PALETTE_BLUE, 5.0),
  makeCV("R4-CV-020", "Cobalto Eléctrico", "Azules", "Azul rey vibrante con cortes geométricos profundos de alto dinamismo.", "Azul Cobalto", PALETTE_BLUE, 5.0),
  makeCV("R4-CV-021", "Horizonte Celeste", "Azules", "Azul marino con haz diagonal eléctrico hacia celeste ártico ultraligero.", "Azul & Celeste", PALETTE_BLUE, 4.9),
  makeCV("R4-CV-022", "Patria Impulso", "Azules", "Azul rey profundo atravesado por pinceladas dinámicas en tonos tricolor.", "Azul & Tricolor", PALETTE_BLUE, 5.0),
  makeCV("R4-CV-023", "Estrellas Soberanas", "Azules", "Edición especial en azul real con arco de 8 estrellas y destello tricolor.", "Azul Soberano", PALETTE_BLUE, 5.0),

  // === 3. VERDES (9) ===
  makeCV("R4-CV-024", "Topografía Selva", "Verdes", "Verde bosque profundo con líneas topográficas militares tono sobre tono.", "Verde Selva", PALETTE_GREEN, 5.0),
  makeCV("R4-CV-025", "Selva Nocturna", "Verdes", "Camuflado bosque profundo en verde oscuro y negro para terreno exigente.", "Verde Selva", PALETTE_GREEN, 5.0),
  makeCV("R4-CV-026", "Jaguar Bosque", "Verdes", "Camuflado táctico de selva en verde musgo, oliva intenso y carbón.", "Verde Selva", PALETTE_GREEN, 4.9),
  makeCV("R4-CV-027", "Tepuy Sombrío", "Verdes", "Degradado negro táctico hacia verde musgo militar con costuras reforzadas.", "Verde Musgo", PALETTE_GREEN, 4.9),
  makeCV("R4-CV-028", "Amazonas Élite", "Verdes", "Camuflado táctico selva en verde oliva y carbón resistente al roce y lavados.", "Verde Selva", PALETTE_GREEN, 4.9),
  makeCV("R4-CV-029", "Orinoco Digital", "Verdes", "Trama digital en oliva, musgo y tierra seca de secado rápido.", "Oliva Digital", PALETTE_GREEN, 4.9),
  makeCV("R4-CV-030", "Delta Camo", "Verdes", "Camuflado digital selva-tierra en oliva, marrón táctico y arena.", "Oliva & Tierra", PALETTE_GREEN, 5.0),
  makeCV("R4-CV-031", "Tierra Olivo", "Verdes", "Verde oliva seco y piedra con trazos angulares de estilo táctico moderno.", "Oliva & Piedra", PALETTE_GREEN, 4.9),
  makeCV("R4-CV-032", "Salvia Diagonal", "Verdes", "Verde salvia claro con franja diagonal negra y línea reflectiva sutil.", "Verde Salvia", PALETTE_GREEN, 4.8),

  // === 4. CLAROS / ARENA & COLORES FUERTES (8) ===
  makeCV("R4-CV-033", "Sierra Nevada", "Claros", "Blanco ártico con trama angular gris hielo y cierre frontal contrastado.", "Blanco Ártico", PALETTE_LIGHT, 4.9),
  makeCV("R4-CV-034", "Arena Blindada", "Claros", "Camuflado digital desierto en tonos arena y coyote para jornadas al aire libre.", "Arena Desierto", PALETTE_LIGHT, 5.0),
  makeCV("R4-CV-035", "Volcán Carbón", "Fuertes", "Base negro mate atravesada por fractales rojo rubí de alto impacto.", "Negro & Rubí", PALETTE_RED, 4.9),
  makeCV("R4-CV-036", "Rubí Halftone", "Fuertes", "Hombros negros fundidos sobre rojo carmesí con trama halftone de precisión.", "Carmesí & Negro", PALETTE_RED, 5.0),
  makeCV("R4-CV-037", "Furia Escarlata", "Fuertes", "Hombros negros fundidos sobre torso rojo escarlata texturizado 4K.", "Escarlata & Negro", PALETTE_RED, 4.9),
  makeCV("R4-CV-038", "Vinotinto Táctico", "Fuertes", "Camuflado angular en vinotinto institucional y rojo profundo mate.", "Vinotinto", PALETTE_RED, 5.0),
  makeCV("R4-CV-039", "Pulso Circuito", "Fuertes", "Diseño asimétrico negro y rojo vivo con gráfica cibernética de precisión.", "Rojo & Negro", PALETTE_RED, 4.9),
  makeCV("R4-CV-040", "Fuego Vector", "Fuertes", "Rojo vibrante integral con cortes geométricos oscuros de alto impacto visual.", "Rojo Intenso", PALETTE_RED, 5.0),
];

/** Chaquetas Cuello Mao y Cuello Presentación ($69,99 BCV, listas para sumar fotos luego) */
export const CHAQUETAS_OTRAS: CatalogProduct[] = [
  {
    id: "r4-cm-001",
    code: "R4-CM-001",
    name: "Cuello Mao Táctico",
    category: "Cuello Mao",
    subType: "cuello-mao",
    description: "Chaqueta limpia con cuello mao estructurado, sublimación integral 4K y bolsillos ocultos.",
    price: 69.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Personalizable",
    basePalette: PALETTE_DARK.base,
    allowedTones: PALETTE_DARK.tones,
  },
  {
    id: "r4-cm-002",
    code: "R4-CM-002",
    name: "Cuello Mao Institucional",
    category: "Cuello Mao",
    subType: "cuello-mao",
    description: "Corte ejecutivo y deportivo en tela micro-ripstop ideal para delegaciones y unidades.",
    price: 69.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Azul Naval",
    basePalette: PALETTE_BLUE.base,
    allowedTones: PALETTE_BLUE.tones,
  },
  {
    id: "r4-cm-003",
    code: "R4-CM-003",
    name: "Cuello Mao Comando",
    category: "Cuello Mao",
    subType: "cuello-mao",
    description: "Cierre completo reforzado con cuello alto limpio para lucir insignias y bordados.",
    price: 69.99,
    rating: 5.0,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Verde Selva",
    basePalette: PALETTE_GREEN.base,
    allowedTones: PALETTE_GREEN.tones,
  },
  {
    id: "r4-cm-004",
    code: "R4-CM-004",
    name: "Cuello Mao Vinotinto",
    category: "Cuello Mao",
    subType: "cuello-mao",
    description: "Acabado sobrio en tonos vinotinto y carbón listo para personalización integral.",
    price: 69.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Vinotinto",
    basePalette: PALETTE_RED.base,
    allowedTones: PALETTE_RED.tones,
  },
  {
    id: "r4-cp-001",
    code: "R4-CP-001",
    name: "Presentación Oficial Élite",
    category: "Cuello Presentación",
    subType: "cuello-presentacion",
    description: "Chaqueta de presentación con cuello doblado clásico para actos, viajes y representación.",
    price: 69.99,
    rating: 5.0,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Negro & Grafito",
    basePalette: PALETTE_DARK.base,
    allowedTones: PALETTE_DARK.tones,
  },
  {
    id: "r4-cp-002",
    code: "R4-CP-002",
    name: "Presentación Naval Pro",
    category: "Cuello Presentación",
    subType: "cuello-presentacion",
    description: "Silueta limpia en azul marino de alta presencia con tejido transpirable premium.",
    price: 69.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Azul Naval",
    basePalette: PALETTE_BLUE.base,
    allowedTones: PALETTE_BLUE.tones,
  },
  {
    id: "r4-cp-003",
    code: "R4-CP-003",
    name: "Presentación Deporte Militar",
    category: "Cuello Presentación",
    subType: "cuello-presentacion",
    description: "Diseñada para delegaciones deportivas militares con ajuste ligero y secado rápido.",
    price: 69.99,
    rating: 5.0,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Verde Selva",
    basePalette: PALETTE_GREEN.base,
    allowedTones: PALETTE_GREEN.tones,
  },
  {
    id: "r4-cp-004",
    code: "R4-CP-004",
    name: "Presentación Corporativa",
    category: "Cuello Presentación",
    subType: "cuello-presentacion",
    description: "Estética impecable para empresas e instituciones con personalización en 5 zonas.",
    price: 69.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Blanco Ártico",
    basePalette: PALETTE_LIGHT.base,
    allowedTones: PALETTE_LIGHT.tones,
  },
];

/** Calzado Deportivo A1WIN ($69,99 tachado → $55,00 BCV) con las 3 combinaciones oficiales en la misma cápsula */
export interface SneakerVariant {
  id: string;
  code: string;
  label: string;
  shortLabel: string;
  upperHex: string;
  soleHex: string;
  tintHex: string;
  image: string;
  swatches: ColorSwatch[];
}

export const CALZADO_A1WIN = {
  id: "a1win-pro",
  name: "Calzado A1WIN Pro",
  description: "Tejido knit ultraligero transpirable, suela ergonómica antideslizante y confort diario o deportivo.",
  compareAtPrice: 69.99,
  price: 55.0,
  rating: 4.9,
  sizes: [...SHOE_SIZES],
  variants: [
    {
      id: "negro-negra",
      code: "R4-A1W-NN",
      label: "Negro · Suela Negra",
      shortLabel: "Negro / Negra",
      upperHex: "#141518",
      soleHex: "#141518",
      tintHex: "#27272a",
      image: asset("images/calzado/a1win-negro-suela-negra-v2.webp"),
      swatches: [
        { name: "Knit Negro", hex: "#141518", code: "A1W-BK" },
        { name: "Suela Negra", hex: "#1d1e22", code: "SOLE-BK" },
      ],
    },
    {
      id: "negro-blanca",
      code: "R4-A1W-NB",
      label: "Negro · Suela Blanca",
      shortLabel: "Negro / Blanca",
      upperHex: "#141518",
      soleHex: "#f8fafc",
      tintHex: "#3f3f46",
      image: asset("images/calzado/a1win-negro-suela-blanca-v2.webp"),
      swatches: [
        { name: "Knit Negro", hex: "#141518", code: "A1W-BK" },
        { name: "Suela Blanca", hex: "#f8fafc", code: "SOLE-WH" },
      ],
    },
    {
      id: "azul-blanca",
      code: "R4-A1W-AB",
      label: "Azul · Suela Blanca",
      shortLabel: "Azul / Blanca",
      upperHex: "#183e91",
      soleHex: "#f8fafc",
      tintHex: "#1d4ed8",
      image: asset("images/calzado/a1win-azul-suela-blanca-v2.webp"),
      swatches: [
        { name: "Knit Azul Naval", hex: "#183e91", code: "A1W-BL" },
        { name: "Suela Blanca", hex: "#f8fafc", code: "SOLE-WH" },
      ],
    },
  ] as SneakerVariant[],
};

/** Franelas RangoT4 ($24,99 BCV · listas para selección de tallas y carrito) */
export const FRANELAS_CATALOGO: CatalogProduct[] = [
  // Manga Corta
  {
    id: "r4-fc-001",
    code: "R4-FC-001",
    name: "Franela Dry-Fit Táctica",
    category: "Manga Corta",
    subType: "manga-corta",
    description: "Manga corta en micro-malla deportiva transpirable con sublimación total 4K.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Negro & Grafito",
    basePalette: PALETTE_DARK.base,
    allowedTones: PALETTE_DARK.tones,
  },
  {
    id: "r4-fc-002",
    code: "R4-FC-002",
    name: "Franela Institucional Pro",
    category: "Manga Corta",
    subType: "manga-corta",
    description: "Cuello redondo reforzado de secado rápido ideal para equipos y dotaciones.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Azul Naval",
    basePalette: PALETTE_BLUE.base,
    allowedTones: PALETTE_BLUE.tones,
  },
  {
    id: "r4-fc-003",
    code: "R4-FC-003",
    name: "Franela Comando Selva",
    category: "Manga Corta",
    subType: "manga-corta",
    description: "Confección ligera y suave para entrenamiento militar y actividades al aire libre.",
    price: 24.99,
    rating: 5.0,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Verde Selva",
    basePalette: PALETTE_GREEN.base,
    allowedTones: PALETTE_GREEN.tones,
  },
  {
    id: "r4-fc-004",
    code: "R4-FC-004",
    name: "Franela Deporte Vinotinto",
    category: "Manga Corta",
    subType: "manga-corta",
    description: "Color vivo y duradero que mantiene su intensidad bajo el sol y cada lavado.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Vinotinto",
    basePalette: PALETTE_RED.base,
    allowedTones: PALETTE_RED.tones,
  },
  // Manga Larga
  {
    id: "r4-fl-001",
    code: "R4-FL-001",
    name: "Manga Larga UV-50 Táctica",
    category: "Manga Larga",
    subType: "manga-larga",
    description: "Protección solar UV-50 con tela fresca de alto rendimiento para campo y agua.",
    price: 24.99,
    rating: 5.0,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Negro & Grafito",
    basePalette: PALETTE_DARK.base,
    allowedTones: PALETTE_DARK.tones,
  },
  {
    id: "r4-fl-002",
    code: "R4-FL-002",
    name: "Manga Larga Naval Pro",
    category: "Manga Larga",
    subType: "manga-larga",
    description: "Corte anatómico con mangas largas personalizables a lo largo con nombre o unidad.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Azul Naval",
    basePalette: PALETTE_BLUE.base,
    allowedTones: PALETTE_BLUE.tones,
  },
  {
    id: "r4-fl-003",
    code: "R4-FL-003",
    name: "Manga Larga Terreno",
    category: "Manga Larga",
    subType: "manga-larga",
    description: "Tejido elástico en 4 direcciones con costuras planas reforzadas.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Verde Selva",
    basePalette: PALETTE_GREEN.base,
    allowedTones: PALETTE_GREEN.tones,
  },
  {
    id: "r4-fl-004",
    code: "R4-FL-004",
    name: "Manga Larga Corporativa",
    category: "Manga Larga",
    subType: "manga-larga",
    description: "Sublimación full print personalizable para eventos, carreras y empresas.",
    price: 24.99,
    rating: 4.8,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Blanco Ártico",
    basePalette: PALETTE_LIGHT.base,
    allowedTones: PALETTE_LIGHT.tones,
  },
  // Sin Manga
  {
    id: "r4-fs-001",
    code: "R4-FS-001",
    name: "Sin Manga Training Élite",
    category: "Sin Manga",
    subType: "sin-manga",
    description: "Franela sin manga ultraligera para gimnasio, running y entrenamiento táctico.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Negro & Grafito",
    basePalette: PALETTE_DARK.base,
    allowedTones: PALETTE_DARK.tones,
  },
  {
    id: "r4-fs-002",
    code: "R4-FS-002",
    name: "Sin Manga Atlético Naval",
    category: "Sin Manga",
    subType: "sin-manga",
    description: "Sisa ergonómica de máxima ventilación y secado instantáneo.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Azul Naval",
    basePalette: PALETTE_BLUE.base,
    allowedTones: PALETTE_BLUE.tones,
  },
  {
    id: "r4-fs-003",
    code: "R4-FS-003",
    name: "Sin Manga Comando",
    category: "Sin Manga",
    subType: "sin-manga",
    description: "Micro-fibra fresca con sublimación 4K resistente al sudor intenso.",
    price: 24.99,
    rating: 5.0,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Verde Selva",
    basePalette: PALETTE_GREEN.base,
    allowedTones: PALETTE_GREEN.tones,
  },
  {
    id: "r4-fs-004",
    code: "R4-FS-004",
    name: "Sin Manga Escarlata Pro",
    category: "Sin Manga",
    subType: "sin-manga",
    description: "Alto impacto visual para equipos competitivos, 100% confeccionada en Venezuela.",
    price: 24.99,
    rating: 4.9,
    sizes: [...ADULT_SIZES],
    frontImage: null,
    backImage: null,
    zoomImage: null,
    colorFamily: "Rojo Intenso",
    basePalette: PALETTE_RED.base,
    allowedTones: PALETTE_RED.tones,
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

const TEXTURE_SPECS: { name: string; family: string; swatches: ColorSwatch[] }[] = [
  {"name": "Blanco glaciar", "family": "Blanco y gris", "swatches": [{"name": "Blanco", "hex": "#fcfcfc", "code": "TX-01A"}, {"name": "Plata", "hex": "#c0c0c0", "code": "TX-01B"}, {"name": "Gris", "hex": "#929292", "code": "TX-01C"}]},
  {"name": "Azul eléctrico", "family": "Azul intenso", "swatches": [{"name": "Azul eléctrico", "hex": "#144cbd", "code": "TX-02A"}, {"name": "Azul rey", "hex": "#0c3ba7", "code": "TX-02B"}, {"name": "Azul oscuro", "hex": "#022673", "code": "TX-02C"}]},
  {"name": "Azul petróleo oscuro", "family": "Azul petróleo", "swatches": [{"name": "Azul petróleo", "hex": "#152a3c", "code": "TX-03A"}, {"name": "Azul noche", "hex": "#0b1a2a", "code": "TX-03B"}, {"name": "Azul casi negro", "hex": "#08111c", "code": "TX-03C"}]},
  {"name": "Arena pixelada", "family": "Arena y beige", "swatches": [{"name": "Arena clara", "hex": "#e2d4c9", "code": "TX-04A"}, {"name": "Beige", "hex": "#beaa93", "code": "TX-04B"}, {"name": "Topo", "hex": "#ad9784", "code": "TX-04C"}]},
  {"name": "Dunas beige", "family": "Beige y arena", "swatches": [{"name": "Beige claro", "hex": "#d9c7b8", "code": "TX-05A"}, {"name": "Arena", "hex": "#c4b19b", "code": "TX-05B"}, {"name": "Topo", "hex": "#a99682", "code": "TX-05C"}]},
  {"name": "Oliva grafito", "family": "Oliva oscuro", "swatches": [{"name": "Oliva", "hex": "#535649", "code": "TX-06A"}, {"name": "Oliva grisáceo", "hex": "#404436", "code": "TX-06B"}, {"name": "Grafito oliva", "hex": "#24261c", "code": "TX-06C"}]},
  {"name": "Verde bosque", "family": "Verde bosque", "swatches": [{"name": "Verde bosque", "hex": "#3d533c", "code": "TX-07A"}, {"name": "Verde musgo", "hex": "#233822", "code": "TX-07B"}, {"name": "Verde profundo", "hex": "#14231a", "code": "TX-07C"}]},
  {"name": "Cobre quemado", "family": "Cobre y marrón", "swatches": [{"name": "Cobre quemado", "hex": "#7c3201", "code": "TX-08A"}, {"name": "Marrón cobre", "hex": "#642802", "code": "TX-08B"}, {"name": "Marrón oscuro", "hex": "#451b01", "code": "TX-08C"}]},
  {"name": "Negro carbón", "family": "Negro y gris", "swatches": [{"name": "Carbón", "hex": "#181818", "code": "TX-09A"}, {"name": "Negro suave", "hex": "#0f0f0f", "code": "TX-09B"}, {"name": "Negro", "hex": "#000000", "code": "TX-09C"}]},
  {"name": "Azul marino", "family": "Azul marino", "swatches": [{"name": "Azul marino", "hex": "#0e2649", "code": "TX-10A"}, {"name": "Azul noche", "hex": "#091c3a", "code": "TX-10B"}, {"name": "Azul profundo", "hex": "#061529", "code": "TX-10C"}]},
  {"name": "Rojo carmesí", "family": "Rojo y granate", "swatches": [{"name": "Rojo carmesí", "hex": "#a80110", "code": "TX-11A"}, {"name": "Rojo oscuro", "hex": "#75020b", "code": "TX-11B"}, {"name": "Granate", "hex": "#3d0002", "code": "TX-11C"}]},
  {"name": "Marrón oscuro", "family": "Marrón y negro", "swatches": [{"name": "Marrón oscuro", "hex": "#251812", "code": "TX-12A"}, {"name": "Café", "hex": "#1b110c", "code": "TX-12B"}, {"name": "Marrón negruzco", "hex": "#120c07", "code": "TX-12C"}]},
  {"name": "Blanco nieve", "family": "Blanco y gris claro", "swatches": [{"name": "Blanco", "hex": "#ffffff", "code": "TX-13A"}, {"name": "Blanco humo", "hex": "#ebebeb", "code": "TX-13B"}, {"name": "Gris claro", "hex": "#dbdbdb", "code": "TX-13C"}]},
  {"name": "Verde profundo", "family": "Verde oscuro", "swatches": [{"name": "Verde oscuro", "hex": "#15231d", "code": "TX-14A"}, {"name": "Verde pino", "hex": "#0e1b16", "code": "TX-14B"}, {"name": "Verde casi negro", "hex": "#09120f", "code": "TX-14C"}]},
  {"name": "Negro azulado", "family": "Negro y azul grisáceo", "swatches": [{"name": "Azul grafito", "hex": "#171b23", "code": "TX-15A"}, {"name": "Grafito oscuro", "hex": "#0c0e13", "code": "TX-15B"}, {"name": "Negro", "hex": "#010101", "code": "TX-15C"}]},
];

/** 15 vistas previas de Texturas Exclusivas VIP */
export const TEXTURAS_EXCLUSIVAS: ExclusiveTextureProduct[] = TEXTURE_SPECS.map((spec, i) => {
  const num = String(i + 1).padStart(2, "0");
  return {
    id: `tx-${num}`,
    code: `R4-TX-${num}`,
    name: spec.name,
    description: "Textura VIP de sublimación 4K exclusiva RangoT4.",
    price: 13,
    rating: 5.0,
    src: asset(`images/texturas/tex_${num}.webp`),
    colorFamily: spec.family,
    basePalette: spec.swatches,
    allowedTones: [
      { id: "original", label: `${spec.name} (Original VIP)`, swatches: spec.swatches },
    ],
  };
});

/** Busca la paleta base y variantes permitidas de cualquier chaqueta, calzado, franela o textura VIP */
export function getProductColorConfig(code: string) {
  const allProducts = [...CATALOGO_MODELOS, ...CHAQUETAS_OTRAS, ...FRANELAS_CATALOGO];
  const found = allProducts.find((p) => p.code === code);
  if (found) return { colorFamily: found.colorFamily, basePalette: found.basePalette, allowedTones: found.allowedTones };

  const shoe = CALZADO_A1WIN.variants.find((v) => v.code === code);
  if (shoe) {
    return {
      colorFamily: shoe.label,
      basePalette: shoe.swatches,
      allowedTones: CALZADO_A1WIN.variants.map((v) => ({
        id: v.id,
        label: v.label,
        swatches: v.swatches,
      })),
    };
  }

  const tex = TEXTURAS_EXCLUSIVAS.find((t) => t.code === code);
  if (tex) return { colorFamily: tex.colorFamily, basePalette: tex.basePalette, allowedTones: tex.allowedTones };

  const fallback = CATALOGO_MODELOS[0];
  return { colorFamily: fallback.colorFamily, basePalette: fallback.basePalette, allowedTones: fallback.allowedTones };
}
