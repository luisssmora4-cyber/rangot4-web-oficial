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
  if (/precio|cuesta|cuánto|cuanto|costo/.test(t)) return `Para darte el precio exacto del ${m.name} necesitamos cantidad y tallas. Escríbenos y lo cotizamos al momento.`;
  if (/logo|bordado|sublim|personaliz|diseño/.test(t)) return `Cada prenda se personaliza con tu logo y colores. Cuéntanos tu idea sobre el ${m.name} y la llevamos a diseño.`;
  return `Recibido. Con el ${m.name} (${m.code}) como base, el equipo te responde por WhatsApp con detalles, tallas y tiempos.`;
}

/** IA personalizada: la animación ocurre en el mismo lugar. El ícono es siempre la flecha; al enviar,
 *  la flecha cede su sitio al orbe «buscando señal» y luego vuelve. */
export function AskAssistant({ model }: Props) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [ans, setAns] = useState<{ q: string; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const send = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = q.trim();
    if (!text || busy) return;
    setBusy(true);
    setAns(null);
    window.setTimeout(() => {
      setAns({ q: text, text: reply(text, model) });
      setBusy(false);
      setQ("");
    }, 2200);
  };

  return (
    <div className="relative w-full max-w-md">
      <form
        onSubmit={send}
        className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] p-1.5 pl-5 backdrop-blur-md transition-colors focus-within:border-[#c5ff33]/60"
      >
        <label htmlFor="r4-ask" className="sr-only">
          Pregunta por un modelo, tela o talla
        </label>
        <input
          id="r4-ask"
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={busy}
          placeholder={busy ? "Buscando señal…" : "Pregunta por un modelo, tela o talla"}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/45 focus:outline-none disabled:opacity-70"
        />
        <button
          type="submit"
          aria-label={busy ? "Buscando señal" : "Enviar pregunta"}
          className={`relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full transition ${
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
                <ArrowUp className="size-[18px]" strokeWidth={2.4} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </form>

      <AnimatePresence>
        {ans && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute left-0 right-0 top-full z-20 mt-3 rounded-3xl border border-white/12 bg-black/85 p-4 text-left shadow-2xl backdrop-blur-xl"
            role="status"
          >
            <Typed segments={[{ text: ans.text }]} speed={16} as="p" className="text-[14px] leading-snug text-white/90" />
            <div className="mt-3 flex items-center gap-4 text-[13px]">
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
