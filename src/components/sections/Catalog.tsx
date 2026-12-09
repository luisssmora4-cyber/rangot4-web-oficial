import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, ShoppingCart } from "lucide-react";
import { CATALOGO_MODELOS, type CatalogProduct } from "@/data/catalog";
import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { useCart } from "@/context/CartContext";
import { useInView } from "@/hooks/useInView";

const VIEWS = ["Frente", "Espalda", "Detalle"] as const;

function AnimatedPrice({ value, start }: { value: number; start: boolean }) {
  const [val, setVal] = useState(0);
  const ran = useRef(false);

  useEffect(() => {
    if (!start || ran.current) return;
    ran.current = true;
    const dur = 880;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3.2);
      setVal(value * ease);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setVal(value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start, value]);

  const whole = Math.floor(val);
  const cents = Math.round((val - whole) * 100);
  const adjWhole = cents === 100 ? whole + 1 : whole;
  const adjCents = cents === 100 ? 0 : cents;

  return (
    <div
      className="inline-flex origin-right cursor-default items-baseline font-bold tracking-tight text-neutral-950 transition-transform duration-200 ease-out hover:scale-[1.13]"
      title="Precio unitario"
    >
      <span className="mr-1.5 text-[11px] font-medium tracking-tight text-neutral-400">Precio</span>
      <span className="text-[23px] leading-none tabular-nums">${adjWhole}</span>
      <span className="text-xs font-semibold tabular-nums">,{String(adjCents).padStart(2, "0")}</span>
    </div>
  );
}

