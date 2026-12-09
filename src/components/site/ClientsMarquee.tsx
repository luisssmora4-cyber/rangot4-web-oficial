import { useEffect, useRef } from "react";
import { CLIENTES } from "@/data/site";
import { asset } from "@/lib/utils";

/** Logos en movimiento constante de izquierda a derecha sobre el fondo claro de Quiénes somos.
 *  El del centro luce con colores vivos; los de los laterales bajan saturación y opacidad.
 *  Al poner el cursor encima de uno, la cinta se detiene y ese logo se agranda y cobra color pleno. */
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
          el.style.filter = "saturate(1.1) drop-shadow(0 2px 6px rgba(0,0,0,0.14))";
          return;
        }
        const b = el.getBoundingClientRect();
        const d = Math.min(1, Math.abs(b.left + b.width / 2 - cx) / half);
        const k = Math.pow(1 - d, 1.35); // 1 en el centro → 0 en los bordes
        el.style.opacity = String(0.14 + 0.86 * k);
        el.style.filter = `saturate(${0.12 + 0.96 * k}) drop-shadow(0 1px 2px rgba(0,0,0,${(0.08 + 0.1 * k).toFixed(2)}))`;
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
              style={{ height: c.h }}
              className="w-auto max-w-none origin-center transition-transform duration-300 ease-out group-hover:scale-[1.2]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
