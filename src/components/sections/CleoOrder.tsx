import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, CalendarDays, Check, FileDown, Minus, Palette, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { CleoDotOrb } from "@/components/site/CleoDotOrb";
import { INITIAL_CUSTOMIZATION, JacketCustomizer, type JacketCustomization } from "@/components/site/JacketCustomizer";
import { JacketTryOn } from "@/components/site/JacketTryOn";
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
import { useInView, useVisible } from "@/hooks/useInView";
import { useBcvRate } from "@/hooks/useBcvRate";

interface ChatMsg {
  id: number;
  role: "cleo" | "user";
  text: string;
  suggestedSize?: string;
  suggestColorPanel?: boolean;
}

const QUICK_CHIPS = [
  "Mido 1.76 y peso 78 kg, ¿qué talla soy?",
  "¿Puedo cambiar el tono de color?",
  "¿Trabajan tallas de niños?",
  "¿Hasta cuántas prendas hacen por lote?",
];

/** Motor inteligente de respuestas de C.L.E.O. (tallas, colores aprobados y producción) */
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
      text: `Con ${cm} cm y ~${kg} kg tu talla ideal RangoT4 es **${size}**${holgado ? " (corte holgado)" : " (ajuste cómodo)"}. Si la usarás sobre uniforme grueso, sube una talla. ¿La aplico al formulario?`,
      suggestedSize: size,
    };
  }

  if (/color|tono|azul|verde|negro|arena|paleta|cambiar/.test(t)) {
    return {
      text: "Cada prenda tiene su paleta oficial de sublimación bloqueada por defecto para fidelidad de impresión, pero puedes abrir **Cambiar colores** en el formulario de la derecha y elegir entre los tonos aprobados de esa misma familia para tu pedido.",
      suggestColorPanel: true,
    };
  }

  if (/niñ|chamo|infantil|junior/.test(t)) {
    return {
      text: "Sí, confeccionamos tallas infantiles de la **6 a la 16** en la misma tela micro-ripstop sublimada 4K. Ya puedes marcarlas tanto en el catálogo como en tu formulario.",
    };
  }

  if (/cu[aá]nt|lote|mayor|5000|5\.000|empresa|m[ií]nimo/.test(t)) {
    return {
      text: "Trabajamos desde **1 sola unidad** hasta lotes institucionales de **5.000 prendas por modelo**. Puedes ajustar las cantidades exactas y las 5 zonas de logos en el formulario de la derecha.",
    };
  }

  if (/talla|medida|mido|peso/.test(t)) {
    return {
      text: "Dime tu **estatura y peso** (por ejemplo: *mido 1.78 y peso 82 kg*) y te indico al instante tu talla exacta RangoT4.",
    };
  }

  return {
    text: "Puedo calcular tu talla exacta si me pasas tu estatura y peso, guiarte para cambiar tonos permitidos de tu prenda, o ayudarte con las 5 zonas de personalización del formulario.",
  };
}

function fmtUSD(v: number) {
  return `$${v.toFixed(2).replace(".", ",")}`;
}

function fmtBs(usd: number, rate: number | null) {
  return rate ? `Bs. ${new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(usd * rate)}` : "BCV al confirmar";
}

const localISODate = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

function easterSunday(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function isBusinessDay(value: string) {
  if (!value) return false;
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime()) || date.getDay() === 0 || date.getDay() === 6) return false;
  const year = date.getFullYear();
  const easter = easterSunday(year);
  const holidays = new Set(["01-01", "02-12", "04-19", "06-24", "07-05", "07-24", "10-12", "12-24", "12-25", "12-31"]);
  for (const offset of [-48, -47, -3, -2]) {
    const movable = new Date(easter);
    movable.setDate(movable.getDate() + offset);
    if (localISODate(movable) === value) return false;
  }
  return !holidays.has(value.slice(5));
}

function addBusinessDays(from: string, days: number) {
  const date = new Date(`${from}T12:00:00`);
  let count = 0;
  while (count < days) {
    date.setDate(date.getDate() + 1);
    if (isBusinessDay(localISODate(date))) count += 1;
  }
  return localISODate(date);
}

function dateLabel(value: string) {
  if (!value) return "Por definir";
  return new Date(`${value}T12:00:00`).toLocaleDateString("es-VE", { day: "2-digit", month: "long", year: "numeric" });
}

