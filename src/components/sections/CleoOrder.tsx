import { fmtEUR } from "@/lib/formatMoney";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, FileDown, Minus, Palette, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { INITIAL_CUSTOMIZATION, JacketCustomizer, type JacketCustomization } from "@/components/site/JacketCustomizer";
import {
  JacketTryOn,
  renderModelMontagesForPdf,
  type TurntableAngle,
} from "@/components/site/JacketTryOn";
import {
  ProductionCalendar,
  addBusinessDaysISO,
  formatDateShortVE,
  isBusinessDayISO,
  nextBusinessDayISO,
  hasCapacity,
  readPreviewReservations,
  PREVIEW_RESERVATIONS_KEY,
} from "@/components/site/ProductionCalendar";
import { PdfSignatureWorkflow, type PdfWorkflowStage } from "@/components/site/PdfSignatureWorkflow";
import { useCart } from "@/context/CartContext";
import {
  ADULT_SIZES,
  CATALOGO_MODELOS,
  getProductColorConfig,
  MAX_ORDER_QTY,
} from "@/data/catalog";
import { waJuanLink } from "@/data/site";
import { preloadOrderPdfImages, type OrderPdfData, type SignaturePayload } from "@/lib/orderPdf";
import { fetchCalendarSchedule, saveSignedOrderToSheets } from "@/lib/sheetsApi";
import { useInView } from "@/hooks/useInView";
import { canUseVercelApi } from "@/lib/sheetsApi";

/** Motor inteligente de respuestas de C.L.E.O. (consumido globalmente por CleoFloating) */
export function cleoReply(raw: string): { text: string; suggestedSize?: string; suggestColorPanel?: boolean } {
  const t = raw.toLowerCase();

  const mHeight = t.match(/1[.,](\d{2})/) || t.match(/(\d{3})\s*cm/);
  const mWeight = t.match(/(\d{2,3})\s*(kg|kilo)/);
  if (mHeight || mWeight) {
    let cm = 174;
    if (mHeight) cm = mHeight[0].includes("cm") ? Number(mHeight[1]) : 100 + Number(mHeight[1]);
    const kg = mWeight ? Number(mWeight[1]) : Math.round((cm - 100) * 0.96);
    const bmi = kg / Math.pow(cm / 100, 2);
    let size: string = "M";
    if (kg < 58 && cm < 166) size = "XS";
    else if (kg < 68 && cm < 173) size = "S";
    else if (kg < 78 && cm < 180) size = "M";
    else if (kg < 90 && cm < 187) size = "L";
    else if (kg < 102) size = "XL";
    else if (kg < 116) size = "2XL";
    else size = "3XL";
    if (bmi > 28 && size === "M") size = "L";
    if (bmi > 30 && size === "L") size = "XL";

    const holgado = /holgad|anch|oversiz|suelt/.test(t);
    if (holgado) {
      const idx = ADULT_SIZES.indexOf(size as (typeof ADULT_SIZES)[number]);
      if (idx >= 0 && idx < ADULT_SIZES.length - 1) size = ADULT_SIZES[idx + 1];
    }

    return {
      text: `Con ${cm} cm y ~${kg} kg tu talla ideal RangoT4 es **${size}**${holgado ? " (corte holgado)" : " (ajuste cómodo)"}. Ya la dejé marcada como sugerida en tu formulario de Pedido. Si la usarás sobre uniforme grueso, sube una talla.`,
      suggestedSize: size,
    };
  }

  if (/color|tono|azul|verde|negro|arena|paleta|cambiar/.test(t)) {
    return {
      text: "Cada prenda tiene su paleta oficial de sublimación calibrada para fidelidad de impresión, y puedes abrir **Cambiar colores** en el formulario de Pedido para elegir entre los tonos aprobados de esa misma familia cromática.",
      suggestColorPanel: true,
    };
  }

  if (/niñ|chamo|infantil|junior/.test(t)) {
    return {
      text: "Sí, confeccionamos tallas infantiles de la **6 a la 16** en la misma tela micro-ripstop sublimada 4K. Puedes elegirlas tanto en el catálogo como en tu ficha de pedido.",
    };
  }

  if (/cu[aá]nt|lote|mayor|5000|5\.000|empresa|m[ií]nimo/.test(t)) {
    return {
      text: "Trabajamos desde **1 sola unidad** hasta lotes institucionales de **5.000 prendas por modelo**. Puedes definir las cantidades exactas y las 5 zonas de personalización en la sección de Pedido.",
    };
  }

  if (/talla|medida|mido|peso/.test(t)) {
    return {
      text: "Dime tu **estatura y peso** (por ejemplo: *mido 1.78 y peso 82 kg*) y te indico al instante tu talla exacta RangoT4.",
    };
  }

  return {
    text: "¡Con gusto te ayudo! Puedo calcular tu talla exacta si me pasas tu estatura y peso, guiarte con precios en euros, tonos permitidos o conectarte directo con Juan para cotizaciones grandes.",
  };
}



