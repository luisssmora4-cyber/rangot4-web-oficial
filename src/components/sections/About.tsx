import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MetalButton } from "@/components/ui/metal-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { ClientsMarquee } from "@/components/site/ClientsMarquee";
import { useInView } from "@/hooks/useInView";

const TEXTO =
  "Somos **RangoT4**, una empresa de confección textil personalizada e impresión de **alta calidad, 100% hecha en Venezuela,** comprometida con crear prendas y diseños a la medida para el **sector militar,** **el deporte militar, instituciones gubernamentales,** **el ámbito corporativo y mucho más.**";

/** 3 · Quiénes somos: escritura rápida con entrada suave (blur + opacidad para no golpear la vista),
 *  botón metálico interactivo y logos de clientes en blanco y negro. */
export function About() {
  const [ref, seen] = useInView<HTMLElement>(0.25);
  const [done, setDone] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  return (
    <section
      ref={ref}
      id="nosotros"
      data-tone="light"
      aria-label="Quiénes somos"
      className="relative z-10 flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#ececec] text-neutral-800"
    >
      {/* Velo suave de transición desde el bloque negro superior para no impactar la vista */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/[0.08] via-black/[0.02] to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 75% 55% at 50% 44%, rgba(255,255,255,0.55), transparent 72%)" }}
      />

      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pb-10 pt-32 text-center">
        <motion.div
          initial={{ opacity: 0.12, filter: "blur(12px)", y: 14 }}
          animate={seen ? { opacity: 1, filter: "blur(0px)", y: 0 } : {}}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="px-2 py-4 sm:px-4"
        >
          <Typed
            segments={mdSegs(TEXTO)}
            start={seen}
            speed={7}
            as="h2"
            boldClass="font-bold text-neutral-900/95"
            lightClass="font-normal text-neutral-700/85"
            className="text-balance text-[clamp(1.45rem,3.6vw,3.1rem)] leading-[1.14] tracking-[-0.028em]"
            onDone={() => setDone(true)}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={done ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.45 }}
          className="mt-10"
          style={{ pointerEvents: done ? "auto" : "none" }}
        >
          <MetalButton
            theme="light"
            size="lg"
            paused={!onScreen}
            onClick={() => document.getElementById("nuevo")?.scrollIntoView({ behavior: "smooth" })}
          >
            Al frente, ¡vamos a darle!
          </MetalButton>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={seen ? { opacity: 1 } : {}}
        transition={{ duration: 0.85, delay: 0.2 }}
        className="relative mx-auto mb-7 w-full max-w-6xl px-4 sm:px-6"
      >
        <p className="mb-3 text-center text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-500">
          Visten con nosotros
        </p>
        <ClientsMarquee />
      </motion.div>
    </section>
  );
}