function ProductCard({ product, seen }: { product: CatalogProduct; seen: boolean }) {
  const { addItem } = useCart();
  const [open, setOpen] = useState(false);
  const [slide, setSlide] = useState(0);
  const [size, setSize] = useState("L");
  const [qty, setQty] = useState(1);
  const [addedHint, setAddedHint] = useState(false);

  const slideSrc = slide === 0 ? product.frontImage : slide === 1 ? product.backImage : product.zoomImage;

  const stepSlide = (delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSlide((s) => (s + delta + VIEWS.length) % VIEWS.length);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(
      {
        code: product.code,
        name: product.name,
        image: product.frontImage,
        size,
        qty,
        price: product.price,
      },
      true,
    );
    setAddedHint(true);
    window.setTimeout(() => setAddedHint(false), 1200);
  };

  return (
    <article
      onClick={() => {
        if (!open) setOpen(true);
      }}
      className={`group relative aspect-[3/4] w-full overflow-hidden rounded-[24px] border border-black/10 bg-white shadow-[0_8px_28px_rgba(0,0,0,0.06)] select-none transition-shadow duration-300 hover:shadow-[0_14px_38px_rgba(0,0,0,0.1)] ${
        open ? "" : "cursor-pointer"
      }`}
    >
      {/* Vista de prenda: Frente real; Espalda y Detalle en blanco limpio listos para sus fotos */}
      {slideSrc ? (
        <img
          src={slideSrc}
          alt={`${product.name} · ${VIEWS[slide]}`}
          loading="lazy"
          draggable={false}
          className={`h-full w-full transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            slide === 2 ? "object-cover" : "object-contain px-3 pb-12 pt-3"
          } ${open && slide !== 2 ? "-translate-y-3 scale-[1.04]" : ""}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-white px-6 pb-12 text-center">
          <div className="flex h-28 w-24 items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/70">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-300">
              {VIEWS[slide]}
            </span>
          </div>
          <p className="mt-3 text-xs font-medium text-neutral-400">
            {slide === 1 ? "Vista espalda · Próximamente" : "Toma cercana · Próximamente"}
          </p>
        </div>
      )}

      {/* Indicador discreto de vista arriba a la izquierda */}
      <div className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-1 backdrop-blur-xs">
        <span className="text-[10.5px] font-semibold tracking-tight text-neutral-700">{VIEWS[slide]}</span>
        <span className="flex items-center gap-0.5">
          {VIEWS.map((v, i) => (
            <i
              key={v}
              className={`h-1 rounded-full transition-all ${i === slide ? "w-2.5 bg-neutral-900" : "w-1 bg-neutral-400"}`}
            />
          ))}
        </span>
      </div>

      {/* Botón + / × arriba a la derecha */}
      <button
        type="button"
        aria-label={open ? "Cerrar detalles" : "Abrir detalles"}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`absolute right-3 top-3 z-20 grid size-8 place-items-center rounded-full text-neutral-900 transition-all duration-300 ${
          open ? "rotate-45 bg-black/10 hover:bg-black/15" : "hover:bg-black/6"
        }`}
      >
        <Plus className="size-4" strokeWidth={2.4} />
      </button>

      {/* Flechas laterales para cambiar Frente / Espalda / Detalle */}
      <button
        type="button"
        aria-label="Vista anterior"
        onClick={(e) => stepSlide(-1, e)}
        className={`absolute left-2.5 z-20 grid size-7 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white/85 text-neutral-800 shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white active:scale-95 ${
          open ? "top-[30%]" : "top-[44%]"
        }`}
      >
        <ChevronLeft className="size-3.5" strokeWidth={2.5} />
      </button>
      <button
        type="button"
        aria-label="Siguiente vista"
        onClick={(e) => stepSlide(1, e)}
        className={`absolute right-2.5 z-20 grid size-7 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white/85 text-neutral-800 shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white active:scale-95 ${
          open ? "top-[30%]" : "top-[44%]"
        }`}
      >
        <ChevronRight className="size-3.5" strokeWidth={2.5} />
      </button>

      {/* Barra exterior (Primer vistazo): MetalButton Detalles + Precio animado con etiqueta Precio */}
      <div
        className={`absolute inset-x-3.5 bottom-3.5 z-10 flex items-center justify-between transition-opacity duration-200 ${
          open ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className="r4-metal-pill"
        >
          <span className="r4-metal-pill-inner px-4 py-1.5 text-xs font-semibold tracking-tight">Detalles</span>
        </button>
        <AnimatedPrice value={product.price} start={seen} />
      </div>

      {/* Capa desplegada con degradado oscuro suave + 5 estrellas doradas + tallas + StarButton verde fluorescente */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            "linear-gradient(to top, rgba(7,7,9,0.99) 0%, rgba(7,7,9,0.96) 44%, rgba(7,7,9,0.8) 58%, rgba(7,7,9,0.28) 70%, rgba(7,7,9,0) 81%)",
        }}
        className={`absolute inset-0 z-10 flex flex-col justify-end p-3.5 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c5ff33]">{product.code}</span>
        <h3 className="mt-0.5 text-[18px] font-bold leading-tight tracking-tight text-white">{product.name}</h3>
        <p className="mt-0.5 text-[11.5px] leading-snug text-white/75">{product.description}</p>

        {/* 5 Estrellas doradas animadas */}
        <div className="mt-1.5 flex items-center gap-1">
          <div className="flex items-center gap-0.5 text-[#facc15]">
            {[0, 1, 2, 3, 4].map((idx) => (
              <svg
                key={idx}
                className="r4-star-glint size-3.5"
                style={{ animationDelay: `${idx * 120}ms` }}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.2l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.4z" />
              </svg>
            ))}
          </div>
          <span className="text-[10.5px] font-medium text-amber-200/85">{product.rating.toFixed(1)}</span>
        </div>

        {/* Selector de tallas en 1 sola fila */}
        <div className="mt-2 grid grid-cols-6 gap-1">
          {product.sizes.map((s) => {
            const active = size === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`rounded-full border py-1 text-center text-[10.5px] transition ${
                  active
                    ? "border-[#c5ff33] bg-[#c5ff33] font-bold text-black"
                    : "border-white/20 font-medium text-white/80 hover:border-white/50"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        {/* Sumador de cantidad + StarButton verde fluorescente (SIN precio repetido) */}
        <div className="mt-2.5 flex items-center gap-1.5">
          <div className="flex h-9 items-center rounded-full border border-white/20 bg-white/10 px-1 backdrop-blur">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Restar cantidad"
              className="grid h-7 w-6 place-items-center rounded-full text-white/85 transition hover:bg-white/15"
            >
              <Minus className="size-3" strokeWidth={2.5} />
            </button>
            <span className="w-5 text-center text-xs font-semibold tabular-nums text-white">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(99, q + 1))}
              aria-label="Sumar cantidad"
              className="grid h-7 w-6 place-items-center rounded-full text-white/85 transition hover:bg-white/15"
            >
              <Plus className="size-3" strokeWidth={2.5} />
            </button>
          </div>

          <StarButton
            onClick={handleAdd}
            lightColor="#c5ff33"
            duration={2.4}
            className="h-9 flex-1 px-3 text-xs font-bold"
          >
            <ShoppingCart className="size-3.5 text-[#c5ff33]" />
            <span>{addedHint ? `✓ ${qty}× ${size}` : "Agregar"}</span>
          </StarButton>
        </div>
      </div>
    </article>
  );
}

/** 5 · Modelos existentes (Catálogo oficial): parámetro definitivo RangoT4 */
export function Catalog() {
  const [ref, seen] = useInView<HTMLElement>(0.15);
  const { totalQty, setCartOpen } = useCart();

  return (
    <section
      ref={ref}
      id="modelos"
      data-tone="light"
      aria-label="Catálogo de modelos existentes"
      className="relative z-10 min-h-[100svh] w-full bg-[#ececec] px-4 py-24 text-neutral-900 sm:px-8"
    >
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Typed
              as="h2"
              start={seen}
              speed={18}
              segments={mdSegs("**Ve, escoge** y **compra.**")}
              boldClass="font-bold text-neutral-950"
              lightClass="font-normal text-neutral-600"
              className="text-[clamp(1.75rem,3vw,2.75rem)] leading-tight tracking-[-0.03em]"
            />
            <p className="mt-1 text-sm text-neutral-500">
              Toca cualquier cápsula para elegir tu talla, ver detalles y agregar al carrito.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-black/12 bg-white px-4 text-xs font-semibold text-neutral-900 shadow-xs transition hover:border-black/30"
            >
              <ShoppingCart className="size-3.5" />
              <span>Carrito</span>
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-neutral-950 px-1.5 text-[10.5px] font-bold text-[#c5ff33] tabular-nums">
                {totalQty}
              </span>
            </button>
            <svg
              viewBox={`0 0 ${RANGOT4_LOGO_VIEWBOX[0]} ${RANGOT4_LOGO_VIEWBOX[1]}`}
              className="hidden h-7 w-auto fill-neutral-950 sm:block"
              aria-label="RangoT4"
            >
              <path d={RANGOT4_LOGO_PATH} />
            </svg>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CATALOGO_MODELOS.map((product) => (
            <ProductCard key={product.id} product={product} seen={seen} />
          ))}
        </div>
      </div>
    </section>
  );
}
