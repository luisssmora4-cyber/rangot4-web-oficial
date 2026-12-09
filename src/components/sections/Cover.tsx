import { useEffect, useState } from "react";
import { FluidType } from "@/components/ui/fluid-type";
import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";

/** 1 · Portada fija: el logo de RangoT4 con el efecto fluid-type (vidrio líquido que reacciona al cursor).
 *  Queda anclada: las demás secciones se deslizan por encima y pausan el WebGL al cubrirla por completo. */
export function Cover() {
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      setCovered(window.scrollY >= window.innerHeight - 8);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="home" data-tone="dark" aria-label="RangoT4" className="sticky top-0 z-0 h-[100svh] w-full bg-black">
      <h1 className="sr-only">RangoT4 · Confección textil personalizada 100% hecha en Venezuela</h1>
      <FluidType
        lines={["RANGOT4"]}
        logoSvg={{ viewBox: RANGOT4_LOGO_VIEWBOX, path: RANGOT4_LOGO_PATH, widthRatio: 0.72 }}
        paused={covered}
        className="h-full w-full"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-[11px] font-medium uppercase tracking-[0.28em] text-white/45">
        <span>Desliza</span>
        <span className="block h-8 w-px animate-pulse bg-gradient-to-b from-white/50 to-transparent" />
      </div>
    </section>
  );
}
