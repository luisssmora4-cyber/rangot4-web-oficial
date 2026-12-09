import { jsPDF } from "jspdf";
import type { CartItem } from "@/context/CartContext";

export interface OrderPdfData {
  folio: string;
  customerName: string;
  email: string;
  phone: string;
  organization: string;
  orderType: string;
  colors: string;
  texture: string | null;
  sizesSummary: string;
  totalUnits: number;
  customization: string;
  notes: string;
  items: CartItem[];
  manualModel: string;
  estimatedTotal: number;
}

/** Genera y descarga una Ficha Oficial de Pedido RangoT4 en PDF editorial limpio. */
export function downloadOrderPdf(data: OrderPdfData) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 16;

  // Banda superior oscura editorial
  doc.setFillColor(10, 10, 12);
  doc.rect(0, 0, W, 38, "F");
  // Línea de acento verde fluorescente RangoT4
  doc.setFillColor(197, 255, 51);
  doc.rect(0, 38, W, 1.8, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("RANGOT4", M, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(197, 255, 51);
  doc.text("CONFECCIÓN TEXTIL PERSONALIZADA · 100% HECHA EN VENEZUELA", M, 26);

  doc.setTextColor(210, 210, 215);
  doc.setFontSize(9);
  const dateStr = new Date().toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" });
  doc.text(`FICHA DE PEDIDO: ${data.folio}`, W - M, 17, { align: "right" });
  doc.text(`FECHA: ${dateStr}`, W - M, 24, { align: "right" });
  doc.text("rangot4.com · +58 424-1218813", W - M, 31, { align: "right" });

  let y = 50;

  // Sección 1: Datos del cliente
  doc.setTextColor(15, 15, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("1. DATOS DEL CLIENTE", M, y);
  doc.setDrawColor(225, 225, 228);
  doc.line(M, y + 2, W - M, y + 2);
  y += 9;

  doc.setFontSize(9.5);
  const leftFields = [
    ["Cliente:", data.customerName || "Sin especificar"],
    ["Correo:", data.email || "Sin especificar"],
    ["Tipo de pedido:", data.orderType],
  ];
  const rightFields = [
    ["WhatsApp / Tel.:", data.phone || "Sin especificar"],
    ["Empresa / Unidad:", data.organization || "Particular"],
    ["Unidades totales:", String(data.totalUnits)],
  ];

  leftFields.forEach(([k, v], idx) => {
    const ry = y + idx * 7;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(90, 90, 96);
    doc.text(k, M, ry);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(18, 18, 22);
    doc.text(v.slice(0, 42), M + 30, ry);
  });

  rightFields.forEach(([k, v], idx) => {
    const ry = y + idx * 7;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(90, 90, 96);
    doc.text(k, W / 2 + 4, ry);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(18, 18, 22);
    doc.text(v.slice(0, 38), W / 2 + 38, ry);
  });

  y += 28;

  // Sección 2: Prendas del pedido
  doc.setTextColor(15, 15, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("2. DETALLE DE PRENDAS", M, y);
  doc.line(M, y + 2, W - M, y + 2);
  y += 8;

  if (data.items.length > 0) {
    // Cabecera de tabla
    doc.setFillColor(242, 242, 245);
    doc.rect(M, y, W - M * 2, 8, "F");
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(60, 60, 66);
    doc.text("CÓDIGO", M + 3, y + 5.5);
    doc.text("MODELO", M + 32, y + 5.5);
    doc.text("TALLA", M + 102, y + 5.5);
    doc.text("CANT.", M + 124, y + 5.5);
    doc.text("SUBTOTAL", W - M - 3, y + 5.5, { align: "right" });
    y += 12;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(18, 18, 22);
    for (const item of data.items) {
      doc.text(item.code, M + 3, y);
      doc.text(item.name.slice(0, 34), M + 32, y);
      doc.text(item.size, M + 102, y);
      doc.text(String(item.qty), M + 126, y);
      doc.text(`$${(item.qty * item.price).toFixed(2).replace(".", ",")}`, W - M - 3, y, { align: "right" });
      doc.setDrawColor(238, 238, 242);
      doc.line(M, y + 2.5, W - M, y + 2.5);
      y += 8;
    }

    // Total estimado
    y += 3;
    doc.setFillColor(12, 12, 15);
    doc.roundedRect(W - M - 66, y - 4, 66, 11, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(197, 255, 51);
    doc.text(`TOTAL EST.: $${data.estimatedTotal.toFixed(2).replace(".", ",")}`, W - M - 4, y + 3, { align: "right" });
    y += 16;
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(40, 40, 46);
    doc.text(`Modelo / Línea solicitada: ${data.manualModel || "Diseño personalizado a medida"}`, M, y + 4);
    doc.text(`Distribución de tallas: ${data.sizesSummary || "Por definir con asesoría C.L.E.O."}`, M, y + 11);
    y += 20;
  }

  // Sección 3: Especificaciones técnicas y acabados
  doc.setTextColor(15, 15, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("3. ESPECIFICACIONES DE CONFECCIÓN", M, y);
  doc.setDrawColor(225, 225, 228);
  doc.line(M, y + 2, W - M, y + 2);
  y += 9;

  const specs = [
    ["Colores deseados:", data.colors || "Según modelo base seleccionado"],
    ["Textura exclusiva:", data.texture || "Estándar del modelo"],
    ["Tallas seleccionadas:", data.sizesSummary || "Ver tabla de prendas"],
    ["Personalización:", data.customization],
  ];
  doc.setFontSize(9.5);
  for (const [k, v] of specs) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(90, 90, 96);
    doc.text(k, M, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(18, 18, 22);
    const lines = doc.splitTextToSize(v, W - M * 2 - 42);
    doc.text(lines, M + 42, y);
    y += Math.max(7, lines.length * 5.2 + 2);
  }

  if (data.notes.trim()) {
    y += 3;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(90, 90, 96);
    doc.text("Notas adicionales:", M, y);
    y += 5.5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 30, 36);
    const noteLines = doc.splitTextToSize(data.notes.trim(), W - M * 2);
    doc.text(noteLines, M, y);
  }

  // Pie de página
  const H = doc.internal.pageSize.getHeight();
  doc.setDrawColor(225, 225, 228);
  doc.line(M, H - 18, W - M, H - 18);
  doc.setFontSize(8.5);
  doc.setTextColor(120, 120, 128);
  doc.text("Envía esta ficha por WhatsApp al +58 424-1218813 para confirmar producción y prueba de color.", M, H - 11);
  doc.text("RangoT4 · Venezuela", W - M, H - 11, { align: "right" });

  const safeName = (data.customerName || "Cliente").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 26);
  doc.save(`Pedido_RangoT4_${safeName}.pdf`);
}
