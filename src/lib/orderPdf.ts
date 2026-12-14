import { jsPDF } from "jspdf";
import { groupCartItems, type CartItem, type ModelColorOverride } from "@/context/CartContext";
import { getProductColorConfig } from "@/data/catalog";
import { getMilitaryRank } from "@/data/militaryRanks";
import type { JacketCustomization } from "@/components/site/JacketCustomizer";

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
  signature?: SignaturePayload | null;
  /** Miniaturas precargadas como JPEG DataURL por código de modelo para incrustarlas dentro del PDF */
  productImages?: Record<string, string>;
}

function fmtUSD(v: number) {
  return `$${v.toFixed(2).replace(".", ",")} BCV`;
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

/** Precarga todas las fotos reales de chaquetas/calzados/texturas del pedido para incrustarlas en el PDF final */
export async function preloadOrderPdfImages(data: OrderPdfData): Promise<Record<string, string>> {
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
  return map;
}

/** Construye el documento jsPDF completo con fotos reales de las prendas seleccionadas, facturación agrupada,
 *  paletas de sublimación, ficha de 5 zonas (cm + grados militares + orientación de mangas) y bloque de firma digital. */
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
    ["Cliente:", data.customerName || "Sin especificar"],
    ["Correo:", data.email || "Sin especificar"],
  ];
  const rightFields: [string, string][] = [
    ["Empresa / Unidad:", data.clientKind === "Empresa" ? data.companyName || "Por confirmar" : "Particular"],
    ["WhatsApp / Tel.:", data.phone || "Sin especificar"],
    ["Total de prendas:", `${totalUnits.toLocaleString("es-VE")} unidad(es)`],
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

  y += 24;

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
    doc.text(fmtUSD(m.subtotal), W - M - 2.5, y + 2, { align: "right" });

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
  doc.roundedRect(W - M - 68, y - 2, 68, 10, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(197, 255, 51);
  doc.text(`TOTAL FACTURACIÓN: ${fmtUSD(data.estimatedTotal)}`, W - M - 4, y + 4.5, { align: "right" });
  if (data.texture) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(40, 42, 48);
    doc.text(`Textura VIP seleccionada: ${data.texture}`, M, y + 4.5);
  }
  y += 15;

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
        : `Sin logo cargado aún (escala reservada: ${c.leftChest.sizeCm} cm).`,
      img: c.leftChest.logoUrl,
    },
    {
      title: "Frente Derecho",
      detail: [
        c.rightChest.nameText.trim() ? `Nombre: "${c.rightChest.nameText.trim().toUpperCase()}" (1,3 cm de alto)` : "Sin nombre",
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
        .join(" · ") || "Espalda limpia sin aplicaciones adicionales.",
      img: c.back.logoUrl || c.back.lowerLogoUrl,
    },
    {
      title: "Manga Izquierda",
      detail:
        c.leftSleeve.mode === "logo"
          ? c.leftSleeve.logoUrl
            ? `Bandera/Logo (${c.leftSleeve.logoName || "cargado"}) · ${c.leftSleeve.logoSizeCm} cm a proporción.`
            : `Sin bandera/logo cargado (escala: ${c.leftSleeve.logoSizeCm} cm).`
          : `Texto a lo largo: "${c.leftSleeve.text.trim().toUpperCase() || "Por definir"}" · ${c.leftSleeve.textSizeCm} cm · Lectura ${c.leftSleeve.verticalDir === "down" ? "Hombro → Muñeca" : "Muñeca → Hombro"}.`,
      img: c.leftSleeve.mode === "logo" ? c.leftSleeve.logoUrl : null,
    },
    {
      title: "Manga Derecha",
      detail:
        c.rightSleeve.mode === "logo"
          ? c.rightSleeve.logoUrl
            ? `Bandera/Logo (${c.rightSleeve.logoName || "cargado"}) · ${c.rightSleeve.logoSizeCm} cm a proporción.`
            : `Sin bandera/logo cargado (escala: ${c.rightSleeve.logoSizeCm} cm).`
          : `Texto a lo largo: "${c.rightSleeve.text.trim().toUpperCase() || "Por definir"}" · ${c.rightSleeve.textSizeCm} cm · Lectura ${c.rightSleeve.verticalDir === "up" ? "Muñeca → Hombro" : "Hombro → Muñeca"}.`,
      img: c.rightSleeve.mode === "logo" ? c.rightSleeve.logoUrl : null,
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

  // === 5. FIRMA DIGITAL DE APROBACIÓN DEL CLIENTE ===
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