/** 7 · C.L.E.O. (monocromático negro/gris, centrado al inicio → orbe de puntos pensando → chat fluido)
 *  + Formulario Avanzado scrollable internamente con facturación agrupada, paleta de sublimación con tonos permitidos,
 *  personalizador interactivo de 5 zonas con maqueta en vivo, generación PDF con ThinkingOrb y firma digital. */
export function CleoOrder() {
  const [ref, seen] = useInView<HTMLElement>(0.15);
  const visible = useVisible(ref);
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
    setRecommendedSize,
    colorOverrides,
    setModelColorOverride,
  } = useCart();

  // === ESTADO DE C.L.E.O. (centrado inicial → fase pensando mapa de puntos → chat activo) ===
  const [chatStarted, setChatStarted] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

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
  const [dateErr, setDateErr] = useState("");
  const [productionStart, setProductionStart] = useState(() => localISODate());
  const [requestedDelivery, setRequestedDelivery] = useState(() => addBusinessDays(localISODate(), 10));

  // === FLUJO PDF + THINKING ORB PANTALLA COMPLETA + FIRMA ===
  const [pdfStage, setPdfStage] = useState<PdfWorkflowStage>("closed");
  const [pdfData, setPdfData] = useState<OrderPdfData | null>(null);

  useEffect(() => {
    if (recommendedSize && !selectedSizes.includes(recommendedSize)) {
      setSelectedSizes((prev) => [...prev, recommendedSize]);
    }
  }, [recommendedSize, selectedSizes]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking]);

  const autoGrow = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const sendCleo = (customText?: string) => {
    const q = (customText ?? input).trim();
    if (!q || thinking) return;
    setChatStarted(true);
    setMessages((prev) => [...prev, { id: Date.now(), role: "user", text: q }]);
    if (!customText) {
      setInput("");
      if (taRef.current) taRef.current.style.height = "auto";
    }
    setThinking(true);
    window.setTimeout(() => {
      const r = cleoReply(q);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "cleo",
          text: r.text,
          suggestedSize: r.suggestedSize,
          suggestColorPanel: r.suggestColorPanel,
        },
      ]);
      setThinking(false);
    }, 1550);
  };

  const toggleSize = (s: string) =>
    setSelectedSizes((prev) =>
      prev.includes(s) ? (prev.length > 1 ? prev.filter((x) => x !== s) : prev) : [...prev, s],
    );

  // Modelos activos para mostrar paletas de sublimación (si el carrito está vacío, usa el modelo de referencia)
  const manualModelObj = CATALOGO_MODELOS.find((m) => m.code === manualModelCode) ?? CATALOGO_MODELOS[0];
  const previewModelObj = groupedItems.length > 0
    ? CATALOGO_MODELOS.find((m) => m.code === groupedItems[0].code) ?? manualModelObj
    : manualModelObj;
  const paletteModels =
    groupedItems.length > 0
      ? groupedItems.map((g) => ({ code: g.code, name: g.name }))
      : [{ code: manualModelObj.code, name: manualModelObj.name }];

  const estimatedTotal = totalAmount > 0 ? totalAmount : manualQty * manualModelObj.price;
  const orderQuantity = totalQty > 0 ? totalQty : manualQty;
  const isLargeOrder = orderQuantity >= 100;
  const minDelivery = addBusinessDays(productionStart, isLargeOrder ? 15 : 10);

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
      `Inicio de producción solicitado: ${dateLabel(productionStart)}`,
      `Entrega solicitada: ${dateLabel(requestedDelivery)}${isLargeOrder ? " · Pedido grande, sujeto a revisión" : ""}`,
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
      setFormErr("Indica el nombre de tu empresa, unidad o institución.");
      return;
    }
    if (!isBusinessDay(productionStart)) {
      setDateErr("Elige un día hábil para iniciar la producción.");
      return;
    }
    if (!isBusinessDay(requestedDelivery) || requestedDelivery < minDelivery) {
      setDateErr(`La entrega debe ser un día hábil a partir del ${dateLabel(minDelivery)}.`);
      return;
    }
    setDateErr("");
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
      signature: null,
    };
    setPdfData(basePayload);
    setPdfStage("generating");

    // Precarga en paralelo las fotos reales de cada chaqueta/producto mientras corre ThinkingOrb (~1.6s)
    const [pdfAssets] = await Promise.all([
      preloadOrderPdfImages(basePayload),
      new Promise((res) => window.setTimeout(res, 1650)),
    ]);
    setPdfData((prev) =>
      prev
        ? { ...prev, productImages: pdfAssets.productImages, customizationPreview: pdfAssets.customizationPreview }
        : { ...basePayload, productImages: pdfAssets.productImages, customizationPreview: pdfAssets.customizationPreview },
    );
    setPdfStage("preview");
  };

  const handleSigned = (sig: SignaturePayload) => {
    setPdfData((prev) => (prev ? { ...prev, signature: sig } : prev));
  };

  return (
    <section
      ref={ref}
      id="cleo"
      data-tone="dark"
      aria-label="Ficha de pedido RangoT4"
      className="relative z-10 min-h-[100svh] w-full overflow-hidden bg-[#070709] px-3.5 pb-12 pt-24 text-white sm:px-8 sm:pt-24"
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
        backgroundSize: "26px 26px",
      }}
    >
      <div className="relative mx-auto max-w-[1480px]">
        <header className="mb-5 text-center sm:mb-6">
          <Typed
            as="h2"
            start={seen}
            speed={16}
            segments={mdSegs("**Arma tu pedido** con una ficha clara y lista para confirmar.")}
            boldClass="font-bold text-white"
            lightClass="font-normal text-white/70"
            className="text-[clamp(1.5rem,2.7vw,2.35rem)] leading-tight tracking-[-0.03em]"
          />
          <p className="mt-1 text-xs text-white/55 sm:text-sm">
            C.L.E.O. te acompaña desde el botón flotante; aquí eliges prendas, tallas, logos y fechas de entrega.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* ========================================================================
              PANEL IZQUIERDO: C.L.E.O. ESTRICTAMENTE MONOCROMÁTICO (NEGRO / GRISES)
              Estado inicial centrado → al enviar baja la barra y activa el orbe de puntos pensando
             ======================================================================== */}
          <div aria-hidden="true" className="hidden">
            {/* Halo sutil monocromático blanco/gris */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background: "radial-gradient(ellipse 70% 45% at 50% 25%, rgba(255,255,255,0.055), transparent 72%)",
              }}
            />

            {/* Cabecera discreta cuando el chat ya inició */}
            {chatStarted && (
              <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-full border border-white/15 bg-black">
                    <CleoDotOrb size={36} thinking={thinking} paused={!visible} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold tracking-[0.16em] text-white">C.L.E.O.</h3>
                      <span className="size-1.5 rounded-full bg-white/75" />
                    </div>
                    <p className="text-[11px] text-neutral-400">Asistente de tallas y confección</p>
                  </div>
                </div>
                {recommendedSize && (
                  <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white">
                    Talla: {recommendedSize}
                  </span>
                )}
              </div>
            )}

            {/* ZONA CENTRAL: ESTADO INICIAL CENTRADO vs CONVERSACIÓN + MAPA DE PUNTOS PENSANDO */}
            {!chatStarted ? (
              <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-8 text-center sm:px-7">
                <div className="mb-3">
                  <CleoDotOrb size={108} thinking={false} paused={!visible} />
                </div>
                <h3 className="max-w-sm text-[clamp(1.45rem,2.4vw,2rem)] font-bold leading-[1.12] tracking-[-0.03em] text-white">
                  ¿No sabes cuál es tu talla ideal?
                </h3>
                <p className="mt-2 text-sm font-medium text-neutral-400">C.L.E.O. te ayuda…</p>

                {/* Barra centrada estilo anark17r/ai-thiking-orb-and-input (tonos negro/gris/blanco) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendCleo();
                  }}
                  className="mt-7 w-full max-w-md rounded-[26px] border border-white/18 bg-[#121317] p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.65)] transition focus-within:border-white/45"
                >
                  <div className="flex items-end gap-2 px-3 py-1.5">
                    <textarea
                      ref={taRef}
                      rows={1}
                      value={input}
                      onChange={(e) => {
                        setInput(e.target.value);
                        autoGrow(e.target);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          sendCleo();
                        }
                      }}
                      placeholder="Ej. Mido 1.78 y peso 80 kg…"
                      className="max-h-32 min-h-[26px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-left text-[14px] leading-snug text-white whitespace-pre-wrap break-words placeholder:text-neutral-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      aria-label="Preguntar a C.L.E.O."
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-black transition hover:bg-neutral-200 disabled:bg-white/15 disabled:text-white/40"
                    >
                      <ArrowUp className="size-4" strokeWidth={2.5} />
                    </button>
                  </div>
                </form>

                {/* Preguntas rápidas discretas en escala de grises */}
                <div className="mt-5 flex max-w-md flex-wrap justify-center gap-1.5">
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendCleo(chip)}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-neutral-400 transition hover:border-white/30 hover:text-white"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* Historial fluido + animación central del orbe de puntos pensando */}
                <div ref={scrollRef} className="r4-scroll relative z-10 flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  {messages.map((m) => (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                          m.role === "user"
                            ? "rounded-br-sm bg-white font-medium text-neutral-950"
                            : "rounded-bl-sm border border-white/10 bg-white/[0.06] text-neutral-200"
                        }`}
                      >
                        {m.text.split("**").map((seg, i) =>
                          i % 2 === 1 ? (
                            <strong key={i} className={m.role === "user" ? "font-bold" : "font-bold text-white"}>
                              {seg}
                            </strong>
                          ) : (
                            <span key={i}>{seg}</span>
                          ),
                        )}
                      </div>
                      {m.suggestedSize && (
                        <button
                          type="button"
                          onClick={() => setRecommendedSize(m.suggestedSize!)}
                          className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11.5px] font-semibold text-white transition hover:bg-white hover:text-black"
                        >
                          <Check className="size-3" /> Aplicar talla {m.suggestedSize} al formulario →
                        </button>
                      )}
                      {m.suggestColorPanel && paletteModels[0] && (
                        <button
                          type="button"
                          onClick={() => setColorPickerCode(paletteModels[0].code)}
                          className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11.5px] font-semibold text-white transition hover:bg-white hover:text-black"
                        >
                          <Palette className="size-3" /> Abrir selector de tonos permitidos →
                        </button>
                      )}
                    </motion.div>
                  ))}

                  {/* Animación del mapa/orbe de puntos pensando en monocromático */}
                  <AnimatePresence>
                    {thinking && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="flex flex-col items-center justify-center py-5 text-center"
                      >
                        <CleoDotOrb size={136} thinking paused={!visible} />
                        <span className="mt-1 text-[11.5px] font-medium tracking-[0.14em] uppercase text-neutral-400">
                          C.L.E.O. analizando…
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Barra de entrada anclada abajo tras iniciar conversación (salto hacia abajo automático) */}
                <div className="relative z-10 border-t border-white/10 bg-[#0b0c0e]/95 p-3.5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendCleo();
                    }}
                    className="rounded-[24px] border border-white/18 bg-[#121317] p-1.5 transition focus-within:border-white/45"
                  >
                    <div className="flex items-end gap-2 px-3 py-1">
                      <textarea
                        ref={taRef}
                        rows={1}
                        value={input}
                        disabled={thinking}
                        onChange={(e) => {
                          setInput(e.target.value);
                          autoGrow(e.target);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            sendCleo();
                          }
                        }}
                        placeholder="Escribe a C.L.E.O. (tu texto baja automáticamente)…"
                        className="max-h-32 min-h-[24px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-[13.5px] leading-snug text-white whitespace-pre-wrap break-words placeholder:text-neutral-500 focus:outline-none disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={thinking || !input.trim()}
                        aria-label="Enviar a C.L.E.O."
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-black transition hover:bg-neutral-200 disabled:bg-white/15 disabled:text-white/40"
                      >
                        <ArrowUp className="size-4" strokeWidth={2.5} />
                      </button>
                    </div>
                  </form>
                </div>
              </>
            )}
          </div>

          {/* ========================================================================
              PANEL DERECHO: FORMULARIO AVANZADO SCROLLABLE INTERNAMENTE (PC Y MÓVIL)
             ======================================================================== */}
          <form
            onSubmit={handleGeneratePdf}
            className="col-span-full flex flex-col overflow-hidden rounded-[28px] border border-white/14 bg-[#0d0e13]/95 shadow-2xl backdrop-blur-xl lg:h-[700px]"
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
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white/85">
                <ShoppingBag className="size-3.5 text-[#c5ff33]" />
                {totalQty > 0
                  ? `${totalQty.toLocaleString("es-VE")} ud(s) · ${fmtUSD(totalAmount)} · ${fmtBs(totalAmount, bcvRate)}`
                  : `${manualQty} ud(s) · ${fmtUSD(estimatedTotal)} · ${fmtBs(estimatedTotal, bcvRate)}`}
              </span>
            </div>

            {/* Área desplazable con cursor o tacto (sin crear más páginas ni achicar letras) */}
            <div className="r4-scroll flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6 max-h-[74svh] lg:max-h-none">
              {/* 1. TIPO DE CLIENTE (Personal o Empresa — UNA SOLA VEZ, SIN DUPLICAR) */}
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
                          <div className="flex items-center gap-2.5 min-w-0">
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
                            aria-label={`Eliminar ${group.name}`}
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
                      Bloqueada según las prendas de tu pedido. Solo varía si ajustas tonos permitidos o modificas el carrito.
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

                        {/* Swatches fijos de solo lectura */}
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

                        {/* Pestaña desplegable de tonos permitidos dentro de la misma familia cromática */}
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
                                  Selecciona un tono permitido para tu facturación única (no modifica la base interna):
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

              {/* 5. VISTA DE MODELO Y DISEÑO SELECCIONADO */}
              <JacketTryOn product={previewModelObj} />

              {/* 6. CONFIRMACIÓN DE TALLAS (ADULTOS + NIÑOS) */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-white/75">
                  Confirmación de tallas {groupedItems.length > 0 ? "(ya traídas del carrito + extras opcionales)" : "(Adultos y Niños)"}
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

              {/* 7. PERSONALIZADOR INTERACTIVO DE 5 ZONAS + MAQUETA EN VIVO */}
              <JacketCustomizer value={customization} onChange={setCustomization} />

              {/* 7. FECHAS DE PRODUCCIÓN Y ENTREGA */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 sm:p-4">
                <div className="mb-3 flex items-center gap-2">
                  <CalendarDays className="size-4 text-[#c5ff33]" />
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#c5ff33]">Calendario de producción</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-white/75">Inicio solicitado</span>
                    <input
                      type="date"
                      min={localISODate()}
                      value={productionStart}
                      onChange={(event) => {
                        if (!isBusinessDay(event.target.value)) {
                          setDateErr("Elige un día hábil; el calendario evita fines de semana y feriados nacionales.");
                          return;
                        }
                        setDateErr("");
                        setProductionStart(event.target.value);
                      }}
                      className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-sm text-white [color-scheme:dark] focus:border-[#c5ff33] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-white/75">Entrega solicitada</span>
                    <input
                      type="date"
                      min={minDelivery}
                      value={requestedDelivery}
                      onChange={(event) => {
                        const next = event.target.value;
                        if (!isBusinessDay(next) || next < minDelivery) {
                          setDateErr(`Elige un día hábil desde el ${dateLabel(minDelivery)} en adelante.`);
                          return;
                        }
                        setDateErr("");
                        setRequestedDelivery(next);
                      }}
                      className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-sm text-white [color-scheme:dark] focus:border-[#c5ff33] focus:outline-none"
                    />
                  </label>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-white/50">
                  Producción estándar: 10 días hábiles. Feriados y fines de semana quedan fuera del cálculo.
                </p>
                {isLargeOrder && (
                  <p className="mt-2 rounded-xl border border-[#c5ff33]/35 bg-[#c5ff33]/[0.07] px-3 py-2 text-[11px] leading-relaxed text-[#d9ff9d]">
                    Pedido de {orderQuantity.toLocaleString("es-VE")} prendas: se reservan 15 días hábiles y Juan confirma la fecha final por WhatsApp.
                  </p>
                )}
                {dateErr && <p className="mt-2 text-xs font-semibold text-amber-200">{dateErr}</p>}
              </div>

              {/* 8. COMENTARIOS ADICIONALES */}
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-white/75">
                  Comentarios adicionales de entrega o confección
                </span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Fecha deseada, ciudad de envío, observaciones de nombres individuales o bordado…"
                  className="w-full resize-y rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                />
              </label>

              {formErr && <p className="text-xs font-semibold text-red-400">{formErr}</p>}
            </div>

            {/* Pie fijo del formulario con StarButton verde fluorescente + blur para generar/leer/firmar PDF */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0a0b0f]/95 px-5 py-4 sm:px-6">
              <div>
                <span className="block text-[10.5px] uppercase tracking-[0.14em] text-white/45">Total estimado</span>
                <span className="block text-xl font-bold tabular-nums text-white">{fmtUSD(estimatedTotal)}</span>
                <span className="block text-[10px] text-white/55">{fmtBs(estimatedTotal, bcvRate)} · tasa referencial</span>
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
