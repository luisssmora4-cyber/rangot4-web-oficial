import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MetalButton } from "@/components/ui/metal-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { ClientsMarquee } from "@/components/site/ClientsMarquee";
import { useInView } from "@/hooks/useInView";

const TEXTO =
  "Somos **RangoT4**, una empresa de confección textil personalizada e impresión de **alta calidad, 100% hecha en Venezuela,** comprometida con crear prendas y diseños a la medida para el **sector militar,** **el deporte militar, instituciones gubernamentales,** **el ámbito corporativo y mucho más.**";

/** 3 · Quiénes somos */
export function About() {
  const [ref, seen] = useInView<HTMLElement>(0.35);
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
      className="relative z-10 flex min-h-[100svh] w-full flex-col justify-between bg-[#ececec] text-neutral-800"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pb-10 pt-32 text-center">
        <Typed
          segments={mdSegs(TEXTO)}
          start={seen}
          speed={15}
          as="h2"
          boldClass="font-bold text-neutral-900"
          lightClass="font-normal text-neutral-700"
          className="text-balance text-[clamp(1.55rem,3.7vw,3.2rem)] leading-[1.12] tracking-[-0.028em]"
          onDone={() => setDone(true)}
        />
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={done ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="mt-12"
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
        transition={{ duration: 0.9, delay: 0.25 }}
        className="mx-auto mb-7 w-full max-w-6xl px-4 sm:px-6"
      >
        <p className="mb-3 text-center text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-500">
          Visten con nosotros
        </p>
        <ClientsMarquee />
      </motion.div>
    </section>
  );
}