/** 7 · Escenario Protagonista del Modelo Giratorio Lateralmente (SOLO a la izquierda, máximo énfasis)
 *  + Formulario Avanzado scrollable internamente a la derecha con facturación agrupada, paleta de sublimación,
 *  personalizador interactivo de 5 zonas sincronizado con el modelo, calendario visual de inicio/entrega,
 *  generación PDF con montajes reales por ángulo + ThinkingOrb y firma digital. */
export function CleoOrder() {
  const [ref, seen] = useInView<HTMLElement>(0.15);
  const bcvRate = null;
  const bcvUpdatedAt = null;
  const {
    items,
    groupedItems,
    updateQty,
    setQty,
    removeModel,
    totalQty,
    totalAmount,
    selectedTexture,
    recommendedSize,
    colorOverrides,
    setModelColorOverride,
  } = useCart();

  // === ESCENARIO IZQUIERDO: CHAQUETA BLANCA 360° (4 ÁNGULOS) + PERSONALIZADOR 5 ZONAS ===
  const [modelAngle, setModelAngle] = useState<TurntableAngle>("front");

  // === ESTADO DEL FORMULARIO AVANZADO ===
  const [clientKind, setClientKind] = useState<"Personal" | "Empresa">("Personal");
  const [customerName, setCustomerName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [manualModelCode, setManualModelCode] = useState(CATALOGO_MODELOS[0].code);
  const [manualQtyInput, setManualQtyInput] = useState("0");
  const manualQty = Number(manualQtyInput) || 0;
  const [selectedSizes, setSelectedSizes] = useState<string[]>(["L"]);
  const [colorPickerCode, setColorPickerCode] = useState<string | null>(null);
  const [customization, setCustomization] = useState<JacketCustomization>(INITIAL_CUSTOMIZATION);
  const [notes, setNotes] = useState("");
  const [formErr, setFormErr] = useState("");
  const [productionStart, setProductionStart] = useState(() => nextBusinessDayISO());
  const [requestedDelivery, setRequestedDelivery] = useState(() => addBusinessDaysISO(nextBusinessDayISO(), 10));

  // === FLUJO PDF + THINKING ORB PANTALLA COMPLETA + FIRMA ===
  const [pdfStage, setPdfStage] = useState<PdfWorkflowStage>("closed");
  const [pdfData, setPdfData] = useState<OrderPdfData | null>(null);

  useEffect(() => {
    if (recommendedSize) {
      setSelectedSizes([recommendedSize]);
    }
  }, [recommendedSize]);

  // Modelos activos para mostrar paletas de sublimación y referencia del modelo
  const manualModelObj = CATALOGO_MODELOS.find((m) => m.code === manualModelCode) ?? CATALOGO_MODELOS[0];
  const previewModelObj =
    groupedItems.length > 0
      ? CATALOGO_MODELOS.find((m) => m.code === groupedItems[0].code) ?? manualModelObj
      : manualModelObj;
  const paletteModels =
    groupedItems.length > 0
      ? groupedItems.map((g) => ({ code: g.code, name: g.name }))
      : [{ code: manualModelObj.code, name: manualModelObj.name }];

  const estimatedTotal = totalQty > 0 ? totalAmount : manualQty * manualModelObj.price;
  const orderQuantity = totalQty > 0 ? totalQty : manualQty;
  const isLargeOrder = false;
  const minDelivery = addBusinessDaysISO(productionStart, 10);

  useEffect(() => {
    if (requestedDelivery < minDelivery) setRequestedDelivery(minDelivery);
  }, [minDelivery, requestedDelivery]);

  const buildOrderMessage = (folio: string) => {
    const prendas = groupedItems.length > 0
      ? groupedItems.map(g=>`- ${g.name} (${g.code})\n  ${g.totalQty} unidades. ${g.entries.map(e=>`${e.size}: ${e.qty}`).join(", ")}`).join("\n")
      : `- ${manualModelObj.name} (${manualModelObj.code})\n  ${manualQty} unidades. Tallas: ${selectedSizes.join(", ")}`;
    return [
      "Hola Juan, comparto mi ficha técnica firmada.",
      `*FICHA TÉCNICA*\n${folio}`,
      `*CLIENTE*\n${customerName} - ${clientKind}${clientKind === "Empresa" && companyName ? `\n${companyName}` : ""}`,
      `*CONTACTO*\nCorreo: ${email}\nTeléfono: ${phone}`,
      `*PRENDAS*\n${prendas}`,
      `*PAGO*\nTotal estimado: ${fmtEUR(estimatedTotal)}`,
      `*PRODUCCIÓN*\nInicio: ${formatDateShortVE(productionStart)}\nEntrega estimada: ${formatDateShortVE(requestedDelivery)}`,
      selectedTexture ? `*TEXTURA VIP*\n${selectedTexture}` : "",
      notes.trim() ? `*COMENTARIOS*\n${notes.trim()}` : "",
    ].filter(Boolean).join("\n\n");
  };

  const handleGeneratePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderQuantity < 1) { setFormErr("Indica al menos una unidad para generar la ficha."); return; }
    if (!customerName.trim() || !email.trim() || !phone.trim()) {
      setFormErr("Completa tu nombre, correo y teléfono para compilar tu Ficha Oficial en PDF.");
      return;
    }
    if (clientKind === "Empresa" && !companyName.trim()) {
      setFormErr("Indica el nombre de tu empresa, unidad o institución para emitir la ficha.");
      return;
    }
    if (!isBusinessDayISO(productionStart)) {
      setFormErr("Selecciona un día hábil en el calendario para iniciar tu producción.");
      return;
    }
    if (!isBusinessDayISO(requestedDelivery) || requestedDelivery < minDelivery) {
      setFormErr(`Selecciona un día hábil de entrega desde el ${formatDateShortVE(minDelivery)} en adelante.`);
      return;
    }
    setFormErr("");

    const folio = `R4-${crypto.randomUUID().replace(/-/g,"").slice(0,12).toUpperCase()}`;
    const basePayload: OrderPdfData = {
      folio,
      clientKind,
      customerName: customerName.trim(),
      companyName: companyName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      items,
      manualModelCode: previewModelObj.code,
      manualModelName: previewModelObj.name,
      manualModelImage: previewModelObj.frontImage,
      manualQty,
      selectedSizes,
      colorOverrides,
      texture: selectedTexture,
      customization,
      notes,
      estimatedTotal,
      bcvRate,
      bcvRateUpdatedAt: bcvUpdatedAt,
      productionStart,
      requestedDelivery,
      isLargeOrder,
      signature: null,
    };
    setPdfData(basePayload);
    setPdfStage("generating");

    // Precarga en paralelo las fotos de prendas + montajes de la chaqueta blanca mientras corre ThinkingOrb
    const [pdfAssets, modelMontages] = await Promise.all([
      preloadOrderPdfImages(basePayload),
      renderModelMontagesForPdf(customization),
      new Promise((res) => window.setTimeout(res, 1650)),
    ]);
    setPdfData((prev) =>
      prev
        ? {
            ...prev,
            productImages: pdfAssets.productImages,
            customizationPreview: pdfAssets.customizationPreview,
            modelMontages,
          }
        : {
            ...basePayload,
            productImages: pdfAssets.productImages,
            customizationPreview: pdfAssets.customizationPreview,
            modelMontages,
          },
    );
    setPdfStage("preview");
  };

  const handleSigned = (sig: SignaturePayload) => {
    setPdfData(prev => prev ? { ...prev, signature: sig } : prev);
  };

  const prepareOrder = async () => {
    if (!pdfData?.signature) throw new Error("Firma la ficha antes de continuar.");
    if (!canUseVercelApi()) {
      const reservations = readPreviewReservations();
      if (reservations.some(r => r.folio === pdfData.folio)) return;
      if (!hasCapacity(pdfData.productionStart, reservations)) throw new Error("La fecha ya no tiene cupo. Elige otra fecha.");
      localStorage.setItem(PREVIEW_RESERVATIONS_KEY, JSON.stringify([...reservations, {
        folio: pdfData.folio, start: pdfData.productionStart, delivery: pdfData.requestedDelivery
      }]));
      window.dispatchEvent(new Event("r4:reservations"));
      return;
    }
    const schedule = await fetchCalendarSchedule();
    if (schedule?.source !== "google-sheets")
      throw new Error("La agenda compartida aún no está conectada.");
    const saved = await saveSignedOrderToSheets({
      folio: pdfData.folio, clientKind: pdfData.clientKind, customerName: pdfData.customerName,
      companyName: pdfData.companyName || "Particular", phone: pdfData.phone, email: pdfData.email,
      totalQty: orderQuantity, estimatedTotal: pdfData.estimatedTotal,
      productionStart: pdfData.productionStart, requestedDelivery: pdfData.requestedDelivery,
      summary: buildOrderMessage(pdfData.folio),
    });
    if (!saved) throw new Error("No se pudo reservar el cupo. Revisa la disponibilidad e inténtalo de nuevo.");
  };

  return (
    <section
      ref={ref}
      id="cleo"
      data-tone="dark"
      aria-label="Personalización y ficha de pedido RangoT4"
      className="relative z-10 w-full overflow-hidden bg-[#070709] px-3.5 pb-16 pt-16 text-white sm:min-h-[100svh] sm:px-8 sm:py-20"
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
        backgroundSize: "26px 26px",
      }}
    >
      <div className="relative mx-auto max-w-[1480px]">
        <header className="mb-4 text-center sm:mb-6">
          <Typed
            as="h2"
            start={seen}
            speed={16}
            segments={mdSegs("**Personaliza tu pedido** con vista real y ficha lista para producir.")}
            boldClass="font-bold text-white"
            lightClass="font-normal text-white/70"
            className="text-[clamp(1.4rem,2.5vw,2.2rem)] leading-tight tracking-[-0.03em]"
          />
          <p className="mt-1 text-xs text-white/60 sm:text-sm">
            Completa tus datos y prendas, ubica tus logos en la chaqueta blanca y elige tus fechas de producción.
          </p>
        </header>

        <form
          onSubmit={handleGeneratePdf}
          className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-5 lg:gap-y-0"
        >
          {/* ========================================================================
              MÓVIL: PASO 2 · ESCRITORIO: COLUMNA IZQUIERDA (CHAQUETA BLANCA + 5 ZONAS)
             ======================================================================== */}
          <div className="order-2 flex flex-col gap-3.5 lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <JacketTryOn
              product={previewModelObj}
              customization={customization}
              angle={modelAngle}
              onAngleChange={setModelAngle}
            />
            <JacketCustomizer value={customization} onChange={setCustomization} onZoneFocus={setModelAngle} />
          </div>

          {/* ========================================================================
              MÓVIL: PASO 1 · ESCRITORIO: COLUMNA DERECHA SUPERIOR (DATOS, PRENDAS Y COLORES)
             ======================================================================== */}
          <div className="order-1 overflow-hidden rounded-[24px] border border-white/14 bg-[#0d0e13]/95 shadow-2xl backdrop-blur-xl lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:rounded-t-[26px] lg:rounded-b-none lg:border-b-0">
            {/* Cabecera fija del formulario */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 px-4 py-3.5 sm:px-6 sm:py-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#c5ff33]">
                  Ficha avanzada de pedido y producción
                </span>
                <h3 className="mt-0.5 text-base font-bold tracking-tight text-white sm:text-xl">
                  Tus datos, prendas y colores
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {recommendedSize && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#c5ff33]/40 bg-[#c5ff33]/12 px-2.5 py-1 text-[11px] font-bold text-[#c5ff33]">
                    <Sparkles className="size-3" /> C.L.E.O.: {recommendedSize}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white/85">
                  <ShoppingBag className="size-3.5 text-[#c5ff33]" />
                  {totalQty > 0
                    ? `${totalQty.toLocaleString("es-VE")} ud(s) · ${fmtEUR(totalAmount)}`
                    : `${manualQty} ud(s) · ${fmtEUR(estimatedTotal)}`}
                </span>
              </div>
            </div>

            <div className="space-y-5 px-4 py-4 sm:px-6 sm:py-5">
              {/* 1. TIPO DE CLIENTE */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-white/75">Modalidad de pedido</span>
                <div className="grid grid-cols-2 gap-2">
                  {(["Personal", "Empresa"] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setClientKind(kind)}
                      className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition ${
                        clientKind === kind
                          ? "border-[#c5ff33] bg-[#c5ff33]/15 text-[#c5ff33]"
                          : "border-white/12 bg-white/[0.03] text-white/65 hover:border-white/30"
                      }`}
                    >
                      {kind === "Personal" ? "Pedido Personal" : "Empresa / Institución / Unidad"}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. DATOS DEL CLIENTE */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-white/70">Nombre del cliente *</span>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Carlos Mendoza"
                    className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>

                {clientKind === "Empresa" && (
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-white/70">Nombre de la empresa / unidad *</span>
                    <input
                      required
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ej. SENIAT / Batallón / Corporación"
                      className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-white/70">Correo electrónico *</span>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-white/70">Número de teléfono / WhatsApp *</span>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+58 412-0000000"
                    className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>
              </div>

              {/* 3. FACTURACIÓN DE TOTALIZACIÓN DEL CARRITO (AGRUPADA POR MODELO) */}
              {groupedItems.length > 0 ? (
                <div className="rounded-2xl border border-[#c5ff33]/30 bg-[#c5ff33]/[0.05] p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#c5ff33]">Facturación sincronizada del carrito</span>
                    <span className="text-right">
                      <span className="block text-sm font-bold tabular-nums text-white">{fmtEUR(totalAmount)}</span>
                      <span className="block text-[10px] text-white/55">Moneda EUR</span>
                    </span>
                  </div>
                  <div className="space-y-2">
                    {groupedItems.map((group) => (
                      <div key={group.code} className="rounded-xl border border-white/10 bg-black/50 p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {group.image ? (
                              <img
                                src={group.image}
                                alt={group.name}
                                className={`h-11 w-9 shrink-0 rounded-lg bg-white ${
                                  group.isTexture ? "object-cover" : "object-contain p-0.5"
                                }`}
                              />
                            ) : (
                              <div className="grid h-11 w-9 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/10 text-[7.5px] font-bold text-white/70">
                                {group.code.slice(-5)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-white">
                                {group.name} <span className="text-white/45">({group.code})</span>
                              </p>
                              <p className="text-[11px] text-white/60">
                                {group.totalQty.toLocaleString("es-VE")} uds · {fmtEUR(group.subtotal)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeModel(group.code)}
                            aria-label={`Quitar ${group.name}`}
                            className="grid size-7 place-items-center rounded-full text-white/45 hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>

                        {/* Tallas editables del modelo */}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {group.entries.map((entry) => (
                            <div
                              key={entry.size}
                              className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-white/[0.06] px-2 py-0.5 text-[11px]"
                            >
                              <span className="font-bold text-[#c5ff33]">{entry.size}</span>
                              {group.isTexture ? <span className="text-white/65">1 selección</span> : <>
                              <button
                                type="button"
                                onClick={() => updateQty(group.code, entry.size, -1)}
                                className="px-0.5 text-white/70 hover:text-white"
                                aria-label="Restar"
                              >
                                <Minus className="size-2.5" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={MAX_ORDER_QTY}
                                value={entry.qty}
                                onChange={(e) => {
                                  const n = Number.parseInt(e.target.value, 10);
                                  if (!Number.isNaN(n)) setQty(group.code, entry.size, n);
                                }}
                                className="w-10 bg-transparent text-center text-[11px] font-bold text-white focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                onClick={() => updateQty(group.code, entry.size, 1)}
                                className="px-0.5 text-white/70 hover:text-white"
                                aria-label="Sumar"
                              >
                                <Plus className="size-2.5" />
                              </button></>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-white/70">Modelo de referencia</span>
                    <select
                      value={manualModelCode}
                      onChange={(e) => setManualModelCode(e.target.value)}
                      className="h-10 w-full rounded-xl border border-white/15 bg-[#121318] px-3 text-sm text-white focus:border-[#c5ff33] focus:outline-none"
                    >
                      {CATALOGO_MODELOS.map((m) => (
                        <option key={m.code} value={m.code}>
                          {m.name} ({m.code})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-white/70">Cantidad total (hasta 5.000 uds)</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={manualQtyInput}
                      onFocus={e=>e.currentTarget.select()}
                      onChange={e=>{
                        const raw=e.target.value;
                        if(raw===""){setManualQtyInput("");return;}
                        if(/^\d+$/.test(raw)) setManualQtyInput(String(Math.min(MAX_ORDER_QTY,Number(raw))));
                      }}
                      className="h-10 w-full rounded-xl border border-white/15 bg-[#121318] px-3 text-sm font-semibold tabular-nums text-white focus:border-[#c5ff33] focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {/* 4. PALETA DE COLORES PREESTABLECIDA EN SUBLIMACIÓN + BOTÓN "CAMBIAR COLORES" */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#c5ff33]">
                      Paleta de colores establecida para sublimación
                    </span>
                    <p className="text-[11px] text-white/55">
                      Calibrada según las prendas de tu pedido. Puedes elegir tonos aprobados de la misma familia cromática.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {paletteModels.map((pm) => {
                    const cfg = getProductColorConfig(pm.code);
                    const override = colorOverrides[pm.code];
                    const activeSwatches = override ? override.swatches : cfg.basePalette;
                    const pickerOpen = colorPickerCode === pm.code;

                    return (
                      <div key={pm.code} className="rounded-xl border border-white/10 bg-black/45 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-white">{pm.name}</span>
                            <span className="ml-2 text-[10.5px] text-white/50">
                              {override ? `Tono elegido: ${override.label}` : `Estándar: ${cfg.colorFamily}`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setColorPickerCode(pickerOpen ? null : pm.code)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
                          >
                            <Palette className="size-3" />
                            <span>{pickerOpen ? "Cerrar tonos" : "Cambiar colores"}</span>
                          </button>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {activeSwatches.map((sw) => (
                            <div
                              key={`${pm.code}-${sw.name}`}
                              className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1"
                            >
                              <span
                                className="size-3.5 rounded-full border border-white/25 shadow-xs"
                                style={{ backgroundColor: sw.hex }}
                              />
                              <span className="text-[11px] font-medium text-white/90">{sw.name}</span>
                              <span className="text-[9.5px] text-white/40">{sw.code}</span>
                            </div>
                          ))}
                        </div>

                        <AnimatePresence>
                          {pickerOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3">
                                <p className="text-[11px] font-medium text-white/65">
                                  Selecciona un tono aprobado exclusivo para tu facturación actual:
                                </p>
                                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                  {cfg.allowedTones.map((variant) => {
                                    const isSelected = override
                                      ? override.toneId === variant.id
                                      : variant.id === "original";
                                    return (
                                      <button
                                        key={variant.id}
                                        type="button"
                                        onClick={() => {
                                          if (variant.id === "original") {
                                            setModelColorOverride(pm.code, null);
                                          } else {
                                            setModelColorOverride(pm.code, {
                                              toneId: variant.id,
                                              label: variant.label,
                                              swatches: variant.swatches,
                                            });
                                          }
                                        }}
                                        className={`flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition ${
                                          isSelected
                                            ? "border-[#c5ff33] bg-[#c5ff33]/12"
                                            : "border-white/12 bg-white/[0.03] hover:border-white/30"
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-[11.5px] font-bold text-white">{variant.label}</span>
                                          {isSelected && <Check className="size-3.5 shrink-0 text-[#c5ff33]" />}
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                          {variant.swatches.map((sw) => (
                                            <span
                                              key={sw.name}
                                              title={`${sw.name} (${sw.code})`}
                                              className="h-3.5 flex-1 rounded-full border border-white/20"
                                              style={{ backgroundColor: sw.hex }}
                                            />
                                          ))}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================
              MÓVIL: PASO 3 · ESCRITORIO: COLUMNA DERECHA INFERIOR (FECHAS, OPINIÓN EXTRA Y PDF)
             ======================================================================== */}
          <div className="order-3 overflow-hidden rounded-[24px] border border-white/14 bg-[#0d0e13]/95 shadow-2xl backdrop-blur-xl lg:col-span-7 lg:col-start-6 lg:row-start-2 lg:rounded-t-none lg:rounded-b-[26px] lg:border-t-0">
            <div className="space-y-5 px-4 py-4 sm:px-6 sm:pb-5 sm:pt-2">
              {/* CALENDARIO VISUAL DE PRODUCCIÓN (INICIO Y ENTREGA ESTILO AGENDA) */}
              <ProductionCalendar
                startDate={productionStart}
                deliveryDate={requestedDelivery}
                orderQty={orderQuantity}
                onChangeStart={(iso) => {
                  setFormErr("");
                  setProductionStart(iso);
                }}
                onChangeDelivery={(iso) => {
                  setFormErr("");
                  setRequestedDelivery(iso);
                }}
              />

              {/* COMENTARIOS ADICIONALES / OPINIÓN EXTRA */}
              <label className="block rounded-2xl border border-sky-400/30 bg-sky-400/[0.06] p-3.5">
                <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-sky-200">
                  <Sparkles className="size-4"/> Comentarios adicionales de entrega o confección
                </span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Ciudad de envío, observaciones de nombres individuales o detalles de confección…"
                  className="w-full resize-y rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                />
              </label>

              {formErr && (
                <p className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-100">
                  {formErr}
                </p>
              )}
            </div>

            {/* Pie del formulario con StarButton verde fluorescente + blur (despejado del botón flotante C.L.E.O.) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0a0b0f]/95 px-5 py-4 sm:justify-start sm:gap-7 sm:px-6">
              <div>
                <span className="block text-[10.5px] uppercase tracking-[0.14em] text-white/45">Total estimado</span>
                <span className="block text-xl font-bold tabular-nums text-white">{fmtEUR(estimatedTotal)}</span>
                <span className="block text-[10px] text-white/55">Moneda EUR</span>
              </div>
              <StarButton
                type="submit"
                glowAura
                lightColor="#c5ff33"
                lightWidth={140}
                duration={2.2}
                className="h-12 px-6 text-sm font-bold"
              >
                <FileDown className="size-4 text-[#c5ff33]" />
                <span>Obtener Ficha PDF</span>
              </StarButton>
            </div>
          </div>
        </form>
      </div>

      {/* Modal multipaso: ThinkingOrb pantalla completa → Lectura PDF → Firma obligatoria → Descarga */}
      <PdfSignatureWorkflow
        stage={pdfStage}
        data={pdfData}
        whatsappHref={pdfData ? waJuanLink(buildOrderMessage(pdfData.folio)) : waJuanLink("Hola Juan")}
        onStageChange={setPdfStage}
        onSigned={handleSigned}
        onPrepare={prepareOrder}
        onClose={() => setPdfStage("closed")}
      />
    </section>
  );
}
