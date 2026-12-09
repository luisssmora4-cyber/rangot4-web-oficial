import { useMemo, useState } from "react";
import { LiquidGlassCarousel, type LiquidGlassCarouselItem } from "@/components/ui/liquid-glass-carousel";
import { GlowButton } from "@/components/ui/glow-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { AskAssistant } from "@/components/site/AskAssistant";
import { MODELOS, photo } from "@/data/models";
import { waLink } from "@/data/site";
import { useInView } from "@/hooks/useInView";

// Orden editorial alternando paletas para que el lente de vidrio líquido brille en cada transición
const ORDEN = [1, 5, 2, 7, 10, 3, 12, 9, 8, 14, 4, 13, 6, 11];
const NEON: [string, string] = ["#c5ff33", "#39ff14"];

/** 4 · Proyectos nuevos: carrusel Liquid Glass con prioridad total a fotografías grandes y nítidas,
 *  título y subtítulo con efecto escritura, y barra inferior con IA in-situ + CTA Comprar ahora. */
export function Projects() {
  const [ref, seen] = useInView<HTMLElement>(0.18);
  const [live, setLive] = useState(0);

  const modelos = useMemo(() => ORDEN.map((n) => MODELOS.find((m) => m.n === n)!), []);
  const items: LiquidGlassCarouselItem[] = useMemo(
    () =>
      modelos.map((m) => ({
        title: `${m.name} · ${m.code}`,
        src: photo(m.n, "full"),
        aspect: 0.78,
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
      className="relative z-10 flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-black px-4 pb-6 pt-20 sm:px-8"
    >
      {/* Resplandor ambiental sincronizado al color dominante del modelo activo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] transition-[background] duration-700"
        style={{ background: `radial-gradient(ellipse 72% 58% at 50% 95%, ${cur.glow}2e, transparent 72%)` }}
      />

      <div className="relative mx-auto flex w-full max-w-[1520px] flex-1 flex-col justify-between gap-3">
        <header className="grid items-start gap-3 md:grid-cols-[1fr_auto_1fr] md:gap-8">
          <Typed
            as="h2"
            start={seen}
            speed={16}
            segments={mdSegs("**Lo nuevo** que ya está **en terreno.**")}
            boldClass="font-bold text-white"
            lightClass="font-normal text-white/80"
            className="text-[clamp(1.65rem,2.7vw,2.45rem)] leading-tight tracking-[-0.03em] md:col-start-1"
          />
          <div className="hidden md:block" />
          <Typed
            as="p"
            start={seen}
            speed={10}
            segments={[
              {
                text: "Cada entrega nace desde cero: tela, patronaje e impresión de alta precisión hechos en Venezuela para rendir de verdad.",
              },
            ]}
            className="max-w-sm text-[13px] leading-snug text-white/65 md:ml-auto md:text-right"
          />
        </header>

        {/* Carrusel Liquid Glass con fotos protagonistas a gran tamaño */}
        <div className="relative h-[min(62svh,540px)] min-h-[390px] w-full overflow-hidden rounded-3xl">
          <LiquidGlassCarousel
            items={items}
            panelHeight={500}
            gap={22}
            background="#000000"
            entry={false}
            onActiveChange={setLive}
            className="h-full w-full"
          />
        </div>

        {/* Barra inferior: IA personalizada + CTA Comprar ahora (estilo PDF pág. 4) */}
        <div className="relative z-30 flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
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
      </div>
    </section>
  );
}
