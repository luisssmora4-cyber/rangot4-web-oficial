import { fmtEUR } from "@/lib/formatMoney";
import { jsPDF } from "jspdf";
import { groupCartItems, type CartItem, type ModelColorOverride } from "@/context/CartContext";
import { getProductColorConfig } from "@/data/catalog";
import { getMilitaryRank } from "@/data/militaryRanks";
import type { JacketCustomization } from "@/components/site/JacketCustomizer";
import type { TurntableAngle } from "@/components/site/JacketTryOn";

export interface SignaturePayload {
  kind: "draw" | "type" | "image" | "pdf";
  /** Imagen PNG/JPEG en DataURL lista para incrustar en la caja de firma del PDF */
  imageDataUrl?: string;
  /** Texto firmado o nombre del archivo PDF adjuntado */
  label: string;
  signedAt: string;
}

export interface OrderPdfData {
  folio: string;
  clientKind: "Personal" | "Empresa";
  customerName: string;
  companyName: string;
  email: string;
  phone: string;
  items: CartItem[];
  manualModelCode: string;
  manualModelName: string;
  manualModelImage?: string | null;
  manualQty: number;
  selectedSizes: string[];
  colorOverrides: Record<string, ModelColorOverride>;
  texture: string | null;
  customization: JacketCustomization;
  notes: string;
  estimatedTotal: number;
  bcvRate: number | null;
  bcvRateUpdatedAt: string | null;
  productionStart: string;
  requestedDelivery: string;
  isLargeOrder: boolean;
  signature?: SignaturePayload | null;
  /** Miniaturas precargadas como JPEG DataURL por código de modelo para incrustarlas dentro del PDF */
  productImages?: Record<string, string>;
  /** Maqueta frontal del modelo seleccionado con logos y nombre aplicados */
  customizationPreview?: string;
  /** Montajes fotográficos de la chaqueta blanca por ángulo (Frente, Espalda, Manga Izq., Manga Der.) */
  modelMontages?: Partial<Record<TurntableAngle, string>>;
}

export interface PdfImageBundle {
  productImages: Record<string, string>;
  customizationPreview?: string;
}



function safeAddImage(doc: jsPDF, dataUrl: string, x: number, y: number, w: number, h: number) {
  try {
    const fmt = dataUrl.includes("image/jpeg") || dataUrl.includes("image/jpg") ? "JPEG" : "PNG";
    doc.addImage(dataUrl, fmt, x, y, w, h, undefined, "FAST");
  } catch {
    // Si una imagen subida es SVG/WebP incompatible con jsPDF, se documenta por nombre sin romper el PDF
  }
}

