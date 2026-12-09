import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Check, FileDown, MessageCircle, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { useCart } from "@/context/CartContext";
import { CATALOGO_MODELOS } from "@/data/catalog";
import { waLink } from "@/data/site";
import { downloadOrderPdf } from "@/lib/orderPdf";
import { useInView, useVisible } from "@/hooks/useInView";

interface ChatMsg {
  id: number;
  role: "cleo" | "user";
  text: string;
  suggestedSize?: string;
}

const COLOR_PRESETS = ["Camuflado Selva", "Negro Táctico", "Arena", "Azul Naval", "Blanco Ártico", "Verde Neón"];
const ADULT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
const KID_SIZES = ["6", "8", "10", "12", "14", "16"];
const QUICK_CHIPS = [
  "Mido 1.76 y peso 78 kg, ¿qué talla soy?",
  "¿Trabajan tallas de niños?",
  "¿Qué tela usan y cómo es el sublimado?",
  "¿Cuál es el pedido mínimo para equipos?",
];

/** Motor inteligente de respuestas de C.L.E.O. para cálculo real de tallas y dudas de confección */
function cleoReply(raw: string): { text: string; suggestedSize?: string } {
  const t = raw.toLowerCase();

  // Detecta estatura (m o cm) y peso (kg)
  const mHeight = t.match(/1[.,](\d{2})/) || t.match(/(\d{3})\s*cm/);
  const mWeight = t.match(/(\d{2,3})\s*(kg|kilo)/);
  if (mHeight || mWeight) {
    let cm = 174;
    if (mHeight) {
      cm = mHeight[0].includes("cm") ? Number(mHeight[1]) : 100 + Number(mHeight[1]);
    }
    const kg = mWeight ? Number(mWeight[1]) : Math.round((cm - 100) * 0.96);
    const bmi = kg / Math.pow(cm / 100, 2);
    let size = "M";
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
      const idx = ADULT_SIZES.indexOf(size);
      if (idx >= 0 && idx < ADULT_SIZES.length - 1) size = ADULT_SIZES[idx + 1];
    }

    return {
      text: `Con ${cm} cm y ~${kg} kg te recomiendo talla **${size}** en corte RangoT4${holgado ? " (ajuste táctico holgado)" : " (ajuste anatómico cómodo)"}. Si quieres usarla sobre uniforme o franela gruesa, puedes subir una talla. ¿La aplico directo a tu formulario?`,
      suggestedSize: size,
    };
  }

  if (/niñ|chamo|infantil|junior/.test(t)) {
    return {
      text: "Sí, confeccionamos línea infantil desde la talla **6 hasta la 16** (misma tela micro-ripstop y sublimado 4K). Puedes marcarlas directo en el formulario de la derecha.",
    };
  }
  if (/tela|sublim|agua|lluvia|calor|lavad|calidad/.test(t)) {
    return {
      text: "Usamos micro-ripstop técnico hidro-repelente y sublimación digital 4K hecha en Venezuela: los colores no se destiñen ni cuartean con el sol o lavados constantes.",
    };
  }
  if (/m[ií]nimo|mayor|equipo|empresa|unidad|descuento|precio/.test(t)) {
    return {
      text: "Hacemos desde **1 prenda personalizada** hasta lotes corporativos e institucionales (+50 uds) con tarifa escalonada. Carga tus datos y cantidades en la encuesta y descarga tu Ficha PDF para cotización inmediata.",
    };
  }
  if (/talla|medida|mido|peso/.test(t)) {
    return {
      text: "Para calcular tu talla exacta dime tu **estatura y peso** (por ejemplo: *mido 1.75 y peso 76 kg*) y si prefieres corte entallado u holgado.",
    };
  }
  return {
    text: "Perfecto. Puedo calcular tu talla exacta si me pasas tu estatura y peso, o ayudarte con colores, telas y lotes para tu equipo. Cuando estés listo, genera tu Ficha PDF a la derecha.",
  };
}

