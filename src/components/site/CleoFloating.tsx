import { fmtEUR } from "@/lib/formatMoney";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, MessageCircle, Sparkles, X } from "lucide-react";
import { cleoReply } from "@/components/sections/CleoOrder";
import { CleoDotOrb } from "@/components/site/CleoDotOrb";
import { openClubPopup } from "@/components/site/ClubPopup";
import { useCart } from "@/context/CartContext";
import { waBigOrderLink } from "@/data/site";
import { getApiUrl } from "@/lib/apiBase";

type ChatMessage = { role: "assistant" | "user"; text: string };

interface SectionHint {
  id: string;
  title: string;
  bubble: string;
  suggestions: string[];
}

type DockSide = "left" | "right";
interface DockPosition { side: DockSide; top: number }

const DOCK_POSITION_KEY = "rangot4-cleo-dock-position-v1";
const CLEO_BUTTON_HEIGHT = 48;

function bottomClearance(aboveTextureBar: boolean) {
  if (!aboveTextureBar) return 40;
  return window.innerWidth < 640 ? 132 : 116;
}

function clampDockTop(top: number, aboveTextureBar: boolean) {
  const min = Math.min(160, Math.max(96, Math.round(window.innerHeight * 0.35)));
  const max = Math.max(min, window.innerHeight - CLEO_BUTTON_HEIGHT - bottomClearance(aboveTextureBar));
  return Math.min(max, Math.max(min, top));
}

function readDockPosition(aboveTextureBar: boolean): DockPosition {
  if (typeof window === "undefined") return { side: "right", top: 200 };
  const defaultTop = clampDockTop(window.innerHeight - CLEO_BUTTON_HEIGHT - bottomClearance(aboveTextureBar), aboveTextureBar);
  try {
    const stored = JSON.parse(window.localStorage.getItem(DOCK_POSITION_KEY) || "null") as Partial<DockPosition> | null;
    if (stored && (stored.side === "left" || stored.side === "right") && Number.isFinite(stored.top)) {
      return { side: stored.side, top: clampDockTop(Number(stored.top), aboveTextureBar) };
    }
  } catch {
    // Usa la posición inicial si el almacenamiento del navegador está desactivado.
  }
  return { side: "right", top: defaultTop };
}

const SECTION_HINTS: Record<string, SectionHint> = {
  home: {
    id: "home",
    title: "Portada",
    bubble: "¡Hola! Soy C.L.E.O. ¿Qué te trae por acá?",
    suggestions: ["Quiero ver chaquetas", "Busco mi talla ideal", "Cotizar pedido grande"],
  },
  senal: {
    id: "senal",
    title: "Señal de hoy",
    bubble: "¿Te gustó tu señal de hoy? Puedes descargarla en 9 diseños.",
    suggestions: ["Ir al catálogo", "¿Qué prendas confeccionan?"],
  },
  nosotros: {
    id: "nosotros",
    title: "Quiénes somos",
    bubble: "Confeccionamos 100% en Venezuela. ¿Tienes alguna consulta?",
    suggestions: ["¿Cuánto tarda un pedido?", "Cotizar para mi equipo"],
  },
  nuevo: {
    id: "nuevo",
    title: "Lo nuevo",
    bubble: "¿Te llamó la atención alguno de los lanzamientos nuevos?",
    suggestions: ["Quiero personalizar un modelo", "Ver precios en euros"],
  },
  modelos: {
    id: "modelos",
    title: "Catálogo",
    bubble: "¿Necesitas ayuda para escoger tu talla o modelo?",
    suggestions: ["Mido 1.78 y peso 80 kg", "Precio de chaquetas y A1WIN", "Cotizar pedido grande con Juan"],
  },
  texturas: {
    id: "texturas",
    title: "Texturas Exclusivas",
    bubble: "¿Buscas una textura exclusiva o quieres solicitar tu clave VIP?",
    suggestions: ["¿Cómo funciona el código VIP?", "Quiero crear mi propio diseño"],
  },
  cleo: {
    id: "cleo",
    title: "Arma tu pedido",
    bubble: "Te ayudo a cuadrar tallas, ubicación de logos o fechas de entrega.",
    suggestions: ["¿Qué tamaños de logo usan?", "¿Cuánto tarda la producción?"],
  },
  clientes: {
    id: "clientes",
    title: "Clientes",
    bubble: "¿Prefieres un diseño propio para tu equipo? Te lo creamos desde cero…",
    suggestions: ["Quiero un diseño propio", "Cotizar pedido grande con Juan"],
  },
  contacto: {
    id: "contacto",
    title: "Contacto",
    bubble: "¿Prefieres un diseño propio o un lote corporativo? Te lo creamos.",
    suggestions: ["Hablar con Juan por WhatsApp", "Volver al catálogo"],
  },
};

