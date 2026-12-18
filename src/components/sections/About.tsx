import { motion } from "framer-motion";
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

/** 3 · Quiénes somos: presentación tipográfica con paso directo a Lo nuevo. */
export function About() {
  const [ref, seen] = useInView<HTMLElement>(0.22);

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
      <div
        className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-6 pt-14 text-center sm:px-6 sm:pb-10 sm:pt-32"
      >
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
            />
          ))}
        </motion.h2>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={seen ? { opacity: 1 } : {}}
        transition={{ duration: 0.75, delay: 0.15 }}
        className="relative z-10 mx-auto mb-5 w-full max-w-6xl px-4 sm:mb-7 sm:px-6"
      >
        <p className="mb-2.5 text-center text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-500 sm:mb-3">
          Visten con nosotros
        </p>
        <ClientsMarquee />
      </motion.div>

    </section>
  );
}

