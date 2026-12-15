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

/** 4 · Proyectos nuevos: carrusel Liquid Glass a pantalla completa (100% full-bleed sin cortes),
 *  fotografías protagonistas de gran formato y cabecera + barra IA/CTA flotando limpiamente encima. */
export function Projects() {
  const [ref, seen] = useInView<HTMLElement>(0.15);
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
      className="relative z-10 h-[72svh] min-h-[520px] w-full overflow-hidden bg-black sm:h-[100svh] sm:min-h-[700px]"
    >
      {/* Efecto Liquid Glass ocupando el 100% de la pantalla sin cortes ni cajas */}
      <div className="absolute inset-0 z-0">
        <LiquidGlassCarousel
          items={items}
          panelHeight={660}
          gap={26}
          background="#000000"
          entry={false}
          autoSpeed={78}
          onActiveChange={setLive}
          className="h-full w-full"
        />
      </div>

      {/* Velos superior e inferior sutiles (pointer-events-none) para lectura perfecta de textos y botones */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/82 via-black/38 to-transparent sm:h-44"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 transition-[background] duration-700 sm:h-52"
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.64) 0%, rgba(0,0,0,0.2) 38%, transparent 100%)",
        }}
      />

      {/* Textos superiores + barra interactiva inferior flotando por encima del efecto */}
      <div className="pointer-events-none relative z-20 mx-auto flex h-full w-full max-w-[1520px] flex-col justify-between px-4 pb-4 pt-12 sm:px-8 sm:pb-6 sm:pt-24">
        <header className="grid items-start gap-2 md:grid-cols-[1fr_auto_1fr] md:gap-8">
          <Typed
            as="h2"
            start={seen}
            speed={15}
            segments={mdSegs("**Lo nuevo** que ya está **en terreno.**")}
            boldClass="font-bold text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)]"
            lightClass="font-normal text-white/85 drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)]"
            className="text-[clamp(1.5rem,2.6vw,2.45rem)] leading-tight tracking-[-0.03em] md:col-start-1"
          />
          <div className="hidden md:block" />
          <Typed
            as="p"
            start={seen}
            speed={9}
            segments={[
              {
                text: "Cada entrega nace desde cero: tela, patronaje e impresión de alta precisión hechos en Venezuela para rendir de verdad.",
              },
            ]}
            className="max-w-sm text-[12.5px] leading-snug text-white/75 drop-shadow-[0_1px_10px_rgba(0,0,0,0.85)] sm:text-[13px] md:ml-auto md:text-right"
          />
        </header>

        {/* Barra inferior: IA personalizada + CTA Comprar ahora */}
        <div className="pointer-events-auto relative z-30 flex flex-col items-center justify-center gap-2.5 sm:flex-row sm:gap-3">
          <AskAssistant model={{ name: cur.name, code: cur.code }} />
          <GlowButton
            colors={NEON}
            className="shrink-0 text-[14.5px] font-semibold"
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