function detectActiveSection(): SectionHint {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>("main section[id], #contacto"));
  const marker = window.innerHeight * 0.45;
  // Recorremos de abajo hacia arriba porque #home es sticky (z-0) y siempre ocupa 0..100svh detrás
  for (let i = candidates.length - 1; i >= 0; i -= 1) {
    const el = candidates[i];
    const r = el.getBoundingClientRect();
    if (r.top <= marker && r.bottom > marker && SECTION_HINTS[el.id]) {
      return SECTION_HINTS[el.id];
    }
  }
  return SECTION_HINTS.home;
}

/** Asistente global C.L.E.O. presente en toda la web:
 *  - Botón flotante combinando uilayout.contact/button-5 (deslizado verde al hover/tap con texto CLEO)
 *    + abishek1512/button-1 (borde giratorio verde fluorescente y negro).
 *  - Globo contextual automático según la página que visita el usuario.
 *  - Conversación natural en vivo con Gemini + OpenAI entrelazados vía /api/cleo. */
export function CleoFloating({ aboveTextureBar = false }: { aboveTextureBar?: boolean }) {
  const { groupedItems, totalQty, totalAmount, setRecommendedSize } = useCart();
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<SectionHint>(SECTION_HINTS.home);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [dockPosition, setDockPosition] = useState<DockPosition>(() => readDockPosition(aboveTextureBar));
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "¡Hola! Soy C.L.E.O., tu asesora personal de RangoT4. Pregúntame lo que necesites sobre modelos, tallas, precios en euros, personalización o pedidos grandes.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const shownHintsRef = useRef(new Set<string>());
  const lastHintAtRef = useRef(0);
  const dragRef = useRef<{ startX: number; startY: number; startTop: number; startSide: DockSide; moved: boolean } | null>(null);
  const suppressToggleRef = useRef(false);

  // Detecta la sección activa al hacer scroll y actualiza el saludo contextual
  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const next = detectActiveSection();
      setContext((prev) => {
        if (prev.id !== next.id) {
          return next;
        }
        return prev;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Solo muestra una sugerencia tras 4 s de permanencia; cada sección aparece una vez
  // por visita y hay una pausa global para que C.L.E.O. no interrumpa la navegación.
  useEffect(() => {
    setBubbleVisible(false);
    if (open || shownHintsRef.current.has(context.id)) return;

    const cooldown = Math.max(0, 45_000 - (Date.now() - lastHintAtRef.current));
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "hidden") return;
      shownHintsRef.current.add(context.id);
      lastHintAtRef.current = Date.now();
      setBubbleVisible(true);
    }, Math.max(4_000, cooldown));
    return () => window.clearTimeout(timer);
  }, [context.id, open]);

  useEffect(() => {
    const resize = () => setDockPosition((current) => ({ ...current, top: clampDockTop(current.top, aboveTextureBar) }));
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [aboveTextureBar]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DOCK_POSITION_KEY, JSON.stringify(dockPosition));
    } catch {
      // La posición puede moverse durante esta visita aunque no se pueda guardar.
    }
  }, [dockPosition]);

  const onDockPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      startTop: dockPosition.top,
      startSide: dockPosition.side,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onDockPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (Math.hypot(deltaX, deltaY) > 7) drag.moved = true;
    if (!drag.moved) return;

    const side = Math.abs(deltaX) > 40
      ? (event.clientX < window.innerWidth / 2 ? "left" : "right")
      : drag.startSide;
    setDockPosition({ side, top: clampDockTop(drag.startTop + deltaY, aboveTextureBar) });
  };

  const onDockPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.moved) {
      suppressToggleRef.current = true;
      window.setTimeout(() => { suppressToggleRef.current = false; }, 180);
    }
  };

  const onDockKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!event.altKey || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const delta = event.key === "ArrowUp" ? -24 : 24;
      setDockPosition((current) => ({ ...current, top: clampDockTop(current.top + delta, aboveTextureBar) }));
    } else {
      setDockPosition((current) => ({ ...current, side: event.key === "ArrowLeft" ? "left" : "right" }));
    }
  };

  const dockStyle: CSSProperties = {
    top: `${dockPosition.top}px`,
    ...(dockPosition.side === "left" ? { left: "16px" } : { right: "16px" }),
  };
  const chatBelowButton = dockPosition.top < window.innerHeight * 0.48;
  const availableChatHeight = chatBelowButton
    ? window.innerHeight - dockPosition.top - 64
    : dockPosition.top - 24;

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, busy, open]);

  const sendMessage = async (rawText?: string) => {
    const message = (rawText ?? input).trim();
    if (!message || busy) return;
    const prevHistory = messages.slice(-12);
    const nextHistory = [...messages, { role: "user" as const, text: message }];
    setMessages(nextHistory);
    if (!rawText) setInput("");
    setBusy(true);

    // Atajos de navegación amigables cuando el usuario pide ir a una sección
    const lower = message.toLowerCase();
    if (lower === "ir al catálogo" || lower === "volver al catálogo" || lower === "quiero ver chaquetas") {
      document.getElementById("modelos")?.scrollIntoView({ behavior: "smooth" });
    }

    const cartSummary =
      totalQty > 0
        ? ` | Carrito (${totalQty} uds, ${fmtEUR(totalAmount)}): ${groupedItems
            .slice(0, 4)
            .map((g) => `${g.name} [${g.entries.map((e) => `${e.size}×${e.qty}`).join(",")}]`)
            .join("; ")}`
        : "";

    try {
      const response = await fetch(getApiUrl("/api/cleo"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          context: `Sección: ${context.title}${cartSummary}`,
          history: prevHistory,
        }),
      });
      if (!response.ok) throw new Error(`CLEO_HTTP_${response.status}`);
      const payload = (await response.json()) as { reply?: string; suggestedSize?: string };
      if (!payload.reply?.trim()) throw new Error("CLEO_EMPTY");
      if (payload.suggestedSize) setRecommendedSize(payload.suggestedSize);
      setMessages((prev) => [...prev, { role: "assistant", text: payload.reply!.trim() }]);
    } catch {
      // Respaldo amigable únicamente si el servidor IA está reiniciando o sin conexión
      await new Promise((r) => window.setTimeout(r, 450));
      let reply = "";
      if (/^(hola|buenas|ey|hey|buen d[ií]a|buenas tardes|buenas noches|saludos|qu[eé] tal|como estas|c[oó]mo est[aá]s)[\s!?.]*$/i.test(lower)) {
        const greetings = [
          "¡Hola! Qué gusto saludarte por acá. Cuéntame, ¿estás buscando alguna chaqueta, calzado o quieres armar un pedido personalizado?",
          "¡Hola de nuevo! Aquí sigo contigo en línea. Dime qué modelo te llamó la atención o en qué te puedo asesorar.",
          "¡Buenas! Todo listo por acá en RangoT4. ¿Quieres que veamos tallas, precios en euros o personalización con tus logos?",
        ];
        reply = greetings[nextHistory.length % greetings.length];
      } else if (/precio|cuesta|vale|bcv|oferta|zapato|a1win|franela/.test(lower)) {
        reply =
          "¡Con gusto! Todos nuestros precios están expresados en euros:\n• Chaquetas (Cortaviento, Cuello Mao y Presentación): 69,99 €\n• Calzados A1WIN Pro (3 combinaciones): oferta especial 55 € (antes 69,99 €)\n• Franelas deportivas: 24,99 €\n• Texturas VIP exclusivas: primera selección 13 €, adicionales 10 €\n\nSi planeas un pedido grande o institucional, puedo conectarte directo con Juan para darte una cotización especial.";
      } else if (/propio|desde cero|nuevo diseño|crear/.test(lower)) {
        reply =
          "¡Claro que sí! En RangoT4 creamos diseños propios desde cero: tela, colores, patrón, logos en 5 zonas y grados militares. Cuéntame cuántas unidades estimas y te ayudo a armarlo o te conecto directo con Juan por WhatsApp.";
      } else if (/juan|mayor|grande|corporativ|empresa|cotiz|100|200|500|1000/.test(lower)) {
        reply =
          "¡Excelente! Para pedidos grandes y cotizaciones corporativas contamos con atención prioritaria directa con Juan. Puedes escribirle en un clic con el botón de abajo o dejar armada tu Ficha PDF en la sección de Pedido.";
      } else if (/tarda|tiempo|entrega|dias|días|fecha|calendario/.test(lower)) {
        reply =
          "Nuestro tiempo estándar de confección es de 10 días hábiles desde la fecha de inicio que elijas en el calendario de Pedido. Para lotes grandes (100+ unidades) reservamos 15 días hábiles y coordinamos contigo para asegurar entrega puntual.";
      } else if (/vip|código|codigo|textura/.test(lower)) {
        reply =
          "Las Texturas Exclusivas se activan con un código VIP de 6 dígitos. La primera selección cuesta 13 € y las adicionales 10 €. El acceso dura 24 horas y los usuarios registrados pueden solicitar renovación gratuita por WhatsApp.";
      } else {
        const smartObj = cleoReply(message);
        if (smartObj.suggestedSize) setRecommendedSize(smartObj.suggestedSize);
        const smart = smartObj.text.replace(/\*\*/g, "");
        reply = `${smart}${totalQty > 0 ? `\n\nVeo que ya llevas ${totalQty} unidad(es) en tu carrito (${fmtEUR(totalAmount)}).` : ""}`;
      }
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <div style={dockStyle} className={`fixed z-[82] ${dockPosition.side === "left" ? "left-4" : "right-4"}`}>
      {/* Ventana de conversación fluida con C.L.E.O. */}
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ maxHeight: `${Math.max(280, Math.min(560, availableChatHeight))}px` }}
            className={`absolute z-20 flex h-[min(72svh,560px)] w-[min(395px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[26px] border border-[#c5ff33]/45 bg-[#080909]/96 text-white shadow-[0_26px_90px_rgba(0,0,0,0.72)] backdrop-blur-2xl ${chatBelowButton ? "top-full mt-3" : "bottom-full mb-3"} ${dockPosition.side === "left" ? "left-0" : "right-0"}`}
            aria-label="Asistente C.L.E.O."
          >
            <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-full border border-[#c5ff33]/40 bg-black">
                  <CleoDotOrb size={32} thinking={busy} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-bold tracking-[0.18em] text-[#c5ff33]">C.L.E.O.</h2>
                    <span className="size-1.5 rounded-full bg-[#c5ff33]" />
                  </div>
                  <p className="max-w-[235px] truncate text-[10.5px] text-white/55">
                    En vivo · {context.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar C.L.E.O."
                className="grid size-8 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
              >
                <X className="size-4" />
              </button>
            </header>

            {/* Mensajes */}
            <div ref={listRef} className="r4-scroll flex-1 space-y-2.5 overflow-y-auto px-4 py-3.5">
              {messages.map((item, idx) => (
                <div key={`${idx}-${item.role}`} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                  <p
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                      item.role === "user"
                        ? "rounded-br-sm bg-[#c5ff33] font-medium text-black"
                        : "rounded-bl-sm border border-white/10 bg-white/[0.06] text-white/90"
                    }`}
                  >
                    {item.text}
                  </p>
                </div>
              ))}
              {busy && (
                <div className="flex items-center gap-2 text-xs text-[#c5ff33]">
                  <Sparkles className="size-3.5 animate-pulse" />
                  <span>C.L.E.O. está escribiendo…</span>
                </div>
              )}
            </div>

            {/* Sugerencias rápidas contextuales según la página actual */}
            <div className="flex flex-wrap gap-1.5 border-t border-white/8 px-3.5 pt-2.5">
              {context.suggestions.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendMessage(chip)}
                  className="rounded-full border border-white/14 bg-white/[0.04] px-2.5 py-1 text-[10.5px] font-medium text-white/80 transition hover:border-[#c5ff33]/70 hover:text-[#c5ff33]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Acceso directo a Juan para pedidos grandes */}
            <div className="px-3.5 pt-2">
              <a
                href={waBigOrderLink(`C.L.E.O. me conectó desde "${context.title}" en rangot4.com.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#c5ff33]/90 transition hover:text-[#c5ff33]"
              >
                <MessageCircle className="size-3.5" />
                <span>¿Pedido grande? Habla directo con Juan por WhatsApp →</span>
              </a>
            </div>

            {/* Barra de escritura con auto-salto hacia abajo */}
            <form
              onSubmit={onSubmit}
              className="m-3 flex items-end gap-2 rounded-2xl border border-white/16 bg-white/[0.06] p-2 focus-within:border-[#c5ff33]/75"
            >
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Pregúntame lo que quieras…"
                aria-label="Escribe tu pregunta a C.L.E.O."
                className="max-h-24 min-h-8 min-w-0 flex-1 resize-none bg-transparent px-2 py-1.5 text-xs leading-snug text-white outline-none placeholder:text-white/40"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Enviar mensaje"
                className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#c5ff33] text-black transition hover:brightness-95 disabled:opacity-35"
              >
                <ArrowUp className="size-4" strokeWidth={2.5} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Mensaje contextual siempre encima de C.L.E.O. */}
      <AnimatePresence>
        {!open && bubbleVisible && (
          <motion.div
            key={context.id}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute ${aboveTextureBar ? "bottom-[calc(100%+54px)]" : "bottom-full"} mb-2 flex w-max max-w-[min(310px,calc(100vw-2rem))] items-center gap-2 rounded-2xl border border-[#c5ff33]/40 bg-[#080909]/95 px-3.5 py-2.5 text-left text-[11.5px] leading-snug text-white shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:max-w-[300px] sm:text-xs ${dockPosition.side === "left" ? "left-0 rounded-bl-sm" : "right-0 rounded-br-sm"}`}
          >
            <button type="button" onClick={() => setOpen(true)} className="flex-1 text-left transition hover:text-[#c5ff33]">
              {context.bubble}
            </button>
            <button type="button" onClick={() => setBubbleVisible(false)} aria-label="Ocultar sugerencia" className="grid size-5 shrink-0 place-items-center rounded-full text-white/45 transition hover:bg-white/10 hover:text-white">
              <X className="size-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {aboveTextureBar && (
        <div className={`absolute bottom-full mb-2 flex items-center gap-2 ${dockPosition.side === "left" ? "left-0" : "right-0"}`}>
          <button
            type="button"
            onClick={openClubPopup}
            aria-label="Abrir Club RangoT4"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-neutral-400/45 bg-neutral-950/90 px-3.5 text-xs font-bold text-neutral-200 shadow-[0_6px_24px_rgba(0,0,0,0.35)] backdrop-blur-xl transition duration-300 hover:border-neutral-200 hover:bg-neutral-200 hover:text-neutral-950 active:scale-95"
          >
            <Sparkles className="size-3.5" /> Club
          </button>
        </div>
      )}

      {/* Borde rotatorio neon y botón desplazable por los laterales */}
      <div className="r4-cleo-ring rounded-full p-[2px] shadow-[0_10px_34px_rgba(197,255,51,0.28)]">
        <button
          type="button"
          onClick={() => {
            if (suppressToggleRef.current) return;
            setOpen((value) => !value);
          }}
          onPointerDown={onDockPointerDown}
          onPointerMove={onDockPointerMove}
          onPointerUp={onDockPointerUp}
          onPointerCancel={onDockPointerUp}
          onKeyDown={onDockKeyDown}
          aria-expanded={open}
          aria-label={open ? "Cerrar C.L.E.O." : "Abrir C.L.E.O.; arrástrala para cambiarla de posición"}
          title="Arrastra para mover C.L.E.O. por los laterales. Usa Alt + flechas para ajustarla."
          className="group relative flex h-12 min-w-[54px] touch-none select-none cursor-grab items-center justify-center overflow-hidden rounded-full bg-[#090a09] px-4 text-xs font-bold tracking-[0.14em] text-[#c5ff33] transition-all duration-300 hover:min-w-[116px] active:scale-95 active:cursor-grabbing"
        >
          <span className="flex items-center gap-1.5 transition-all duration-300 group-hover:-translate-y-10 group-hover:opacity-0">
            {open ? <X className="size-5" /> : <MessageCircle className="size-5" />}
            <span className="hidden text-[11px] font-bold tracking-[0.16em] text-white/90 sm:inline">CLEO</span>
          </span>
          <span className="absolute inset-0 flex translate-y-11 items-center justify-center gap-1.5 rounded-full bg-[#c5ff33] text-black opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:rounded-none group-hover:opacity-100">
            {open ? <X className="size-4" strokeWidth={2.6} /> : <MessageCircle className="size-4" strokeWidth={2.5} />}
            <span className="text-[12px] font-extrabold tracking-[0.16em]">CLEO</span>
          </span>
        </button>
      </div>
    </div>
  );
}
