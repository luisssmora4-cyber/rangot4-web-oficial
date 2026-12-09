import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { WarpCarousel, type WarpCard } from "@/components/ui/warp-carousel";
import { GlowButton } from "@/components/ui/glow-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { AskAssistant } from "@/components/site/AskAssistant";
import { MODELOS, photo } from "@/data/models";
import { waLink } from "@/data/site";
import { useInView } from "@/hooks/useInView";

// Orden libre (no el del PDF): alterna estilos y colores para que la ola cambie de tono al arrastrar
const ORDEN = [1, 5, 2, 7, 10, 3, 12, 9, 8, 14, 4, 13, 6, 11];
const NEON: [string, string] = ["#c5ff33", "#39ff14"];

/** 4 · Proyectos nuevos */
export function Projects() {
  const [ref, seen] = useInView<HTMLElement>(0.2);
  const [live, setLive] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);

  const modelos = useMemo(() => ORDEN.map((n) => MODELOS.find((m) => m.n === n)!), []);
  const cards: WarpCard[] = useMemo(
    () =>
      modelos.map((m) => ({
        title: m.name,
        value: String(m.n),
        image: photo(m.n, "card"),
        focalY: m.focalY,
        glow: m.glow,
        tag: m.code,
      })),
    [modelos],
  );
  const cur = modelos[live] ?? modelos[0];

  return (
    <section
      ref={ref}
      id="nuevo"
      data-tone="dark"
      aria-label="Proyectos nuevos"
      className="relative z-10 min-h-[100svh] w-full overflow-hidden bg-black px-4 pb-8 pt-24 sm:px-8"
    >
      {/* resplandor ambiental que toma el color de la foto tocada */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[75%] transition-[background] duration-700"
        style={{ background: `radial-gradient(ellipse 70% 60% at 50% 100%, ${cur.glow}38, transparent 70%)` }}
      />

      <div className="relative mx-auto flex max-w-[1500px] flex-col gap-4">
        <header className="grid items-start gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-8">
          <Typed
            as="h2"
            start={seen}
            speed={26}
            segments={mdSegs("**Lo nuevo** que ya está **en terreno.**")}
            boldClass="font-bold text-white"
            lightClass="font-normal text-white/80"
            className="text-[clamp(1.6rem,2.6vw,2.4rem)] leading-tight tracking-[-0.03em] md:col-start-1"
          />
          <div className="hidden md:block" />
          <Typed
            as="p"
            start={seen}
            speed={16}
            segments={[
              {
                text: "Cada entrega nace desde cero: tela, patronaje e impresión de alta precisión hechos en Venezuela para rendir de verdad.",
              },
            ]}
            className="max-w-sm text-[13px] leading-snug text-white/65 md:ml-auto md:text-right"
          />
        </header>

        {/* IA personalizada + CTA */}
        <div className="relative z-30 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <AskAssistant model={{ name: cur.name, code: cur.code }} />
          <GlowButton
            colors={NEON}
            className="shrink-0 text-[15px] font-semibold"
            onClick={() =>
              window.open(waLink(`Hola RangoT4, quiero comprar el modelo ${cur.name} (${cur.code}).`), "_blank", "noopener")
            }
          >
            Comprar ahora
          </GlowButton>
        </div>

        <div className="relative h-[min(56svh,560px)] min-h-[420px] w-full">
          <WarpCarousel
            cards={cards}
            autoplay
            interval={4.2}
            step={1}
            background="#000000"
            warp={0.5}
            onLiveIndexChange={setLive}
            onFrontClick={(i) => setZoom(i)}
            ariaLabel="Modelos nuevos RangoT4"
          />
        </div>

        <div className="flex flex-col items-center gap-1 text-center" aria-live="polite">
          <span className="text-[11px] uppercase tracking-[0.3em] text-white/40">{cur.code} · Serie {cur.series}</span>
          <Typed
            key={cur.n}
            as="p"
            start={seen}
            speed={30}
            segments={[{ text: cur.name, bold: true }]}
            boldClass="font-semibold text-white"
            className="min-w-[8ch] text-xl tracking-tight"
          />
        </div>
      </div>

      {createPortal(
        <AnimatePresence>
          {zoom !== null && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
              role="dialog"
              aria-modal="true"
              aria-label={modelos[zoom].name}
              onClick={() => setZoom(null)}
            >
              <div className="flex max-h-full flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
                <img
                  src={photo(modelos[zoom].n, "full")}
                  alt={`${modelos[zoom].name} ${modelos[zoom].code}`}
                  className="max-h-[78svh] w-auto rounded-2xl"
                />
                <div className="flex items-center gap-3">
                  <GlowButton
                    colors={NEON}
                    onClick={() =>
                      window.open(waLink(`Hola RangoT4, quiero comprar el modelo ${modelos[zoom].name} (${modelos[zoom].code}).`), "_blank", "noopener")
                    }
                  >
                    Comprar ahora
                  </GlowButton>
                  <button
                    type="button"
                    onClick={() => setZoom(null)}
                    aria-label="Cerrar"
                    className="grid size-11 place-items-center rounded-full border border-white/25 text-white hover:bg-white/10"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </section>
  );
}
