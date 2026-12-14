import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, FileDown, Minus, Palette, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { INITIAL_CUSTOMIZATION, JacketCustomizer, type JacketCustomization } from "@/components/site/JacketCustomizer";
import {
  JacketTryOn,
  renderModelMontagesForPdf,
  type GenderModel,
  type TurntableAngle,
} from "@/components/site/JacketTryOn";
import {
  ProductionCalendar,
  addBusinessDaysISO,
  formatDateShortVE,
  isBusinessDayISO,
  nextBusinessDayISO,
} from "@/components/site/ProductionCalendar";
import { PdfSignatureWorkflow, type PdfWorkflowStage } from "@/components/site/PdfSignatureWorkflow";
import { useCart } from "@/context/CartContext";
import {
  ADULT_SIZES,
  CATALOGO_MODELOS,
  getProductColorConfig,
  KID_SIZES,
  MAX_ORDER_QTY,
} from "@/data/catalog";
import { waLink } from "@/data/site";
import { preloadOrderPdfImages, type OrderPdfData, type SignaturePayload } from "@/lib/orderPdf";
import { saveSignedOrderToSheets } from "@/lib/sheetsApi";
import { useInView } from "@/hooks/useInView";
import { useBcvRate } from "@/hooks/useBcvRate";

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
    text: "¡Con gusto te ayudo! Puedo calcular tu talla exacta si me pasas tu estatura y peso, guiarte con precios BCV, tonos permitidos o conectarte directo con Juan para cotizaciones grandes.",
  };
}

function fmtUSD(v: number) {
  return `$${v.toFixed(2).replace(".", ",")} BCV`;
}

function fmtBs(usd: number, rate: number | null) {
  return rate
    ? `Bs. ${new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(usd * rate)}`
    : "Tasa BCV al confirmar";
}

/** 7 · Escenario Protagonista del Modelo Giratorio Lateralmente (SOLO a la izquierda, máximo énfasis)
 *  + Formulario Avanzado scrollable internamente a la derecha con facturación agrupada, paleta de sublimación,
 *  personalizador interactivo de 5 zonas sincronizado con el modelo, calendario visual de inicio/entrega,
 *  generación PDF con montajes reales por ángulo + ThinkingOrb y firma digital. */
