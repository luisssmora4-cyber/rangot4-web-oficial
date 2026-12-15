import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MetalButton } from "@/components/ui/metal-button";
import { DiaTextReveal } from "@/components/ui/dia-text-reveal";
import { ClientsMarquee } from "@/components/site/ClientsMarquee";
import { useInView } from "@/hooks/useInView";

const DIA_SEGMENTS: { text: string; bold?: boolean }[] = [
  { text: "Somos " },
  { text: "RangoT4", bold: true },
  { text: ", una empresa de confección textil personalizada e impresión de " },
  { text: "alta calidad, 100% hecha en Venezuela,", bold: true },
  { text: " comprometida con crear prendas y diseños a la medida para el " },
  { text: "sector militar, el deporte militar, instituciones gubernamentales, ", bold: true },
  { text: "el ámbito corporativo y mucho más.", bold: true },
];

const DIA_COLORS = ["#c679c4", "#fa3d1d", "#ffb005", "#60a5fa", "#0358f7"];

/** 3 · Quiénes somos: animación Dia Text rápida y fluida, botón metálico negro con aro líquido cromático
 *  y logos de clientes en blanco y negro. */
export function About() {
  const [ref, seen] = useInView<HTMLElement>(0.22);
  const [done, setDone] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  useEffect(() => {
    if (!seen) return;
    const id = window.setTimeout(() => setDone(true), 820);
    return () => window.clearTimeout(id);
  }, [seen]);

  return (
    <section
      ref={ref}
      id="nosotros"
      data-tone="light"
      aria-label="Quiénes somos"
      className="relative z-10 flex min-h-0 w-full flex-col justify-between overflow-hidden bg-[#ececec] text-neutral-800 sm:min-h-[100svh]"
    >
      {/* Velo suave de transición desde el bloque negro superior para no impactar la vista */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/[0.08] via-black/[0.02] to-transparent sm:h-32"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 75% 55% at 50% 44%, rgba(255,255,255,0.55), transparent 72%)" }}
      />

      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-6 pt-14 text-center sm:px-6 sm:pb-10 sm:pt-32">
        <motion.h2
          initial={{ opacity: 0.15, filter: "blur(8px)", y: 10 }}
          animate={seen ? { opacity: 1, filter: "blur(0px)", y: 0 } : {}}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="px-1 py-2 text-balance text-[clamp(1.35rem,3.5vw,3.05rem)] leading-[1.15] tracking-[-0.028em] sm:px-4 sm:py-4"
        >
          {DIA_SEGMENTS.map((seg, i) => (
            <DiaTextReveal
              key={i}
              text={seg.text}
              colors={DIA_COLORS}
              textColor={seg.bold ? "#0d0d10" : "#52525b"}
              duration={0.52}
              delay={i * 0.055}
              start={seen}
              className={seg.bold ? "font-bold" : "font-normal"}
              onComplete={i === DIA_SEGMENTS.length - 1 ? () => setDone(true) : undefined}
            />
          ))}
        </motion.h2>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={done ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4 }}
          className="mt-6 sm:mt-9"
          style={{ pointerEvents: done ? "auto" : "none" }}
        >
          <MetalButton
            theme="dark"
            size="lg"
            paused={!onScreen}
            wrapperClassName="rounded-full bg-[#0a0a0c] shadow-[0_14px_34px_rgba(0,0,0,0.26)]"
            className="bg-[#0a0a0c] text-white hover:bg-[#141418] hover:opacity-100"
            onClick={() => document.getElementById("nuevo")?.scrollIntoView({ behavior: "smooth" })}
          >
            Al frente, ¡vamos a darle!
          </MetalButton>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={seen ? { opacity: 1 } : {}}
        transition={{ duration: 0.75, delay: 0.15 }}
        className="relative mx-auto mb-5 w-full max-w-6xl px-4 sm:mb-7 sm:px-6"
      >
        <p className="mb-2.5 text-center text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-500 sm:mb-3">
          Visten con nosotros
        </p>
        <ClientsMarquee />
      </motion.div>
    </section>
  );
}

