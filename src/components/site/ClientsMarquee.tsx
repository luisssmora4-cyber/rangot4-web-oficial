import { useEffect, useRef } from "react";
import { CLIENTES } from "@/data/site";
import { asset } from "@/lib/utils";

/** Logos en movimiento constante de izquierda a derecha en blanco y negro (monocromáticos):
 *  el del centro cobra mayor nitidez y contraste; los laterales se desvanecen suavemente.
 *  Al poner el cursor encima de uno, la cinta se detiene y el logo se agranda. */
export function ClientsMarquee() {
  const wrap = useRef<HTMLDivElement>(null);
  const items = [...CLIENTES, ...CLIENTES];

  useEffect(() => {
    const root = wrap.current;
    if (!root) return;
    let raf = 0;
    let visible = false;
    const loop = () => {
      if (!visible) {
        raf = 0;
        return;
      }
      const r = root.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const half = Math.max(1, r.width / 2);
      root.querySelectorAll<HTMLElement>("[data-logo]").forEach((el) => {
        const hovered = el.parentElement?.matches(":hover");
        if (hovered) {
          el.style.opacity = "1";
          el.style.filter = "grayscale(100%) contrast(1.25) brightness(0.85)";
          return;
        }
        const b = el.getBoundingClientRect();
        const d = Math.min(1, Math.abs(b.left + b.width / 2 - cx) / half);
        const k = Math.pow(1 - d, 1.35);
        el.style.opacity = String(0.16 + 0.78 * k);
        el.style.filter = `grayscale(100%) contrast(${(0.95 + 0.25 * k).toFixed(2)}) brightness(${(0.95 - 0.1 * k).toFixed(2)})`;
      });
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
      else if (!visible && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(root);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className="relative w-full overflow-hidden py-3"
      style={{
        maskImage: "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
      }}
      aria-label="Algunos de nuestros clientes"
    >
      <div className="marquee-track" style={{ animationDirection: "reverse" }}>
        {items.map((c, i) => (
          <div
            key={i}
            className="group flex h-20 shrink-0 cursor-pointer items-center px-7 sm:px-10"
            aria-hidden={i >= CLIENTES.length}
            title={i < CLIENTES.length ? c.name : undefined}
          >
            <img
              data-logo
              src={asset(`assets/logos/${c.file}`)}
              alt={i < CLIENTES.length ? c.name : ""}
              loading="lazy"
              draggable={false}
              style={{ height: c.h, filter: "grayscale(100%)" }}
              className="w-auto max-w-none origin-center transition-transform duration-300 ease-out group-hover:scale-[1.2]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