export function CleoOrder() {
  const [ref, seen] = useInView<HTMLElement>(0.15);
  const { value: bcvRate, updatedAt: bcvUpdatedAt } = useBcvRate();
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

  // === ESCENARIO PROTAGONISTA IZQUIERDO (HOMBRE / MUJER + GIRO LATERAL 360°) ===
  const [modelGender, setModelGender] = useState<GenderModel>("man");
  const [modelAngle, setModelAngle] = useState<TurntableAngle>("front");

  // === ESTADO DEL FORMULARIO AVANZADO ===
  const [clientKind, setClientKind] = useState<"Personal" | "Empresa">("Personal");
  const [customerName, setCustomerName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [manualModelCode, setManualModelCode] = useState(CATALOGO_MODELOS[0].code);
  const [manualQty, setManualQty] = useState(1);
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
    if (recommendedSize && !selectedSizes.includes(recommendedSize)) {
      setSelectedSizes((prev) => [...prev, recommendedSize]);
    }
  }, [recommendedSize, selectedSizes]);

  const toggleSize = (s: string) =>
    setSelectedSizes((prev) =>
      prev.includes(s) ? (prev.length > 1 ? prev.filter((x) => x !== s) : prev) : [...prev, s],
    );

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

  const estimatedTotal = totalAmount > 0 ? totalAmount : manualQty * manualModelObj.price;
  const orderQuantity = totalQty > 0 ? totalQty : manualQty;
  const isLargeOrder = orderQuantity >= 100;
  const minDelivery = addBusinessDaysISO(productionStart, isLargeOrder ? 15 : 10);

  useEffect(() => {
    if (requestedDelivery < minDelivery) setRequestedDelivery(minDelivery);
  }, [minDelivery, requestedDelivery]);

  const buildOrderMessage = (folio: string) => {
    const prendas =
      groupedItems.length > 0
        ? groupedItems
            .map(
              (g) =>
                `• ${g.name} (${g.code}) — ${g.totalQty} uds [${g.entries.map((e) => `${e.size}×${e.qty}`).join(", ")}]`,
            )
            .join("\n")
        : `• ${manualQty}× ${manualModelObj.name} (${manualModelObj.code}) · Tallas: ${selectedSizes.join(", ")}`;
    return [
      `Hola RangoT4, adjunto mi Ficha Oficial ${folio} firmada:`,
      `Cliente (${clientKind}): ${customerName}${clientKind === "Empresa" && companyName ? ` · ${companyName}` : ""}`,
      `Correo: ${email} | Tel: ${phone}`,
      `Prendas:\n${prendas}`,
      `Total est.: ${fmtUSD(estimatedTotal)}`,
      `Equivalencia BCV referencial: ${fmtBs(estimatedTotal, bcvRate)}${bcvUpdatedAt ? ` · ${new Date(bcvUpdatedAt).toLocaleDateString("es-VE")}` : ""}`,
      `Inicio de producción: ${formatDateShortVE(productionStart)}`,
      `Entrega estimada: ${formatDateShortVE(requestedDelivery)}${isLargeOrder ? " · Lote corporativo en coordinación" : ""}`,
      selectedTexture ? `Textura VIP: ${selectedTexture}` : "",
      notes.trim() ? `Comentarios: ${notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const handleGeneratePdf = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const folio = `R4-${String(Date.now()).slice(-6)}`;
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
      modelGender,
      signature: null,
    };
    setPdfData(basePayload);
    setPdfStage("generating");

    // Precarga en paralelo las fotos de prendas + montajes reales del modelo elegido mientras corre ThinkingOrb
    const [pdfAssets, modelMontages] = await Promise.all([
      preloadOrderPdfImages(basePayload),
      renderModelMontagesForPdf(modelGender, customization),
      new Promise((res) => window.setTimeout(res, 1650)),
    ]);
    setPdfData((prev) =>
      prev
        ? {
            ...prev,
            productImages: pdfAssets.productImages,
            customizationPreview: pdfAssets.customizationPreview,
            modelMontages,
            modelGender,
          }
        : {
            ...basePayload,
            productImages: pdfAssets.productImages,
            customizationPreview: pdfAssets.customizationPreview,
            modelMontages,
            modelGender,
          },
    );
    setPdfStage("preview");
  };

  const handleSigned = (sig: SignaturePayload) => {
    setPdfData((prev) => {
      if (!prev) return prev;
      const prendasResumen =
        groupedItems.length > 0
          ? groupedItems
              .map((g) => `${g.name} (${g.code}) ×${g.totalQty} [${g.entries.map((e) => `${e.size}:${e.qty}`).join(",")}]`)
              .join(" | ")
          : `${prev.manualModelName} (${prev.manualModelCode}) ×${prev.manualQty} [${prev.selectedSizes.join(",")}]`;
      void saveSignedOrderToSheets({
        folio: prev.folio,
        clientKind: prev.clientKind,
        customerName: prev.customerName,
        companyName: prev.companyName || "Particular",
        phone: prev.phone,
        email: prev.email,
        totalQty: orderQuantity,
        estimatedTotal: prev.estimatedTotal,
        productionStart: prev.productionStart,
        requestedDelivery: prev.requestedDelivery,
        summary: `${prendasResumen} · Firma: ${sig.label}`,
      });
      return { ...prev, signature: sig };
    });
  };

  return (
    <section
      ref={ref}
      id="cleo"
      data-tone="dark"
      aria-label="Personalización y ficha de pedido RangoT4"
      className="relative z-10 min-h-[100svh] w-full overflow-hidden bg-[#070709] px-3.5 pb-20 pt-20 text-white sm:px-8 sm:pt-20"
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
        backgroundSize: "26px 26px",
      }}
    >
      <div className="relative mx-auto max-w-[1480px]">
        <header className="mb-4 text-center sm:mb-5">
          <Typed
            as="h2"
            start={seen}
            speed={16}
            segments={mdSegs("**Personaliza tu pedido** con vista real y ficha lista para producir.")}
            boldClass="font-bold text-white"
            lightClass="font-normal text-white/70"
            className="text-[clamp(1.45rem,2.5vw,2.2rem)] leading-tight tracking-[-0.03em]"
          />
          <p className="mt-1 text-xs text-white/60 sm:text-sm">
            Gira el modelo lateralmente a la izquierda y define tus tallas, colores, logos y fechas a la derecha.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* ========================================================================
              COLUMNA IZQUIERDA (PROTAGONISTA SOLO): MODELO HUMANO GIRATORIO 360°
             ======================================================================== */}
          <div className="lg:col-span-5">
            <JacketTryOn
              product={previewModelObj}
              customization={customization}
              gender={modelGender}
              onGenderChange={setModelGender}
              angle={modelAngle}
              onAngleChange={setModelAngle}
            />
          </div>

          {/* ========================================================================
              COLUMNA DERECHA: FORMULARIO AVANZADO SCROLLABLE INTERNAMENTE (PC Y MÓVIL)
             ======================================================================== */}
          <form
            onSubmit={handleGeneratePdf}
            className="flex flex-col overflow-hidden rounded-[28px] border border-white/14 bg-[#0d0e13]/95 shadow-2xl backdrop-blur-xl lg:col-span-7 lg:h-[676px]"
          >
            {/* Cabecera fija del formulario */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#c5ff33]">
                  Ficha avanzada de pedido y producción
                </span>
                <h3 className="mt-0.5 text-lg font-bold tracking-tight text-white sm:text-xl">
                  Confirma tus prendas, colores y logos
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
                    ? `${totalQty.toLocaleString("es-VE")} ud(s) · ${fmtUSD(totalAmount)}`
                    : `${manualQty} ud(s) · ${fmtUSD(estimatedTotal)}`}
                </span>
              </div>
            </div>

            {/* Área desplazable con cursor o tacto */}
            <div className="r4-scroll max-h-[74svh] flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6 lg:max-h-none">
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
                      <span className="block text-sm font-bold tabular-nums text-white">{fmtUSD(totalAmount)}</span>
                      <span className="block text-[10px] text-white/55">{fmtBs(totalAmount, bcvRate)} · referencial</span>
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
                                {group.totalQty.toLocaleString("es-VE")} uds · {fmtUSD(group.subtotal)} · {fmtBs(group.subtotal, bcvRate)}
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
                              </button>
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
                    <span className="mb-1 block text-xs font-medium text-white/70">Cantidad total (1 – 5.000 uds)</span>
                    <input
                      type="number"
                      min={1}
                      max={MAX_ORDER_QTY}
                      value={manualQty}
                      onChange={(e) =>
                        setManualQty(Math.min(MAX_ORDER_QTY, Math.max(1, Number.parseInt(e.target.value, 10) || 1)))
                      }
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

              {/* 5. CONFIRMACIÓN DE TALLAS (ADULTOS + NIÑOS) */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-white/75">
                  Confirmación de tallas{" "}
                  {groupedItems.length > 0 ? "(ya traídas del carrito + extras opcionales)" : "(Adultos y Niños)"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ADULT_SIZES.map((s) => {
                    const active = selectedSizes.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSize(s)}
                        className={`min-w-[38px] rounded-full border px-2.5 py-1 text-[11.5px] transition ${
                          active
                            ? "border-[#c5ff33] bg-[#c5ff33] font-bold text-black"
                            : "border-white/15 bg-white/[0.04] text-white/75 hover:border-white/40"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                  <span className="mx-1 self-center text-[10px] uppercase tracking-wider text-white/40">Niños:</span>
                  {KID_SIZES.map((s) => {
                    const tag = `Niño ${s}`;
                    const active = selectedSizes.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleSize(tag)}
                        className={`min-w-[32px] rounded-full border px-2 py-1 text-[11px] transition ${
                          active
                            ? "border-[#c5ff33] bg-[#c5ff33] font-bold text-black"
                            : "border-white/15 bg-white/[0.04] text-white/65 hover:border-white/40"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. PERSONALIZADOR INTERACTIVO DE 5 ZONAS (SINCRONIZADO CON EL MODELO DE LA IZQUIERDA) */}
              <JacketCustomizer value={customization} onChange={setCustomization} onZoneFocus={setModelAngle} />

              {/* 7. CALENDARIO VISUAL DE PRODUCCIÓN (INICIO Y ENTREGA ESTILO AGENDA) */}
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

              {/* 8. COMENTARIOS ADICIONALES */}
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-white/75">
                  Comentarios adicionales de entrega o confección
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

            {/* Pie fijo del formulario con StarButton verde fluorescente + blur */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0a0b0f]/95 px-5 py-4 sm:px-6">
              <div>
                <span className="block text-[10.5px] uppercase tracking-[0.14em] text-white/45">Total estimado</span>
                <span className="block text-xl font-bold tabular-nums text-white">{fmtUSD(estimatedTotal)}</span>
                <span className="block text-[10px] text-white/55">{fmtBs(estimatedTotal, bcvRate)} · referencial</span>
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
          </form>
        </div>
      </div>

      {/* Modal multipaso: ThinkingOrb pantalla completa → Lectura PDF → Firma obligatoria → Descarga */}
      <PdfSignatureWorkflow
        stage={pdfStage}
        data={pdfData}
        whatsappHref={pdfData ? waLink(buildOrderMessage(pdfData.folio)) : waLink("Hola RangoT4")}
        onStageChange={setPdfStage}
        onSigned={handleSigned}
        onClose={() => setPdfStage("closed")}
      />
    </section>
  );
}