/** Convierte cualquier imagen local (WebP/PNG/JPG) en JPEG DataURL limpio listo para incrustar en jsPDF */
function loadUrlAsJpeg(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    if (src.startsWith("data:image/jpeg") || src.startsWith("data:image/png")) return resolve(src);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const cw = 200;
        const ch = 240;
        const c = document.createElement("canvas");
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, cw, ch);
        const iw = Math.max(1, img.naturalWidth);
        const ih = Math.max(1, img.naturalHeight);
        const scale = Math.min((cw - 12) / iw, (ch - 12) / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        resolve(c.toDataURL("image/jpeg", 0.9));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

async function renderCustomizationPreview(data: OrderPdfData): Promise<string | undefined> {
  if (!data.manualModelImage) return undefined;
  const jacket = await loadImage(data.manualModelImage);
  if (!jacket) return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 750;
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;
  ctx.fillStyle = "#eef0f2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min((canvas.width - 18) / jacket.naturalWidth, (canvas.height - 18) / jacket.naturalHeight);
  const width = jacket.naturalWidth * scale;
  const height = jacket.naturalHeight * scale;
  ctx.drawImage(jacket, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);

  const c = data.customization;
  const drawLogo = async (url: string | null, x: number, y: number, size: number) => {
    if (!url) return;
    const logo = await loadImage(url);
    if (logo) ctx.drawImage(logo, x - size / 2, y - size / 2, size, size);
  };
  await drawLogo(c.leftChest.logoUrl, 0.635 * canvas.width, 0.385 * canvas.height, 78);
  await drawLogo(c.rightChest.logoUrl, 0.365 * canvas.width, 0.385 * canvas.height, 70);
  if (c.rightChest.nameText.trim()) {
    ctx.save();
    ctx.fillStyle = "#101114";
    ctx.font = "bold 17px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.rightChest.nameText.trim().toUpperCase().slice(0, 18), 0.365 * canvas.width, 0.415 * canvas.height);
    ctx.restore();
  }
  return canvas.toDataURL("image/jpeg", 0.9);
}

/** Precarga todas las fotos reales de chaquetas/calzados/texturas del pedido para incrustarlas en el PDF final */
export async function preloadOrderPdfImages(data: OrderPdfData): Promise<PdfImageBundle> {
  const entries: [string, string][] = [];
  const seen = new Set<string>();
  for (const it of data.items) {
    if (it.image && !seen.has(it.code)) {
      seen.add(it.code);
      entries.push([it.code, it.image]);
    }
  }
  if (entries.length === 0 && data.manualModelImage) {
    entries.push([data.manualModelCode, data.manualModelImage]);
  }
  const results = await Promise.all(
    entries.map(async ([code, src]) => [code, await loadUrlAsJpeg(src)] as const),
  );
  const map: Record<string, string> = {};
  for (const [code, dataUrl] of results) {
    if (dataUrl) map[code] = dataUrl;
  }
  return { productImages: map, customizationPreview: await renderCustomizationPreview(data) };
}

const ANGLE_META: { key: TurntableAngle; label: string }[] = [
  { key: "front", label: "VISTA FRENTE" },
  { key: "back", label: "VISTA ESPALDA" },
  { key: "left", label: "MANGA IZQUIERDA" },
  { key: "right", label: "MANGA DERECHA" },
];

/** Construye el documento jsPDF completo con fotos reales de las prendas seleccionadas, facturación agrupada,
 *  paletas de sublimación, ficha de 5 zonas (cm + grados militares + orientación de mangas), montajes del modelo
 *  real por ángulo y bloque de firma digital. */
export function buildOrderPdfDoc(data: OrderPdfData): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14;
  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > H - 22) {
      doc.addPage();
      y = 18;
    }
  };

  // === CABECERA EDITORIAL OSCURA ===
  doc.setFillColor(10, 10, 12);
  doc.rect(0, 0, W, 34, "F");
  doc.setFillColor(197, 255, 51);
  doc.rect(0, 34, W, 1.8, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("RANGOT4", M, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(197, 255, 51);
  doc.text("FICHA TÉCNICA Y FACTURACIÓN DE PEDIDO · HECHO EN VENEZUELA", M, 24);

  doc.setTextColor(210, 212, 218);
  doc.setFontSize(8.5);
  const dateStr = new Date().toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" });
  doc.text(`FOLIO: ${data.folio}`, W - M, 14, { align: "right" });
  doc.text(`FECHA: ${dateStr}`, W - M, 20.5, { align: "right" });
  doc.text("rangot4.com · +58 424-1218813", W - M, 27, { align: "right" });

  y = 44;

  // === 1. DATOS DEL CLIENTE ===
  doc.setTextColor(15, 15, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("1. DATOS DEL CLIENTE Y FACTURACIÓN", M, y);
  doc.setDrawColor(220, 222, 228);
  doc.line(M, y + 2, W - M, y + 2);
  y += 8;

  const grouped = groupCartItems(data.items);
  const totalUnits = grouped.length > 0 ? grouped.reduce((s, g) => s + g.totalQty, 0) : data.manualQty;

  doc.setFontSize(9);
  const leftFields: [string, string][] = [
    ["Modalidad:", data.clientKind],
    ["Cliente:", data.customerName || "Por confirmar"],
    ["Correo:", data.email || "Por confirmar"],
    ["WhatsApp / Tel.:", data.phone || "Por confirmar"],
  ];
  const rightFields: [string, string][] = [
    ["Empresa / Unidad:", data.clientKind === "Empresa" ? data.companyName || "Por confirmar" : "Particular"],
    ["Total de prendas:", `${totalUnits.toLocaleString("es-VE")} unidad(es)`],
    ["Inicio solicitado:", new Date(`${data.productionStart}T12:00:00`).toLocaleDateString("es-VE")],
    ["Entrega solicitada:", `${new Date(`${data.requestedDelivery}T12:00:00`).toLocaleDateString("es-VE")}${data.isLargeOrder ? " · En coordinación" : ""}`],
    ["Moneda:", "Euros (EUR)"],
  ];

  leftFields.forEach(([k, v], idx) => {
    const ry = y + idx * 6.2;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(90, 92, 98);
    doc.text(k, M, ry);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(18, 18, 22);
    doc.text(v.slice(0, 42), M + 28, ry);
  });

  rightFields.forEach(([k, v], idx) => {
    const ry = y + idx * 6.2;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(90, 92, 98);
    doc.text(k, W / 2 + 2, ry);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(18, 18, 22);
    doc.text(v.slice(0, 38), W / 2 + 34, ry);
  });

  y += 36;

  // === 2. PRENDAS (CON FOTO REAL DE REFERENCIA), TALLAS Y PALETA DE COLORES ===
  ensureSpace(44);
  doc.setTextColor(15, 15, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("2. PRENDAS SELECCIONADAS, TALLAS Y PALETA DE SUBLIMACIÓN", M, y);
  doc.setDrawColor(220, 222, 228);
  doc.line(M, y + 2, W - M, y + 2);
  y += 7;

  doc.setFillColor(242, 243, 246);
  doc.rect(M, y, W - M * 2, 7, "F");
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(65, 67, 74);
  doc.text("FOTO", M + 3, y + 4.8);
  doc.text("CÓDIGO / MODELO", M + 22, y + 4.8);
  doc.text("DESGLOSE DE TALLAS", M + 82, y + 4.8);
  doc.text("UDS", M + 142, y + 4.8);
  doc.text("SUBTOTAL", W - M - 2.5, y + 4.8, { align: "right" });
  y += 10;

  const modelList =
    grouped.length > 0
      ? grouped
      : [
          {
            code: data.manualModelCode,
            name: data.manualModelName,
            totalQty: data.manualQty,
            subtotal: data.estimatedTotal,
            entries: data.selectedSizes.map((s) => ({
              size: s,
              qty: Math.max(1, Math.round(data.manualQty / Math.max(1, data.selectedSizes.length))),
            })),
          },
        ];

  for (const m of modelList) {
    ensureSpace(26);
    const thumbData = data.productImages?.[m.code];

    // Recuadro blanco limpio con la foto real de referencia de la prenda seleccionada
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(218, 220, 226);
    doc.roundedRect(M + 1, y - 2.5, 16, 19, 1.5, 1.5, "FD");
    if (thumbData) {
      safeAddImage(doc, thumbData, M + 2, y - 1.5, 14, 17);
    } else {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.2);
      doc.setTextColor(150, 152, 160);
      doc.text(m.code.slice(0, 10), M + 9, y + 7.5, { align: "center" });
    }

    const sizeText = m.entries.map((e) => `${e.size} (${e.qty})`).join(" · ");
    const sizeLines = doc.splitTextToSize(sizeText, 56);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.8);
    doc.setTextColor(18, 18, 22);
    doc.text(`${m.code} · ${m.name}`.slice(0, 32), M + 22, y + 2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.1);
    doc.setTextColor(45, 47, 54);
    doc.text(sizeLines, M + 82, y + 2);

    doc.setFont("helvetica", "bold");
    doc.text(String(m.totalQty), M + 142, y + 2);
    doc.text(fmtEUR(m.subtotal), W - M - 2.5, y + 2, { align: "right" });

    // Paleta de sublimación debajo del nombre (a la derecha de la foto)
    const cfg = getProductColorConfig(m.code);
    const override = data.colorOverrides[m.code];
    const activeSwatches = override ? override.swatches : cfg.basePalette;
    const toneTag = override ? `Tono pedido: ${override.label}` : `Paleta base: ${cfg.colorFamily}`;

    const palY = y + Math.max(9, sizeLines.length * 4.2 + 4);
    doc.setFontSize(7.3);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(95, 98, 106);
    doc.text(toneTag.slice(0, 36), M + 22, palY);

    let sx = M + 82;
    for (const sw of activeSwatches.slice(0, 4)) {
      const hex = sw.hex.replace("#", "");
      const r = parseInt(hex.slice(0, 2), 16) || 30;
      const g = parseInt(hex.slice(2, 4), 16) || 30;
      const b = parseInt(hex.slice(4, 6), 16) || 30;
      doc.setFillColor(r, g, b);
      doc.setDrawColor(190, 192, 198);
      doc.rect(sx, palY - 2.6, 3.0, 3.0, "FD");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.6);
      doc.setTextColor(65, 67, 74);
      doc.text(sw.name.slice(0, 12), sx + 3.8, palY);
      sx += 24;
    }

    const blockH = Math.max(21, palY - y + 5.5);
    doc.setDrawColor(235, 236, 240);
    doc.line(M, y + blockH - 2.5, W - M, y + blockH - 2.5);
    y += blockH + 1;
  }

  // Bloque total facturación
  doc.setFillColor(12, 12, 16);
  doc.roundedRect(W - M - 88, y - 2, 88, 14, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.7);
  doc.setTextColor(197, 255, 51);
  doc.text(`TOTAL: ${fmtEUR(data.estimatedTotal)}`, W - M - 4, y + 3.5, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(235, 245, 220);

  if (data.texture) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(40, 42, 48);
    doc.text(`Textura VIP seleccionada: ${data.texture}`, M, y + 4.5);
  }
  y += 19;

  // === 3. ESPECIFICACIÓN DE 5 ZONAS (LOGOS, NOMBRES, GRADO MILITAR Y PROPORCIONES) ===
  ensureSpace(58);
  doc.setTextColor(15, 15, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("3. PERSONALIZACIÓN DE LOGOS, NOMBRES Y MEDIDAS (5 ZONAS)", M, y);
  doc.setDrawColor(220, 222, 228);
  doc.line(M, y + 2, W - M, y + 2);
  y += 8;

  const c = data.customization;
  const rank = getMilitaryRank(c.rightChest.rankId);

  const zonesSummary: { title: string; detail: string; img?: string | null }[] = [
    {
      title: "Frente Izquierdo",
      detail: c.leftChest.logoUrl
        ? `Logo cargado (${c.leftChest.logoName || "imagen"}) · Tamaño: ${c.leftChest.sizeCm} cm a proporción.`
        : `Espacio reservado para logotipo principal (escala: ${c.leftChest.sizeCm} cm).`,
      img: c.leftChest.logoUrl,
    },
    {
      title: "Frente Derecho",
      detail: [
        c.rightChest.nameText.trim()
          ? `Nombre: "${c.rightChest.nameText.trim().toUpperCase()}" (1,3 cm de alto)`
          : "Espacio opcional para nombre (1,3 cm)",
        rank.id !== "none" ? `Grado FANB: ${rank.label}` : "",
        c.rightChest.logoUrl ? `Logo adicional: ${c.rightChest.logoName || "cargado"} (${c.rightChest.logoSizeCm} cm)` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      img: c.rightChest.logoUrl,
    },
    {
      title: "Espalda + Inferior",
      detail: [
        c.back.logoUrl ? `Logo espalda (${c.back.sizeCm} cm)` : "",
        c.back.text.trim() ? `Texto espalda: "${c.back.text.trim().toUpperCase()}" (${c.back.sizeCm} cm)` : "",
        c.back.lowerLogoUrl || c.back.lowerText.trim()
          ? `Zona inferior (${c.back.lowerSizeCm} cm): ${c.back.lowerText.trim() || c.back.lowerLogoName || "Logo"}`
          : "",
      ]
        .filter(Boolean)
        .join(" · ") || "Espalda limpia estándar (escala disponible: 21 - 29 cm).",
      img: c.back.logoUrl || c.back.lowerLogoUrl,
    },
    {
      title: "Manga Izquierda",
      detail:
        [
          c.leftSleeve.logoUrl
            ? `Escudo/Bandera (${c.leftSleeve.logoName || "cargado"}) ${c.leftSleeve.logoSizeCm} cm`
            : "",
          c.leftSleeve.text.trim()
            ? `Texto a lo largo: "${c.leftSleeve.text.trim().toUpperCase()}" (${c.leftSleeve.textSizeCm} cm, ${c.leftSleeve.verticalDir === "down" ? "Hombro a Muneca" : "Muneca a Hombro"})`
            : "",
        ]
          .filter(Boolean)
          .join(" · ") || `Manga izquierda limpia (escudo ${c.leftSleeve.logoSizeCm} cm / texto ${c.leftSleeve.textSizeCm} cm disponibles).`,
      img: c.leftSleeve.logoUrl,
    },
    {
      title: "Manga Derecha",
      detail:
        [
          c.rightSleeve.logoUrl
            ? `Escudo/Bandera (${c.rightSleeve.logoName || "cargado"}) ${c.rightSleeve.logoSizeCm} cm`
            : "",
          c.rightSleeve.text.trim()
            ? `Texto a lo largo: "${c.rightSleeve.text.trim().toUpperCase()}" (${c.rightSleeve.textSizeCm} cm, ${c.rightSleeve.verticalDir === "up" ? "Muneca a Hombro" : "Hombro a Muneca"})`
            : "",
        ]
          .filter(Boolean)
          .join(" · ") || `Manga derecha limpia (escudo ${c.rightSleeve.logoSizeCm} cm / texto ${c.rightSleeve.textSizeCm} cm disponibles).`,
      img: c.rightSleeve.logoUrl,
    },
  ];

  for (const zs of zonesSummary) {
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(20, 20, 24);
    doc.text(zs.title, M, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(55, 58, 66);
    const maxW = zs.img ? W - M * 2 - 52 : W - M * 2 - 36;
    const lines = doc.splitTextToSize(zs.detail, maxW);
    doc.text(lines, M + 34, y);

    if (zs.img) {
      safeAddImage(doc, zs.img, W - M - 13, y - 3.5, 12, 12);
    }

    const stepH = Math.max(zs.img ? 12 : 7.5, lines.length * 4.3 + 2.5);
    doc.setDrawColor(238, 239, 243);
    doc.line(M, y + stepH - 3.2, W - M, y + stepH - 3.2);
    y += stepH;
  }

  // === 4. COMENTARIOS ADICIONALES ===
  if (data.notes.trim()) {
    ensureSpace(22);
    y += 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 15, 18);
    doc.text("4. COMENTARIOS E INDICACIONES ADICIONALES", M, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(40, 42, 48);
    const noteLines = doc.splitTextToSize(data.notes.trim(), W - M * 2);
    doc.text(noteLines, M, y);
    y += noteLines.length * 4.5 + 5;
  }

  // === 5. MONTAJE FOTOGRÁFICO DE LA CHAQUETA BLANCA POR ÁNGULO + PRENDA DE REFERENCIA ===
  const montageList = ANGLE_META.filter((m) => Boolean(data.modelMontages?.[m.key]));
  if (montageList.length > 0 || data.customizationPreview) {
    doc.addPage();
    y = 16;
    doc.setTextColor(15, 15, 18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("5. MONTAJE DE REFERENCIA POR ZONA (CHAQUETA BLANCA)", M, y);
    doc.setDrawColor(220, 222, 228);
    doc.line(M, y + 2, W - M, y + 2);
    y += 7;

    // Tarjeta compacta del diseño elegido + referencia de maqueta blanca
    const primaryThumb = data.productImages?.[data.manualModelCode];
    doc.setFillColor(247, 248, 250);
    doc.setDrawColor(218, 220, 226);
    doc.roundedRect(M, y, W - M * 2, 22, 2, 2, "FD");
    if (primaryThumb) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(M + 2.5, y + 2, 15, 18, 1.5, 1.5, "FD");
      safeAddImage(doc, primaryThumb, M + 3.2, y + 2.8, 13.5, 16.4);
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.2);
    doc.setTextColor(18, 20, 24);
    doc.text(`Prenda principal: ${data.manualModelName} (${data.manualModelCode})`, M + 22, y + 7.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(75, 78, 86);
    doc.text(
      "Maqueta blanca de referencia · Ubicación calibrada de logos, nombres, grados FANB y mangas por ángulo.",
      M + 22,
      y + 13.5,
    );
    if (data.isLargeOrder) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(102, 134, 12);
      doc.text("Pedido corporativo: fecha exacta coordinada directamente con taller.", M + 22, y + 18.5);
    }
    y += 26;

    if (montageList.length > 0) {
      // 2 vistas = 84×84 mm lado a lado; 3–4 vistas = 68×68 mm en 2×2 para que la firma entre en esta misma Página 2
      const twoByTwo = montageList.length > 2;
      const cardW = twoByTwo ? 68 : 84;
      const cardH = twoByTwo ? 68 : 84;
      const gapX = 10;
      const gapY = 6;
      const rowW = cardW * 2 + gapX;
      const startX = (W - rowW) / 2;

      montageList.forEach((entry, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = startX + col * (cardW + gapX);
        const cy = y + row * (cardH + gapY);
        const imgUrl = data.modelMontages?.[entry.key];
        doc.setFillColor(119, 119, 119);
        doc.setDrawColor(195, 198, 206);
        doc.roundedRect(cx, cy, cardW, cardH, 2, 2, "FD");
        if (imgUrl) {
          safeAddImage(doc, imgUrl, cx + 0.8, cy + 0.8, cardW - 1.6, cardH - 1.6);
        }
      });

      const totalRows = Math.ceil(montageList.length / 2);
      y += totalRows * (cardH + gapY) + 4;
    } else if (data.customizationPreview) {
      doc.setFillColor(247, 248, 250);
      doc.setDrawColor(218, 220, 226);
      doc.roundedRect(M, y, 102, 128, 2, 2, "FD");
      safeAddImage(doc, data.customizationPreview, M + 3, y + 2, 96, 124);
      y += 134;
    }
  }

  // === 6. FIRMA DIGITAL DE APROBACIÓN DEL CLIENTE ===
  ensureSpace(38);
  y += 3;
  doc.setFillColor(247, 248, 250);
  doc.setDrawColor(210, 213, 220);
  doc.roundedRect(M, y, W - M * 2, 30, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(20, 20, 24);
  doc.text("APROBACIÓN Y CONFORMIDAD DEL PEDIDO (FIRMA DEL CLIENTE)", M + 4, y + 6);

  if (data.signature) {
    if (data.signature.imageDataUrl) {
      safeAddImage(doc, data.signature.imageDataUrl, M + 5, y + 8.5, 58, 17);
    } else {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.setTextColor(25, 25, 32);
      doc.text(`Documento firmado: ${data.signature.label}`, M + 5, y + 18);
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(70, 74, 82);
    doc.text(`Firmado por: ${data.customerName}`, W - M - 4, y + 13, { align: "right" });
    doc.text(`Método: ${data.signature.label}`, W - M - 4, y + 18.5, { align: "right" });
    doc.text(`Fecha y hora: ${data.signature.signedAt}`, W - M - 4, y + 24, { align: "right" });
  } else {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(140, 144, 154);
    doc.text("Pendiente de firma del cliente antes de descargar y enviar a taller.", M + 5, y + 18);
  }

  // Pie de página
  doc.setDrawColor(225, 226, 232);
  doc.line(M, H - 15, W - M, H - 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(120, 122, 130);
  doc.text("Envía esta ficha firmada al +58 424-1218813 para activar producción y prueba de color.", M, H - 9.5);
  doc.text("RangoT4 Sportswear · Venezuela", W - M, H - 9.5, { align: "right" });

  return doc;
}

export function createOrderPdfBlob(data: OrderPdfData): Blob {
  return buildOrderPdfDoc(data).output("blob");
}

export function createOrderPdfBlobUrl(data: OrderPdfData): string {
  const doc = buildOrderPdfDoc(data);
  const blob = doc.output("blob");
  return URL.createObjectURL(blob);
}

export function downloadOrderPdf(data: OrderPdfData) {
  const doc = buildOrderPdfDoc(data);
  const safeName = (data.customerName || "Cliente").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 26);
  doc.save(`Ficha_Pedido_RangoT4_${safeName}_${data.folio}.pdf`);
}

/** Añade el comprobante como última página de la ficha firmada. */
export async function createOrderPdfWithReceipt(data:OrderPdfData,receipt:File):Promise<Blob> {
  const dataUrl=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(new Error("No se pudo leer el comprobante."));
    reader.readAsDataURL(receipt);
  });
  let imageData=dataUrl;
  if(receipt.type==="image/webp") {
    imageData=await new Promise<string>((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>{
        const canvas=document.createElement("canvas");
        const scale=Math.min(1,2600/Math.max(img.naturalWidth,img.naturalHeight));
        canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        const ctx=canvas.getContext("2d");
        if(!ctx){reject(new Error("No se pudo preparar el comprobante."));return;}
        ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL("image/jpeg",0.96));
      };
      img.onerror=()=>reject(new Error("El comprobante no es una imagen válida."));
      img.src=dataUrl;
    });
  }
  const doc=buildOrderPdfDoc(data);
  const format=imageData.startsWith("data:image/png")?"PNG":"JPEG";
  const image=doc.getImageProperties(imageData);
  if(!image.width || !image.height) throw new Error("No se pudo leer el tamaño del comprobante.");
  doc.addPage("a4","portrait");
  const w=doc.internal.pageSize.getWidth(),h=doc.internal.pageSize.getHeight();
  doc.setFillColor(10,10,12);doc.rect(0,0,w,29,"F");
  doc.setTextColor(197,255,51);doc.setFont("helvetica","bold");doc.setFontSize(15);
  doc.text("RANGOT4 | Comprobante de pago",14,18);
  const scale=Math.min((w-28)/image.width,(h-58)/image.height);
  const iw=image.width*scale, ih=image.height*scale;
  doc.addImage(imageData,format,(w-iw)/2,36+(h-58-ih)/2,iw,ih,undefined,"FAST");
  doc.setTextColor(100,100,110);doc.setFont("helvetica","normal");doc.setFontSize(9);
  doc.text(`Ficha ${data.folio} - Comprobante aportado por el cliente`,14,h-10);
  return doc.output("blob");
}
