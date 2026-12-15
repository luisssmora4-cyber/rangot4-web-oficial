import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { Typed } from "@/components/site/Typed";
import { waLink } from "@/data/site";

interface Props {
  /** Modelo que está al frente en el carrusel */
  model: { name: string; code: string };
}

function reply(q: string, m: Props["model"]) {
  const t = q.toLowerCase();
  if (/talla|medida/.test(t)) return `Trabajamos tallas de adulto XS a 3XL y de niño 6 a 16. Confírmanos la tuya y cotizamos el ${m.name}.`;
  if (/precio|cuesta|cuánto|cuanto|costo/.test(t)) return `Para darte el precio exacto del ${m.name} necesitamos cantidad y tallas. Escríbenos o completa el pedido abajo.`;
  if (/logo|bordado|sublim|personaliz|diseño/.test(t)) return `Cada prenda se personaliza con tu logo y colores. Cuéntanos tu idea sobre el ${m.name} y la llevamos a diseño.`;
  return `Recibido. Con el ${m.name} (${m.code}) como base, el equipo te responde por WhatsApp con detalles, tallas y tiempos.`;
}

/** IA rápida en Proyectos Nuevos: animación in-situ con textarea auto-ajustable para que el texto nunca se corte. */
export function AskAssistant({ model }: Props) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [ans, setAns] = useState<{ q: string; text: string } | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const resize = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 108)}px`;
  };

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = q.trim();
    if (!text || busy) return;
    setBusy(true);
    setAns(null);
    let answer = "";
    try {
      const host = typeof window !== "undefined" ? window.location.hostname : "";
      const hasServerlessApi =
        host === "rangot4.com" || host === "www.rangot4.com" || host.endsWith(".vercel.app");
      if (!hasServerlessApi) throw new Error("CLEO_STATIC_PREVIEW");
      const res = await fetch("/api/cleo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          context: `Proyectos Nuevos — Modelo en pantalla: ${model.name} (${model.code})`,
          history: [],
        }),
      });
      if (!res.ok) throw new Error("CLEO_FALLBACK");
      const data = (await res.json()) as { reply?: string };
      if (!data.reply?.trim()) throw new Error("CLEO_EMPTY");
      answer = data.reply.trim();
    } catch {
      await new Promise((r) => window.setTimeout(r, 1100));
      answer = reply(text, model);
    }
    setAns({ q: text, text: answer });
    setBusy(false);
    setQ("");
    if (taRef.current) taRef.current.style.height = "auto";
  };

  return (
    <div className="relative w-full max-w-md">
      <form
        onSubmit={send}
        className="flex items-end gap-1.5 rounded-[26px] border border-white/15 bg-white/[0.06] p-1.5 pl-4 backdrop-blur-md transition-colors focus-within:border-[#c5ff33]/65"
      >
        <label htmlFor="r4-ask" className="sr-only">
          Pregunta por un modelo, tela o talla
        </label>
        <textarea
          id="r4-ask"
          ref={taRef}
          rows={1}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            resize(e.target);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          disabled={busy}
          placeholder={busy ? "Buscando señal…" : "Pregunta por un modelo, tela o talla"}
          className="max-h-28 min-w-0 flex-1 resize-none self-center bg-transparent py-2 text-[14.5px] leading-snug text-white placeholder:text-white/45 focus:outline-none disabled:opacity-70"
        />
        <button
          type="submit"
          aria-label={busy ? "Buscando señal" : "Enviar pregunta"}
          className={`relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full transition ${
            busy
              ? "border border-[#c5ff33]/50 bg-black/85 text-[#c5ff33]"
              : "bg-white/10 text-white hover:bg-[#c5ff33] hover:text-black"
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            {busy ? (
              <motion.span key="o" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="grid place-items-center">
                <ThinkingOrb state="searching" size={32} theme="dark" color="#c5ff33" />
              </motion.span>
            ) : (
              <motion.span key="a" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}>
                <ArrowUp className="size-[17px]" strokeWidth={2.4} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </form>

      <AnimatePresence>
        {ans && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-full left-0 right-0 z-30 mb-3 rounded-3xl border border-white/15 bg-black/90 p-4 text-left shadow-2xl backdrop-blur-xl"
            role="status"
          >
            <Typed segments={[{ text: ans.text }]} speed={12} as="p" className="text-[13.5px] leading-snug text-white/90" />
            <div className="mt-3 flex items-center gap-4 text-[12.5px]">
              <a
                className="font-semibold text-[#c5ff33] hover:underline"
                target="_blank"
                rel="noreferrer"
                href={waLink(`Hola RangoT4, una pregunta sobre el ${model.name} (${model.code}): ${ans.q}`)}
              >
                Continuar por WhatsApp →
              </a>
              <button type="button" onClick={() => setAns(null)} className="text-white/45 hover:text-white">
                Cerrar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