/** 7 · Asistente IA C.L.E.O. (input anark17r con salto de línea hacia abajo) + Encuesta profesional de pedido + StarButton Obtener PDF */
export function CleoOrder() {
  const [ref, seen] = useInView<HTMLElement>(0.15);
  const visible = useVisible(ref);
  const { items, removeItem, totalQty, totalAmount, selectedTexture, recommendedSize, setRecommendedSize } = useCart();

  // Estado del chat C.L.E.O.
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 1,
      role: "cleo",
      text: "Hola, soy **C.L.E.O.**, tu asistente de tallas y confección RangoT4. Dime tu estatura y peso para recomendarte tu talla exacta, o pregúntame cualquier duda antes de pedir.",
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Estado de la encuesta profesional de pedido
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [orderType, setOrderType] = useState("Personal (1–5 uds)");
  const [manualModel, setManualModel] = useState(CATALOGO_MODELOS[0].name);
  const [selectedColors, setSelectedColors] = useState<string[]>(["Camuflado Selva"]);
  const [customColor, setCustomColor] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<string[]>(["L"]);
  const [manualQty, setManualQty] = useState(1);
  const [customization, setCustomization] = useState("Sublimado 4K + Logo personalizado");
  const [notes, setNotes] = useState("");
  const [formErr, setFormErr] = useState("");
  const [pdfSuccess, setPdfSuccess] = useState<string | null>(null);

  // Sincroniza talla recomendada desde C.L.E.O.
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
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  const sendCleo = (customText?: string) => {
    const q = (customText ?? input).trim();
    if (!q || thinking) return;
    setMessages((prev) => [...prev, { id: Date.now(), role: "user", text: q }]);
    if (!customText) {
      setInput("");
      if (taRef.current) taRef.current.style.height = "auto";
    }
    setThinking(true);
    window.setTimeout(() => {
      const r = cleoReply(q);
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: "cleo", text: r.text, suggestedSize: r.suggestedSize }]);
      setThinking(false);
    }, 1150);
  };

  const toggleColor = (c: string) =>
    setSelectedColors((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  const toggleSize = (s: string) =>
    setSelectedSizes((prev) => (prev.includes(s) ? (prev.length > 1 ? prev.filter((x) => x !== s) : prev) : [...prev, s]));

  const effectiveUnits = totalQty > 0 ? totalQty : manualQty;
  const effectiveSizesSummary =
    items.length > 0
      ? items.map((i) => `${i.qty}× ${i.size} (${i.code})`).join(" · ")
      : `${selectedSizes.join(", ")} (${manualQty} uds)`;
  const effectiveColors = [...selectedColors, customColor.trim()].filter(Boolean).join(", ");

  const buildOrderMessage = (folio: string) => {
    const prendas =
      items.length > 0
        ? items.map((i) => `• ${i.qty}× ${i.name} (${i.code}) Talla ${i.size}`).join("\n")
        : `• ${manualQty}× ${manualModel} (Tallas: ${selectedSizes.join(", ")})`;
    return [
      `Hola RangoT4, generé mi Ficha de Pedido ${folio}:`,
      `Cliente: ${customerName} (${organization || "Particular"})`,
      `Correo: ${email} | Tel: ${phone}`,
      `Tipo: ${orderType}`,
      `Prendas:\n${prendas}`,
      `Colores: ${effectiveColors || "Por definir"}${selectedTexture ? ` | Textura: ${selectedTexture}` : ""}`,
      `Acabado: ${customization}`,
      notes.trim() ? `Notas: ${notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const handleDownloadPdf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !email.trim() || !phone.trim()) {
      setFormErr("Completa tu nombre, correo y WhatsApp para generar tu Ficha PDF.");
      return;
    }
    setFormErr("");
    const folio = `R4-${String(Date.now()).slice(-6)}`;
    downloadOrderPdf({
      folio,
      customerName: customerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      organization: organization.trim(),
      orderType,
      colors: effectiveColors,
      texture: selectedTexture,
      sizesSummary: effectiveSizesSummary,
      totalUnits: effectiveUnits,
      customization,
      notes,
      items,
      manualModel,
      estimatedTotal: totalAmount > 0 ? totalAmount : manualQty * 55.99,
    });
    setPdfSuccess(folio);
  };

  return (
    <section
      ref={ref}
      id="cleo"
      data-tone="dark"
      aria-label="Asistente C.L.E.O. y Ficha de Pedido"
      className="relative z-10 min-h-[100svh] w-full overflow-hidden bg-[#070709] px-4 pb-16 pt-28 text-white sm:px-8"
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)",
        backgroundSize: "26px 26px",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 65% 50% at 50% 0%, rgba(197,255,51,0.07), transparent 70%)" }}
      />

      <div className="relative mx-auto max-w-[1440px]">
        <header className="mb-8 text-center">
          <Typed
            as="h2"
            start={seen}
            speed={16}
            segments={mdSegs("**C.L.E.O.** calcula tu talla y **arma tu pedido.**")}
            boldClass="font-bold text-white"
            lightClass="font-normal text-white/70"
            className="text-[clamp(1.65rem,3vw,2.6rem)] leading-tight tracking-[-0.03em]"
          />
          <p className="mt-1.5 text-sm text-white/55">
            Resuelve medidas con nuestra IA a la izquierda y genera tu Ficha Oficial en PDF a la derecha.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* PANEL IZQUIERDO: CHATBOT IA C.L.E.O. */}
          <div className="flex min-h-[540px] flex-col overflow-hidden rounded-[28px] border border-white/12 bg-[#0b0c10]/90 shadow-2xl backdrop-blur-xl lg:col-span-5 lg:min-h-[680px]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-full border border-[#c5ff33]/35 bg-black">
                  <ThinkingOrb state={thinking ? "searching" : "working"} size={32} theme="dark" color="#c5ff33" paused={!visible} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold tracking-[0.14em] text-white">C.L.E.O.</h3>
                    <span className="h-2 w-2 rounded-full bg-[#c5ff33] shadow-[0_0_8px_#c5ff33]" />
                  </div>
                  <p className="text-[11.5px] text-white/50">IA de medidas y confección RangoT4</p>
                </div>
              </div>
              {recommendedSize && (
                <span className="rounded-full border border-[#c5ff33]/40 bg-[#c5ff33]/10 px-2.5 py-1 text-[11px] font-bold text-[#c5ff33]">
                  Talla sugerida: {recommendedSize}
                </span>
              )}
            </div>

            {/* Historial de conversación */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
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
                        ? "rounded-br-sm bg-[#c5ff33] font-medium text-black"
                        : "rounded-bl-sm border border-white/10 bg-white/[0.06] text-white/90"
                    }`}
                  >
                    {m.text.split("**").map((seg, i) =>
                      i % 2 === 1 ? (
                        <strong key={i} className={m.role === "user" ? "font-bold" : "font-bold text-[#c5ff33]"}>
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
                      className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#c5ff33]/50 bg-[#c5ff33]/12 px-3 py-1 text-[11.5px] font-semibold text-[#c5ff33] transition hover:bg-[#c5ff33] hover:text-black"
                    >
                      <Check className="size-3" /> Aplicar talla {m.suggestedSize} al formulario →
                    </button>
                  )}
                </motion.div>
              ))}

              {thinking && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white/70 w-fit">
                  <ThinkingOrb state="searching" size={20} theme="dark" color="#c5ff33" />
                  <span>C.L.E.O. analizando medidas…</span>
                </div>
              )}
            </div>

            {/* Sugerencias rápidas */}
            <div className="flex flex-wrap gap-1.5 px-5 pb-2.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendCleo(chip)}
                  className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/70 transition hover:border-[#c5ff33]/55 hover:text-[#c5ff33]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Barra de entrada estilo anark17r/ai-thiking-orb-and-input con expansión vertical hacia abajo */}
            <div className="p-4 pt-1">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCleo();
                }}
                className="relative rounded-[24px] p-[1.5px]"
                style={{
                  background:
                    "linear-gradient(95deg, rgba(197,255,51,0.45), rgba(56,189,248,0.35), rgba(197,255,51,0.6), rgba(255,255,255,0.18))",
                }}
              >
                <div className="relative flex items-end gap-2 rounded-[22.5px] bg-[#0f1014] px-3.5 py-2.5">
                  <Sparkles className="mb-2 size-4 shrink-0 text-[#c5ff33]/80" />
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
                    placeholder="Pregunta a C.L.E.O. (ej. mido 1.78 y peso 80 kg)…"
                    className="max-h-32 min-h-[24px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-[14px] leading-snug text-white whitespace-pre-wrap break-words placeholder:text-white/40 focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={thinking || !input.trim()}
                    aria-label="Enviar mensaje a C.L.E.O."
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-white/12 text-white transition hover:bg-[#c5ff33] hover:text-black disabled:opacity-40"
                  >
                    {thinking ? (
                      <ThinkingOrb state="searching" size={20} theme="dark" color="#c5ff33" />
                    ) : (
                      <ArrowUp className="size-4" strokeWidth={2.4} />
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* PANEL DERECHO: ENCUESTA PROFESIONAL DE PEDIDO */}
          <form
            onSubmit={handleDownloadPdf}
            className="flex flex-col justify-between rounded-[28px] border border-white/12 bg-[#0b0c10]/90 p-5 shadow-2xl backdrop-blur-xl sm:p-7 lg:col-span-7"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#c5ff33]">
                    Encuesta oficial de pedido
                  </span>
                  <h3 className="mt-0.5 text-xl font-bold tracking-tight text-white">Confirma los datos de tu confección</h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white/85">
                  <ShoppingBag className="size-3.5 text-[#c5ff33]" />
                  {totalQty > 0 ? `${totalQty} prenda(s) desde tu carrito` : "Pedido personalizado"}
                </span>
              </div>

              {/* Resumen sincronizado del Carrito (si hay prendas agregadas en Página 5) */}
              {items.length > 0 ? (
                <div className="rounded-2xl border border-[#c5ff33]/30 bg-[#c5ff33]/[0.05] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#c5ff33]">Prendas cargadas automáticamente de tu carrito</span>
                    <span className="text-xs font-bold tabular-nums text-white">
                      Est. ${totalAmount.toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {items.map((it) => (
                      <div
                        key={`${it.code}-${it.size}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-black/45 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={it.image} alt={it.name} className="h-9 w-8 rounded-lg bg-white object-contain p-0.5" />
                          <span className="truncate font-semibold text-white">
                            {it.qty}× {it.name} <span className="text-white/55">({it.code}) · Talla {it.size}</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(it.code, it.size)}
                          aria-label={`Quitar ${it.name}`}
                          className="text-white/45 hover:text-red-400"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-white/70">Modelo de referencia</span>
                    <select
                      value={manualModel}
                      onChange={(e) => setManualModel(e.target.value)}
                      className="h-10 w-full rounded-xl border border-white/15 bg-[#121318] px-3 text-sm text-white focus:border-[#c5ff33] focus:outline-none"
                    >
                      {CATALOGO_MODELOS.map((m) => (
                        <option key={m.code} value={`${m.name} (${m.code})`}>
                          {m.name} ({m.code})
                        </option>
                      ))}
                      <option value="Diseño 100% desde cero">Diseño 100% desde cero</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-white/70">Cantidad total estimada</span>
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      value={manualQty}
                      onChange={(e) => setManualQty(Math.max(1, Number(e.target.value) || 1))}
                      className="h-10 w-full rounded-xl border border-white/15 bg-[#121318] px-3 text-sm text-white focus:border-[#c5ff33] focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {/* Datos del cliente */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-white/70">Nombre completo *</span>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Carlos Mendoza"
                    className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-white/70">WhatsApp / Teléfono *</span>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+58 412-0000000"
                    className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>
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
                  <span className="mb-1 block text-xs font-medium text-white/70">Empresa, Unidad o Equipo</span>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Opcional"
                    className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>
              </div>

              {/* Tipo de pedido + Acabado */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-white/70">Tipo de pedido</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["Personal (1–5 uds)", "Equipo (6–24)", "Lote (25+)"].map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => setOrderType(tp)}
                        className={`rounded-xl border px-2 py-2 text-[11px] font-semibold transition ${
                          orderType === tp
                            ? "border-[#c5ff33] bg-[#c5ff33]/15 text-[#c5ff33]"
                            : "border-white/12 bg-white/[0.03] text-white/65 hover:border-white/30"
                        }`}
                      >
                        {tp.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-white/70">Personalización</span>
                  <select
                    value={customization}
                    onChange={(e) => setCustomization(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/15 bg-[#121318] px-3 text-xs text-white focus:border-[#c5ff33] focus:outline-none"
                  >
                    <option value="Sublimado 4K + Logo personalizado">Sublimado 4K + Logo personalizado</option>
                    <option value="Bordado institucional + Sublimado">Bordado institucional + Sublimado</option>
                    <option value="Prenda limpia sin logos">Prenda limpia sin logos</option>
                  </select>
                </label>
              </div>

              {/* Colores + Textura Exclusiva */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-white/70">Colores principales deseados</span>
                  {selectedTexture && (
                    <span className="rounded-full bg-[#c5ff33]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#c5ff33]">
                      {selectedTexture}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_PRESETS.map((c) => {
                    const active = selectedColors.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleColor(c)}
                        className={`rounded-full border px-3 py-1 text-[11.5px] font-medium transition ${
                          active
                            ? "border-[#c5ff33] bg-[#c5ff33] font-bold text-black"
                            : "border-white/15 bg-white/[0.04] text-white/75 hover:border-white/35"
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                  <input
                    type="text"
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    placeholder="Otro color…"
                    className="h-7 w-32 rounded-full border border-white/15 bg-transparent px-3 text-[11.5px] text-white placeholder:text-white/35 focus:border-[#c5ff33] focus:outline-none"
                  />
                </div>
              </div>

              {/* Tallas (Adultos + Niños) */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-white/70">
                  Tallas requeridas {items.length > 0 ? "(ya incluidas desde tu carrito + extras opcionales)" : "(Adultos y Niños)"}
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
                  <span className="mx-1 self-center text-[10px] uppercase tracking-wider text-white/35">Niños:</span>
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

              {/* Notas adicionales */}
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-white/70">Indicaciones de logos, espalda o entrega</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Logo en pecho izquierdo, nombre en espalda, entrega en Caracas…"
                  className="w-full resize-y rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                />
              </label>

              {formErr && <p className="text-xs font-medium text-red-400">{formErr}</p>}

              <AnimatePresence>
                {pdfSuccess && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c5ff33]/40 bg-[#c5ff33]/10 px-4 py-2.5 text-xs text-white"
                  >
                    <span>
                      ✓ Ficha <strong className="text-[#c5ff33]">{pdfSuccess}</strong> descargada en PDF.
                    </span>
                    <a
                      href={waLink(buildOrderMessage(pdfSuccess))}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-[#c5ff33] underline"
                    >
                      Enviar ahora por WhatsApp →
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Botón StarButton con blur y verde fluorescente para Obtener PDF + enlace WhatsApp */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <StarButton
                type="submit"
                glowAura
                lightColor="#c5ff33"
                lightWidth={130}
                duration={2.4}
                className="h-12 flex-1 px-6 text-sm font-bold sm:flex-none"
              >
                <FileDown className="size-4 text-[#c5ff33]" />
                <span>Obtener Ficha PDF</span>
              </StarButton>

              <button
                type="button"
                onClick={() => {
                  const folio = pdfSuccess || `R4-${String(Date.now()).slice(-6)}`;
                  window.open(waLink(buildOrderMessage(folio)), "_blank", "noopener");
                }}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/18 bg-white/[0.05] px-5 text-xs font-semibold text-white/90 backdrop-blur transition hover:border-[#c5ff33]/65 hover:text-[#c5ff33]"
              >
                <MessageCircle className="size-4" />
                <span>Enviar por WhatsApp</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
