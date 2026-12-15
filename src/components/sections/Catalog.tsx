import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "gsap";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, MessageCircle, Minus, Plus, Shirt, ShoppingCart } from "lucide-react";
import {
  ADULT_SIZES,
  CALZADO_A1WIN,
  CATALOGO_MODELOS,
  CHAQUETAS_OTRAS,
  FRANELAS_CATALOGO,
  KID_SIZES,
  MAX_ORDER_QTY,
  SHOE_SIZES,
  type CatalogProduct,
  type JacketSubType,
  type ShirtSubType,
} from "@/data/catalog";
import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";
import { waBigOrderLink } from "@/data/site";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { useCart } from "@/context/CartContext";
import { useInView } from "@/hooks/useInView";

const VIEWS = ["Frente", "Espalda", "Detalle"] as const;

type MainCategory = "chaquetas" | "calzados" | "franelas";

const JACKET_SUBS: { id: JacketSubType; label: string }[] = [
  { id: "cortaviento", label: `Cortaviento (${CATALOGO_MODELOS.length})` },
  { id: "cuello-mao", label: "Cuello Mao" },
  { id: "cuello-presentacion", label: "Cuello Presentación" },
];

const SHIRT_SUBS: { id: ShirtSubType; label: string }[] = [
  { id: "manga-corta", label: "Manga corta" },
  { id: "manga-larga", label: "Manga larga" },
  { id: "sin-manga", label: "Sin manga" },
];

function AnimatedPrice({ value, start, compareAt }: { value: number; start: boolean; compareAt?: number }) {
  const [val, setVal] = useState(0);
  const ran = useRef(false);

  useEffect(() => {
    if (!start) return;
    if (ran.current) {
      setVal(value);
      return;
    }
    ran.current = true;
    const dur = 760;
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
      className="flex origin-right cursor-default flex-col items-end leading-none transition-transform duration-200 ease-out hover:scale-[1.09]"
      title="Precio unitario a tasa BCV"
    >
      {compareAt && (
        <span className="mb-0.5 text-[10px] font-semibold text-neutral-400 line-through tabular-nums sm:text-[11px]">
          ${compareAt.toFixed(2).replace(".", ",")}
        </span>
      )}
      <div className="inline-flex items-baseline font-bold tracking-tight text-neutral-950">
        {!compareAt && (
          <span className="mr-1 hidden text-[10px] font-medium tracking-tight text-neutral-400 sm:inline">Precio</span>
        )}
        <span className="text-[16px] leading-none tabular-nums sm:text-[21px]">${adjWhole}</span>
        {!(compareAt && adjCents === 0) && (
          <span className="text-[10px] font-semibold tabular-nums sm:text-xs">,{String(adjCents).padStart(2, "0")}</span>
        )}
        <span className="ml-1 rounded bg-neutral-950 px-1 py-[1.5px] text-[8px] font-bold uppercase tracking-wider text-[#c5ff33] sm:text-[9px]">
          BCV
        </span>
      </div>
    </div>
  );
}

interface CardProps {
  product: CatalogProduct;
  seen: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}

/** Cápsula estándar de prenda (Chaquetas Cortaviento con foto real, Cuello Mao / Presentación y Franelas sin foto) */
function ProductCard({ product, seen, open, onOpen, onClose }: CardProps) {
  const { addItem } = useCart();
  const [slide, setSlide] = useState(0);
  const [sizeGroup, setSizeGroup] = useState<"adulto" | "nino">("adulto");
  const [size, setSize] = useState("L");
  const [qty, setQty] = useState(1);
  const [qtyInput, setQtyInput] = useState("1");
  const [addedHint, setAddedHint] = useState(false);

  const hasPhoto = Boolean(product.frontImage);
  const slideSrc = slide === 0 ? product.frontImage : slide === 1 ? product.backImage : product.zoomImage;

  const stepSlide = (delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSlide((s) => (s + delta + VIEWS.length) % VIEWS.length);
  };

  const applyQty = (next: number) => {
    const clamped = Math.min(MAX_ORDER_QTY, Math.max(1, Math.round(next)));
    setQty(clamped);
    setQtyInput(String(clamped));
  };

  const switchGroup = (group: "adulto" | "nino") => {
    setSizeGroup(group);
    setSize(group === "adulto" ? "L" : "Niño 10");
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(
      {
        code: product.code,
        name: product.name,
        image: product.frontImage ?? "",
        size,
        qty,
        price: product.price,
      },
      true,
    );
    setAddedHint(true);
    window.setTimeout(() => setAddedHint(false), 1200);
  };

  const handleMouseLeave = () => {
    if (open && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      onClose();
    }
  };

  return (
    <article
      onClick={() => {
        if (!open) onOpen();
      }}
      onMouseLeave={handleMouseLeave}
      className={`group relative aspect-[3/4.35] sm:aspect-[3/4] w-full overflow-hidden rounded-[20px] sm:rounded-[24px] border border-black/10 bg-white shadow-[0_8px_28px_rgba(0,0,0,0.06)] select-none transition-shadow duration-300 hover:shadow-[0_14px_38px_rgba(0,0,0,0.11)] ${
        open ? "" : "cursor-pointer"
      }`}
    >
      {/* Vista de prenda: encuadre idéntico sobre fondo blanco puro o espacio limpio tipográfico sin foto */}
      {slideSrc ? (
        <img
          src={slideSrc}
          alt={`${product.name} · ${VIEWS[slide]}`}
          loading="lazy"
          draggable={false}
          className={`h-full w-full transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            slide === 2 ? "object-cover" : "object-contain px-2 pb-10 pt-2 sm:px-3 sm:pb-11 sm:pt-3"
          } ${open && slide !== 2 ? "-translate-y-4 scale-[1.04]" : ""}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-white px-4 pb-12 text-center">
          <div className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/80 sm:h-32 sm:w-28">
            <Shirt className="size-7 text-neutral-300 sm:size-9" strokeWidth={1.5} />
            <span className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              {hasPhoto ? VIEWS[slide] : product.category}
            </span>
          </div>
          <span className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
            {product.code}
          </span>
          <p className="mt-0.5 text-xs font-bold text-neutral-800 sm:text-sm">{product.name}</p>
          <p className="mt-0.5 text-[10.5px] text-neutral-400">
            {hasPhoto
              ? slide === 1
                ? "Espalda · Próximamente"
                : "Detalle · Próximamente"
              : "Fotografía próximamente"}
          </p>
        </div>
      )}

      {/* Indicador discreto de vista arriba a la izquierda */}
      <div
        className={`pointer-events-none absolute left-2.5 top-2.5 z-20 flex items-center gap-1 rounded-full px-2 py-0.5 backdrop-blur-xs transition-opacity sm:left-3 sm:top-3 sm:gap-1.5 sm:px-2.5 sm:py-1 ${
          open ? "opacity-0 sm:opacity-100 bg-black/45" : "bg-black/[0.05]"
        }`}
      >
        <span
          className={`text-[9.5px] sm:text-[10.5px] font-semibold tracking-tight ${open ? "text-white/90" : "text-neutral-700"}`}
        >
          {hasPhoto ? VIEWS[slide] : product.category}
        </span>
        {hasPhoto && (
          <span className="flex items-center gap-0.5">
            {VIEWS.map((v, i) => (
              <i
                key={v}
                className={`h-1 rounded-full transition-all ${
                  i === slide
                    ? open
                      ? "w-2.5 bg-[#c5ff33]"
                      : "w-2.5 bg-neutral-900"
                    : open
                      ? "w-1 bg-white/40"
                      : "w-1 bg-neutral-400"
                }`}
              />
            ))}
          </span>
        )}
      </div>

      {/* Botón + / × arriba a la derecha */}
      <button
        type="button"
        aria-label={open ? "Cerrar detalles" : "Abrir detalles"}
        onClick={(e) => {
          e.stopPropagation();
          if (open) onClose();
          else onOpen();
        }}
        className={`absolute right-2 top-2 z-20 grid size-7 sm:right-3 sm:top-3 sm:size-8 place-items-center rounded-full transition-all duration-300 ${
          open ? "rotate-45 bg-white/15 text-white hover:bg-white/25" : "text-neutral-900 hover:bg-black/6"
        }`}
      >
        <Plus className="size-3.5 sm:size-4" strokeWidth={2.4} />
      </button>

      {/* Flechas laterales (solo cuando el producto tiene foto para alternar Frente / Espalda / Detalle) */}
      {hasPhoto && !open && (
        <>
          <button
            type="button"
            aria-label="Vista anterior"
            onClick={(e) => stepSlide(-1, e)}
            className="absolute left-1.5 top-[44%] z-20 grid size-6 sm:left-2.5 sm:size-7 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white/85 text-neutral-800 shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white active:scale-95"
          >
            <ChevronLeft className="size-3 sm:size-3.5" strokeWidth={2.5} />
          </button>
          <button
            type="button"
            aria-label="Siguiente vista"
            onClick={(e) => stepSlide(1, e)}
            className="absolute right-1.5 top-[44%] z-20 grid size-6 sm:right-2.5 sm:size-7 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white/85 text-neutral-800 shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white active:scale-95"
          >
            <ChevronRight className="size-3 sm:size-3.5" strokeWidth={2.5} />
          </button>
        </>
      )}

      {/* Barra exterior (Primer vistazo): MetalButton Detalles + Precio animado */}
      <div
        className={`absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-between transition-opacity duration-200 sm:inset-x-3.5 sm:bottom-3.5 ${
          open ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="r4-metal-pill"
        >
          <span className="r4-metal-pill-inner px-2.5 py-1 text-[10.5px] font-semibold tracking-tight sm:px-3.5 sm:py-1.5 sm:text-xs">
            Detalles
          </span>
        </button>
        <AnimatedPrice value={product.price} start={seen} />
      </div>

      {/* Capa desplegada con degradado oscuro + estrellas + Adultos/Niños + qty hasta 5.000 + StarButton Agregar */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            "linear-gradient(to top, rgba(7,7,9,0.99) 0%, rgba(7,7,9,0.96) 58%, rgba(7,7,9,0.82) 76%, rgba(7,7,9,0.42) 90%, rgba(7,7,9,0.16) 100%)",
        }}
        className={`absolute inset-0 z-10 flex flex-col justify-end p-2.5 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:justify-center sm:p-4 sm:pt-11 ${
          open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#c5ff33] sm:text-[11px]">
          {product.code}
        </span>
        <h3 className="mt-0.5 text-[14px] font-bold leading-tight tracking-tight text-white sm:text-[20px]">
          {product.name}
        </h3>
        <p className="mt-0.5 hidden line-clamp-2 text-[12px] leading-snug text-white/80 sm:block">
          {product.description}
        </p>

        {/* 5 Estrellas doradas animadas */}
        <div className="mt-1 flex items-center gap-1 sm:mt-2">
          <div className="flex items-center gap-0.5 text-[#facc15]">
            {[0, 1, 2, 3, 4].map((idx) => (
              <svg
                key={idx}
                className="r4-star-glint size-3 sm:size-4"
                style={{ animationDelay: `${idx * 120}ms` }}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.2l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.4z" />
              </svg>
            ))}
          </div>
          <span className="text-[10px] font-semibold text-amber-200/90 sm:text-xs">{product.rating.toFixed(1)}</span>
        </div>

        {/* Selector rápido Adultos / Niños */}
        <div className="mt-1.5 flex items-center gap-1 sm:mt-2.5">
          <button
            type="button"
            onClick={() => switchGroup("adulto")}
            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold transition sm:px-2.5 sm:text-[11px] ${
              sizeGroup === "adulto"
                ? "bg-white text-black"
                : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
            }`}
          >
            Adultos
          </button>
          <button
            type="button"
            onClick={() => switchGroup("nino")}
            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold transition sm:px-2.5 sm:text-[11px] ${
              sizeGroup === "nino"
                ? "bg-white text-black"
                : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
            }`}
          >
            Niños
          </button>
        </div>

        {/* Tallas (Adultos XS–3XL o Niños 6–16) */}
        <div className="mt-1.5 grid grid-cols-4 gap-1 sm:mt-2 sm:grid-cols-7">
          {(sizeGroup === "adulto" ? ADULT_SIZES : KID_SIZES).map((s) => {
            const label = sizeGroup === "adulto" ? s : `Niño ${s}`;
            const active = size === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSize(label)}
                className={`rounded-full border py-0.5 text-center text-[9.5px] transition sm:py-1 sm:text-[11px] ${
                  active
                    ? "border-[#c5ff33] bg-[#c5ff33] font-bold text-black"
                    : "border-white/22 font-medium text-white/85 hover:border-white/55"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        {/* Sumador editable hasta 5.000 uds + StarButton verde fluorescente */}
        <div className="mt-2 flex flex-col gap-1.5 sm:mt-3 sm:flex-row sm:items-center">
          <div className="flex h-7 items-center justify-between rounded-full border border-white/22 bg-white/10 px-1 backdrop-blur sm:h-9">
            <button
              type="button"
              onClick={() => applyQty(qty - 1)}
              aria-label="Restar cantidad"
              className="grid size-5 place-items-center rounded-full text-white/85 transition hover:bg-white/15 sm:size-6"
            >
              <Minus className="size-2.5 sm:size-3" strokeWidth={2.5} />
            </button>
            <input
              type="number"
              min={1}
              max={MAX_ORDER_QTY}
              value={qtyInput}
              onChange={(e) => {
                setQtyInput(e.target.value);
                const parsed = Number.parseInt(e.target.value, 10);
                if (!Number.isNaN(parsed)) setQty(Math.min(MAX_ORDER_QTY, Math.max(1, parsed)));
              }}
              onBlur={() => applyQty(qty)}
              aria-label="Cantidad (hasta 5000)"
              className="w-11 bg-transparent text-center text-[11px] font-bold tabular-nums text-white focus:outline-none sm:w-12 sm:text-xs [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => applyQty(qty + 1)}
              aria-label="Sumar cantidad"
              className="grid size-5 place-items-center rounded-full text-white/85 transition hover:bg-white/15 sm:size-6"
            >
              <Plus className="size-2.5 sm:size-3" strokeWidth={2.5} />
            </button>
          </div>

          <StarButton
            onClick={handleAdd}
            lightColor="#c5ff33"
            duration={2.2}
            className="h-8 w-full flex-1 px-2 text-[11px] font-bold sm:h-9 sm:px-3 sm:text-xs"
          >
            <ShoppingCart className="size-3 text-[#c5ff33] sm:size-3.5" />
            <span>{addedHint ? `✓ ${qty}× ${size}` : "Agregar"}</span>
          </StarButton>
        </div>
      </div>
    </article>
  );
}

/** Cápsula de Calzado A1WIN ($45,99) — mismo diseño de cápsula que las chaquetas,
 *  con la animación de cambio de color estilo kedhareswer/sneaker-product-hero (sin zapato flotando). */
function A1WinSneakerCard({
  seen,
  open,
  onOpen,
  onClose,
}: {
  seen: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const { addItem } = useCart();
  const variants = CALZADO_A1WIN.variants;
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState("41");
  const [qty, setQty] = useState(1);
  const [qtyInput, setQtyInput] = useState("1");
  const [addedHint, setAddedHint] = useState(false);

  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const sheenRef = useRef<HTMLDivElement>(null);
  const cur = variants[colorIdx];

  // Inicializa visibilidad de capas de color
  useEffect(() => {
    imgRefs.current.forEach((el, i) => {
      if (!el) return;
      gsap.set(el, {
        autoAlpha: i === 0 ? 1 : 0,
        yPercent: 0,
        rotation: 0,
      });
    });
  }, []);

  // Animación exacta de cambio de color de kedhareswer/sneaker-product-hero (sin levitación continua)
  const swapColor = (next: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (next === colorIdx) return;
    const prev = colorIdx;
    setColorIdx(next);

    const imgs = imgRefs.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    imgs.forEach((el, i) => {
      if (!el) return;
      gsap.killTweensOf(el);
      if (i !== prev && i !== next) gsap.set(el, { autoAlpha: 0, yPercent: 0, rotation: 0 });
    });

    if (reduced) {
      if (imgs[prev]) gsap.set(imgs[prev], { autoAlpha: 0, yPercent: 0, rotation: 0 });
      if (imgs[next]) gsap.set(imgs[next], { autoAlpha: 1, yPercent: 0, rotation: 0 });
      return;
    }

    if (imgs[prev]) {
      gsap.to(imgs[prev], { yPercent: -115, rotation: -7, autoAlpha: 0, duration: 0.42, ease: "power2.in" });
    }
    if (imgs[next]) {
      gsap.fromTo(
        imgs[next],
        { yPercent: 115, rotation: 9, autoAlpha: 0 },
        { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.68, ease: "back.out(1.3)", delay: 0.05 },
      );
    }
    if (sheenRef.current) {
      gsap.fromTo(
        sheenRef.current,
        { xPercent: -130, autoAlpha: 0.85 },
        { xPercent: 160, autoAlpha: 0, duration: 0.65, ease: "power2.out", delay: 0.1 },
      );
    }
  };

  const applyQty = (next: number) => {
    const clamped = Math.min(MAX_ORDER_QTY, Math.max(1, Math.round(next)));
    setQty(clamped);
    setQtyInput(String(clamped));
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(
      {
        code: cur.code,
        name: `${CALZADO_A1WIN.name} · ${cur.label}`,
        image: cur.image,
        size: `EU ${size}`,
        qty,
        price: CALZADO_A1WIN.price,
      },
      true,
    );
    setAddedHint(true);
    window.setTimeout(() => setAddedHint(false), 1200);
  };

  const handleMouseLeave = () => {
    if (open && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      onClose();
    }
  };

  return (
    <article
      onClick={() => {
        if (!open) onOpen();
      }}
      onMouseLeave={handleMouseLeave}
      className={`group relative aspect-[3/4.35] sm:aspect-[3/4] w-full overflow-hidden rounded-[20px] sm:rounded-[24px] border border-black/10 bg-white shadow-[0_8px_28px_rgba(0,0,0,0.06)] select-none transition-shadow duration-300 hover:shadow-[0_14px_38px_rgba(0,0,0,0.11)] ${
        open ? "" : "cursor-pointer"
      }`}
    >
      {/* Escenario del zapato con las 4 variantes superpuestas para transición GSAP instantánea */}
      <div className="relative h-full w-full overflow-hidden bg-white">
        {variants.map((v, i) => (
          <img
            key={v.id}
            ref={(el) => {
              imgRefs.current[i] = el;
            }}
            src={v.image}
            alt={`${CALZADO_A1WIN.name} ${v.label}`}
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain px-3 pb-20 pt-9 sm:px-4 sm:pb-24 sm:pt-10"
          />
        ))}
        {/* Barrido de luz suave al cambiar de color */}
        <div
          ref={sheenRef}
          aria-hidden
          style={{
            background: "linear-gradient(108deg, transparent 25%, rgba(255,255,255,0.75) 50%, transparent 75%)",
            opacity: 0,
          }}
          className="pointer-events-none absolute inset-0 z-10"
        />
      </div>

      {/* Etiqueta de color activo arriba a la izquierda */}
      <div
        className={`pointer-events-none absolute left-2.5 top-2.5 z-20 flex items-center gap-1.5 rounded-full px-2.5 py-1 backdrop-blur-xs transition-opacity sm:left-3 sm:top-3 ${
          open ? "opacity-0 sm:opacity-100 bg-black/50" : "bg-black/[0.06]"
        }`}
      >
        <span className={`text-[9.5px] sm:text-[10.5px] font-semibold tracking-tight ${open ? "text-white" : "text-neutral-800"}`}>
          {cur.shortLabel}
        </span>
      </div>

      {/* Botón + / × arriba a la derecha */}
      <button
        type="button"
        aria-label={open ? "Cerrar detalles calzado" : "Abrir detalles calzado"}
        onClick={(e) => {
          e.stopPropagation();
          if (open) onClose();
          else onOpen();
        }}
        className={`absolute right-2 top-2 z-20 grid size-7 sm:right-3 sm:top-3 sm:size-8 place-items-center rounded-full transition-all duration-300 ${
          open ? "rotate-45 bg-white/15 text-white hover:bg-white/25" : "text-neutral-900 hover:bg-black/6"
        }`}
      >
        <Plus className="size-3.5 sm:size-4" strokeWidth={2.4} />
      </button>

      {/* Selector de 4 colores en primer vistazo (toca un color → animación de cambio de foto) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-2.5 bottom-12 z-20 flex items-center justify-center gap-2 transition-opacity duration-200 sm:bottom-14 ${
          open ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        {variants.map((v, idx) => {
          const active = idx === colorIdx;
          return (
            <button
              key={v.id}
              type="button"
              onClick={(e) => swapColor(idx, e)}
              title={v.label}
              aria-label={`Color ${v.label}`}
              className={`relative size-6 overflow-hidden rounded-full border-2 transition-transform sm:size-7 ${
                active ? "scale-115 border-[#8cc400] ring-2 ring-[#c5ff33]/70" : "border-black/20 hover:scale-105"
              }`}
            >
              {/* Mitad superior = color del zapato · mitad inferior = color de la suela */}
              <span className="block h-1/2 w-full" style={{ backgroundColor: v.upperHex }} />
              <span className="block h-1/2 w-full border-t border-black/15" style={{ backgroundColor: v.soleHex }} />
            </button>
          );
        })}
      </div>

      {/* Barra inferior primer vistazo: Metal pill Detalles + Precio $45,99 */}
      <div
        className={`absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-between transition-opacity duration-200 sm:inset-x-3.5 sm:bottom-3.5 ${
          open ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="r4-metal-pill"
        >
          <span className="r4-metal-pill-inner px-2.5 py-1 text-[10.5px] font-semibold tracking-tight sm:px-3.5 sm:py-1.5 sm:text-xs">
            Detalles
          </span>
        </button>
        <AnimatedPrice value={CALZADO_A1WIN.price} compareAt={CALZADO_A1WIN.compareAtPrice} start={seen} />
      </div>

      {/* Capa desplegada: nombre, variante, colores interactivos, 5 estrellas, tallas de calzado 36–45, qty y Agregar */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            "linear-gradient(to top, rgba(7,7,9,0.99) 0%, rgba(7,7,9,0.96) 60%, rgba(7,7,9,0.82) 78%, rgba(7,7,9,0.42) 92%, rgba(7,7,9,0.16) 100%)",
        }}
        className={`absolute inset-0 z-20 flex flex-col justify-end p-2.5 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:justify-center sm:p-4 sm:pt-10 ${
          open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#c5ff33] sm:text-[11px]">
          {cur.code} · {cur.label}
        </span>
        <h3 className="mt-0.5 text-[14px] font-bold leading-tight text-white sm:text-[20px]">
          {CALZADO_A1WIN.name}
        </h3>
        <p className="mt-0.5 hidden line-clamp-2 text-[12px] leading-snug text-white/80 sm:block">
          {CALZADO_A1WIN.description}
        </p>

        {/* 5 estrellas doradas */}
        <div className="mt-1 flex items-center justify-between gap-2 sm:mt-2">
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-0.5 text-[#facc15]">
              {[0, 1, 2, 3, 4].map((idx) => (
                <svg
                  key={idx}
                  className="r4-star-glint size-3 sm:size-3.5"
                  style={{ animationDelay: `${idx * 120}ms` }}
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.2l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.4z" />
                </svg>
              ))}
            </div>
            <span className="text-[10px] font-semibold text-amber-200/90 sm:text-xs">{CALZADO_A1WIN.rating.toFixed(1)}</span>
          </div>

          {/* Selector de color rápido también dentro del detalle */}
          <div className="flex items-center gap-1.5">
            {variants.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={(e) => swapColor(idx, e)}
                title={v.label}
                className={`size-5 overflow-hidden rounded-full border transition ${
                  idx === colorIdx ? "scale-115 border-[#c5ff33] ring-1 ring-[#c5ff33]" : "border-white/35 opacity-80"
                }`}
              >
                <span className="block h-1/2 w-full" style={{ backgroundColor: v.upperHex }} />
                <span className="block h-1/2 w-full border-t border-black/20" style={{ backgroundColor: v.soleHex }} />
              </button>
            ))}
          </div>
        </div>

        {/* Tallas de calzado 36–45 */}
        <span className="mt-1.5 block text-[9.5px] font-semibold uppercase tracking-wider text-white/60 sm:mt-2 sm:text-[10.5px]">
          Talla calzado (EU / VE)
        </span>
        <div className="mt-1 grid grid-cols-5 gap-1">
          {SHOE_SIZES.map((s) => {
            const active = size === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`rounded-full border py-0.5 text-center text-[9.5px] transition sm:py-1 sm:text-[11px] ${
                  active
                    ? "border-[#c5ff33] bg-[#c5ff33] font-bold text-black"
                    : "border-white/22 font-medium text-white/85 hover:border-white/55"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        {/* Sumador editable hasta 5.000 + StarButton Agregar */}
        <div className="mt-2 flex flex-col gap-1.5 sm:mt-3 sm:flex-row sm:items-center">
          <div className="flex h-7 items-center justify-between rounded-full border border-white/22 bg-white/10 px-1 backdrop-blur sm:h-9">
            <button
              type="button"
              onClick={() => applyQty(qty - 1)}
              aria-label="Restar pares"
              className="grid size-5 place-items-center rounded-full text-white/85 hover:bg-white/15 sm:size-6"
            >
              <Minus className="size-2.5 sm:size-3" strokeWidth={2.5} />
            </button>
            <input
              type="number"
              min={1}
              max={MAX_ORDER_QTY}
              value={qtyInput}
              onChange={(e) => {
                setQtyInput(e.target.value);
                const parsed = Number.parseInt(e.target.value, 10);
                if (!Number.isNaN(parsed)) setQty(Math.min(MAX_ORDER_QTY, Math.max(1, parsed)));
              }}
              onBlur={() => applyQty(qty)}
              aria-label="Cantidad de pares"
              className="w-11 bg-transparent text-center text-[11px] font-bold tabular-nums text-white focus:outline-none sm:w-12 sm:text-xs [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => applyQty(qty + 1)}
              aria-label="Sumar pares"
              className="grid size-5 place-items-center rounded-full text-white/85 hover:bg-white/15 sm:size-6"
            >
              <Plus className="size-2.5 sm:size-3" strokeWidth={2.5} />
            </button>
          </div>
          <StarButton
            onClick={handleAdd}
            lightColor="#c5ff33"
            duration={2.2}
            className="h-8 w-full flex-1 px-2 text-[11px] font-bold sm:h-9 sm:px-3 sm:text-xs"
          >
            <ShoppingCart className="size-3 text-[#c5ff33] sm:size-3.5" />
            <span>{addedHint ? `✓ ${qty}× EU ${size}` : "Agregar"}</span>
          </StarButton>
        </div>
      </div>
    </article>
  );
}

/** 10 chaquetas Cortaviento seleccionadas cubriendo toda la paleta cromática
 *  (Oscuros → Tricolor → Brasa → Acero → Azules → Verdes → Arena → Rojo Fuego) */
const FEATURED_JACKET_CODES = [
  "R4-CV-001",
  "R4-CV-005",
  "R4-CV-008",
  "R4-CV-013",
  "R4-CV-017",
  "R4-CV-023",
  "R4-CV-024",
  "R4-CV-030",
  "R4-CV-034",
  "R4-CV-040",
];

/** 5 · Vitrina editorial estilo On.com + Vista dedicada de Catálogo Completo:
 *  - Inicio (#modelos): Fila 1 con 10 chaquetas Cortaviento en carrusel horizontal (4 visibles en PC con flechas ‹ ›,
 *    deslizable al tacto en móvil) + enlace directo "Ver catálogo completo (40) →"; Fila 2 con Calzados A1WIN Pro
 *    ($55 BCV) + tarjeta de acceso rápido al catálogo completo y pedidos corporativos.
 *  - Catálogo Completo (overlay pantalla completa / #catalogo): 40 Cortaviento, Cuello Mao, Cuello Presentación,
 *    Calzados A1WIN y Franelas con filtros StarButton verde fluorescente y botón "← Volver al inicio". */
export function Catalog() {
  const [ref, seen] = useInView<HTMLElement>(0.02);
  const { totalQty, setCartOpen } = useCart();

  // Estado de la vitrina principal (#modelos)
  const [openId, setOpenId] = useState<string | null>(null);
  const openScrollYRef = useRef(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Estado del Catálogo Completo dedicado (#catalogo)
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [mainCat, setMainCat] = useState<MainCategory>("chaquetas");
  const [jacketSub, setJacketSub] = useState<JacketSubType>("cortaviento");
  const [shirtSub, setShirtSub] = useState<ShirtSubType>("manga-corta");
  const [modalOpenId, setModalOpenId] = useState<string | null>(null);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  const featuredJackets = useMemo(() => {
    const picked = FEATURED_JACKET_CODES.map((code) => CATALOGO_MODELOS.find((m) => m.code === code)).filter(
      (m): m is CatalogProduct => Boolean(m),
    );
    return picked.length >= 10 ? picked : CATALOGO_MODELOS.slice(0, 10);
  }, []);

  const syncTrackState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft < maxScroll - 8);
    setScrollProgress(maxScroll > 0 ? el.scrollLeft / maxScroll : 0);
  }, []);

  useEffect(() => {
    syncTrackState();
    window.addEventListener("resize", syncTrackState);
    return () => window.removeEventListener("resize", syncTrackState);
  }, [syncTrackState]);

  const scrollTrack = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    if (openId) setOpenId(null);
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const step = Math.max(260, Math.round(el.clientWidth * 0.78));
    const target = Math.max(0, Math.min(maxScroll, el.scrollLeft + dir * step));
    gsap.killTweensOf(el);
    gsap.to(el, {
      scrollLeft: target,
      duration: 0.45,
      ease: "power2.out",
      onUpdate: syncTrackState,
      onComplete: syncTrackState,
    });
  };

  // Cierra la cápsula abierta si el usuario desliza verticalmente en la vitrina
  useEffect(() => {
    if (!openId) return;
    openScrollYRef.current = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - openScrollYRef.current) > 28) {
        setOpenId(null);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [openId]);

  const openFullCatalog = useCallback((cat: MainCategory = "chaquetas", sub?: JacketSubType | ShirtSubType) => {
    setOpenId(null);
    setModalOpenId(null);
    setMainCat(cat);
    if (cat === "chaquetas" && sub) setJacketSub(sub as JacketSubType);
    if (cat === "franelas" && sub) setShirtSub(sub as ShirtSubType);
    setCatalogOpen(true);
    if (typeof window !== "undefined" && window.location.hash !== "#catalogo") {
      window.history.replaceState(null, "", "#catalogo");
    }
  }, []);

  const closeFullCatalog = useCallback(() => {
    setCatalogOpen(false);
    setModalOpenId(null);
    if (typeof window !== "undefined" && window.location.hash === "#catalogo") {
      window.history.replaceState(null, "", "#modelos");
    }
  }, []);

  // Sincronización con hash #catalogo, tecla Escape y evento r4:close-catalog (desde CartDrawer)
  useEffect(() => {
    if (window.location.hash === "#catalogo") {
      setCatalogOpen(true);
    }
    const onHash = () => {
      if (window.location.hash === "#catalogo") setCatalogOpen(true);
    };
    const onExternalClose = () => closeFullCatalog();
    window.addEventListener("hashchange", onHash);
    window.addEventListener("r4:close-catalog", onExternalClose);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("r4:close-catalog", onExternalClose);
    };
  }, [closeFullCatalog]);

  useEffect(() => {
    if (!catalogOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFullCatalog();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [catalogOpen, closeFullCatalog]);

  const displayedProducts: CatalogProduct[] =
    mainCat === "chaquetas"
      ? jacketSub === "cortaviento"
        ? CATALOGO_MODELOS
        : CHAQUETAS_OTRAS.filter((p) => p.subType === jacketSub)
      : mainCat === "franelas"
        ? FRANELAS_CATALOGO.filter((p) => p.subType === shirtSub)
        : [];

  return (
    <section
      ref={ref}
      id="modelos"
      data-tone="light"
      aria-label="Productos destacados y catálogo RangoT4"
      onClick={() => {
        if (openId) setOpenId(null);
      }}
      className="relative z-10 w-full bg-[#ececec] px-3.5 py-12 text-neutral-900 sm:px-8 sm:py-20"
    >
      <div className="mx-auto max-w-[1480px]">
        {/* Cabecera compacta de vitrina */}
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
          <div>
            <span className="inline-block text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
              Productos RangoT4
            </span>
            <Typed
              as="h2"
              start={seen}
              speed={18}
              segments={mdSegs("**Ve, escoge** y **compra.**")}
              boldClass="font-bold text-neutral-950"
              lightClass="font-normal text-neutral-600"
              className="mt-0.5 text-[clamp(1.6rem,3vw,2.65rem)] leading-tight tracking-[-0.03em]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openFullCatalog("chaquetas", "cortaviento");
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-neutral-950 px-4 text-xs font-bold text-[#c5ff33] shadow-sm transition hover:bg-neutral-800"
            >
              <span>Ver catálogo completo</span>
              <ArrowRight className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCartOpen(true);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-black/12 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs transition hover:border-black/30"
            >
              <ShoppingCart className="size-3.5" />
              <span className="hidden sm:inline">Carrito</span>
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-neutral-950 px-1.5 text-[10.5px] font-bold text-[#c5ff33] tabular-nums">
                {totalQty}
              </span>
            </button>
            <svg
              viewBox={`0 0 ${RANGOT4_LOGO_VIEWBOX[0]} ${RANGOT4_LOGO_VIEWBOX[1]}`}
              className="hidden h-7 w-auto fill-neutral-950 md:block"
              aria-label="RangoT4"
            >
              <path d={RANGOT4_LOGO_PATH} />
            </svg>
          </div>
        </header>

        {/* =====================================================================
            FILA 1 · CHAQUETAS (10 destacadas en carrusel horizontal · 4 visibles en PC)
           ===================================================================== */}
        <div>
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="text-lg font-bold tracking-tight text-neutral-950 sm:text-2xl">Chaquetas</h3>
              <span className="text-xs font-medium text-neutral-500">
                10 destacadas · $69,99 BCV
              </span>
            </div>

            <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => openFullCatalog("chaquetas", "cortaviento")}
                className="group inline-flex items-center gap-1 text-xs font-bold text-neutral-900 underline decoration-neutral-400 underline-offset-4 transition hover:text-black hover:decoration-neutral-950 sm:text-[13px]"
              >
                <span>Ver todas ({CATALOGO_MODELOS.length})</span>
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollTrack(-1)}
                  disabled={!canPrev}
                  aria-label="Chaquetas anteriores"
                  className="grid size-8 place-items-center rounded-full border border-black/15 bg-white text-neutral-900 shadow-xs transition hover:border-black/40 hover:bg-neutral-950 hover:text-[#c5ff33] disabled:cursor-not-allowed disabled:opacity-30 sm:size-9"
                >
                  <ChevronLeft className="size-4" strokeWidth={2.4} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTrack(1)}
                  disabled={!canNext}
                  aria-label="Siguientes chaquetas"
                  className="grid size-8 place-items-center rounded-full border border-black/15 bg-white text-neutral-900 shadow-xs transition hover:border-black/40 hover:bg-neutral-950 hover:text-[#c5ff33] disabled:cursor-not-allowed disabled:opacity-30 sm:size-9"
                >
                  <ChevronRight className="size-4" strokeWidth={2.4} />
                </button>
              </div>
            </div>
          </div>

          {/* Pista horizontal: 4 chaquetas exactas visibles en PC, ~1.4 en teléfono con arrastre suave */}
          <div
            ref={trackRef}
            onScroll={() => {
              syncTrackState();
              if (openId) setOpenId(null);
            }}
            className="r4-no-scrollbar -mx-3.5 flex snap-x snap-proximity gap-3 overflow-x-auto px-3.5 pb-2 sm:mx-0 sm:snap-none sm:gap-4 sm:px-0 lg:gap-5"
          >
            {featuredJackets.map((product) => (
              <div
                key={product.id}
                className="w-[70%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3.75rem)/4)]"
              >
                <ProductCard
                  product={product}
                  seen={seen}
                  open={openId === product.id}
                  onOpen={() => setOpenId(product.id)}
                  onClose={() => setOpenId((cur) => (cur === product.id ? null : cur))}
                />
              </div>
            ))}
          </div>

          {/* Barra de progreso discreta del carrusel horizontal */}
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-black/10">
              <div
                className="h-full rounded-full bg-neutral-950 transition-all duration-200"
                style={{ width: `${Math.max(22, Math.round(22 + scrollProgress * 78))}%` }}
              />
            </div>
            <span className="shrink-0 text-[10.5px] font-medium text-neutral-500">
              Desliza horizontalmente · 10 de {CATALOGO_MODELOS.length}
            </span>
          </div>
        </div>

        {/* =====================================================================
            FILA 2 · CALZADOS (A1WIN Pro $55 BCV + Tarjeta de Catálogo Completo y Mayor)
           ===================================================================== */}
        <div className="mt-8 border-t border-black/10 pt-7 sm:mt-11 sm:pt-9">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="text-lg font-bold tracking-tight text-neutral-950 sm:text-2xl">Calzados</h3>
              <span className="text-xs font-medium text-neutral-500">
                Línea A1WIN Pro · Oferta $55 BCV
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openFullCatalog("calzados");
              }}
              className="group inline-flex items-center gap-1 text-xs font-bold text-neutral-900 underline decoration-neutral-400 underline-offset-4 transition hover:text-black hover:decoration-neutral-950 sm:text-[13px]"
            >
              <span>Ver en catálogo</span>
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            <div className="mx-auto w-[78%] sm:mx-0 sm:w-full">
              <A1WinSneakerCard
                seen={seen}
                open={openId === CALZADO_A1WIN.id}
                onOpen={() => setOpenId(CALZADO_A1WIN.id)}
                onClose={() => setOpenId((cur) => (cur === CALZADO_A1WIN.id ? null : cur))}
              />
            </div>

            {/* Panel editorial complementario estilo On.com: acceso directo a las 40 chaquetas, líneas y cotización al mayor */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col justify-between rounded-[22px] border border-black/10 bg-white p-5 shadow-[0_8px_28px_rgba(0,0,0,0.05)] sm:rounded-[24px] sm:p-7 lg:col-span-3"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#c5ff33]">
                  Catálogo Oficial Completo
                </span>
                <h4 className="mt-3 text-xl font-bold leading-tight tracking-tight text-neutral-950 sm:text-2xl lg:text-[28px]">
                  Explora los {CATALOGO_MODELOS.length} cortavientos, cuello mao, presentación y franelas.
                </h4>
                <p className="mt-2 max-w-2xl text-xs leading-relaxed text-neutral-600 sm:text-sm">
                  Organizados por gama cromática para que elijas rápido: oscuros, azules, verdes, claros y colores fuertes.
                  Tallas de adultos y niños, con capacidad desde 1 hasta 5.000 unidades por modelo.
                </p>

                {/* Accesos directos a cada línea del catálogo completo */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openFullCatalog("chaquetas", "cortaviento")}
                    className="rounded-full border border-black/15 bg-neutral-50 px-3.5 py-1.5 text-xs font-semibold text-neutral-900 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-[#c5ff33]"
                  >
                    Cortaviento ({CATALOGO_MODELOS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => openFullCatalog("chaquetas", "cuello-mao")}
                    className="rounded-full border border-black/15 bg-neutral-50 px-3.5 py-1.5 text-xs font-semibold text-neutral-900 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-[#c5ff33]"
                  >
                    Cuello Mao
                  </button>
                  <button
                    type="button"
                    onClick={() => openFullCatalog("chaquetas", "cuello-presentacion")}
                    className="rounded-full border border-black/15 bg-neutral-50 px-3.5 py-1.5 text-xs font-semibold text-neutral-900 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-[#c5ff33]"
                  >
                    Cuello Presentación
                  </button>
                  <button
                    type="button"
                    onClick={() => openFullCatalog("franelas", "manga-corta")}
                    className="rounded-full border border-black/15 bg-neutral-50 px-3.5 py-1.5 text-xs font-semibold text-neutral-900 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-[#c5ff33]"
                  >
                    Franelas
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-black/8 pt-4 sm:mt-6 sm:pt-5">
                <StarButton
                  onClick={() => openFullCatalog("chaquetas", "cortaviento")}
                  lightColor="#c5ff33"
                  glowAura
                  duration={2.2}
                  className="h-10 px-5 text-xs font-bold sm:h-11 sm:px-6 sm:text-[13.5px]"
                >
                  <span>Abrir catálogo completo ({CATALOGO_MODELOS.length} modelos)</span>
                  <ArrowRight className="size-3.5 text-[#c5ff33]" />
                </StarButton>

                <a
                  href={waBigOrderLink("Te escribo desde rangot4.com para cotizar un pedido al mayor.")}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-neutral-950/15 bg-neutral-50 px-4 text-xs font-bold text-neutral-950 transition hover:border-[#8cc400] hover:bg-[#c5ff33] hover:text-black sm:h-11 sm:px-5"
                >
                  <MessageCircle className="size-3.5 text-neutral-900" />
                  <span>Pedidos grandes · WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          VISTA DEDICADA DE CATÁLOGO COMPLETO (PORTAL PANTALLA COMPLETA)
         ===================================================================== */}
      {createPortal(
        <AnimatePresence>
          {catalogOpen && (
            <motion.div
              key="full-catalog-view"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="Catálogo Completo RangoT4"
              className="fixed inset-0 z-[75] flex flex-col bg-[#ececec] text-neutral-900"
            >
              {/* Barra superior fija del Catálogo Completo */}
              <div className="sticky top-0 z-20 border-b border-black/10 bg-[#ececec]/92 px-3.5 py-3 backdrop-blur-xl sm:px-8 sm:py-3.5">
                <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={closeFullCatalog}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 text-xs font-bold text-neutral-950 shadow-xs transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-[#c5ff33]"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>Volver al inicio</span>
                  </button>

                  <div className="flex items-center gap-2.5 text-center">
                    <svg
                      viewBox={`0 0 ${RANGOT4_LOGO_VIEWBOX[0]} ${RANGOT4_LOGO_VIEWBOX[1]}`}
                      className="hidden h-6 w-auto fill-neutral-950 sm:block"
                      aria-hidden
                    >
                      <path d={RANGOT4_LOGO_PATH} />
                    </svg>
                    <span className="text-sm font-bold tracking-tight text-neutral-950 sm:text-base">
                      Catálogo Completo
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-black/15 bg-white px-3.5 text-xs font-semibold text-neutral-950 shadow-xs transition hover:border-black/35"
                  >
                    <ShoppingCart className="size-3.5" />
                    <span className="hidden sm:inline">Carrito</span>
                    <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-neutral-950 px-1.5 text-[10.5px] font-bold text-[#c5ff33] tabular-nums">
                      {totalQty}
                    </span>
                  </button>
                </div>
              </div>

              {/* Contenido desplazable del Catálogo Completo */}
              <div
                ref={modalBodyRef}
                onClick={() => {
                  if (modalOpenId) setModalOpenId(null);
                }}
                onScroll={() => {
                  if (modalOpenId) setModalOpenId(null);
                }}
                className="flex-1 overflow-y-auto px-3.5 pb-24 pt-6 sm:px-8 sm:pt-8"
              >
                <div className="mx-auto max-w-[1480px]">
                  {/* Selector principal StarButton verde fluorescente: Chaquetas · Calzados · Franelas + WhatsApp */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mb-4 flex flex-wrap items-center gap-2 sm:gap-3"
                    role="tablist"
                    aria-label="Categorías del catálogo completo"
                  >
                    {(
                      [
                        { id: "chaquetas", label: "Chaquetas" },
                        { id: "calzados", label: "Calzados" },
                        { id: "franelas", label: "Franelas" },
                      ] as const
                    ).map((tab) => {
                      const active = mainCat === tab.id;
                      return (
                        <StarButton
                          key={tab.id}
                          role="tab"
                          aria-selected={active}
                          lightColor="#c5ff33"
                          glowAura={active}
                          duration={active ? 2.1 : 3.6}
                          onClick={() => {
                            setMainCat(tab.id);
                            setModalOpenId(null);
                          }}
                          className={`h-10 px-4 text-xs font-bold sm:h-11 sm:px-6 sm:text-[13.5px] ${
                            active
                              ? "border-[#c5ff33] bg-[#0b0c0f] text-[#c5ff33] shadow-[0_8px_24px_rgba(197,255,51,0.22)]"
                              : "border-black/20 bg-neutral-900/85 text-white/80 opacity-85 hover:opacity-100"
                          }`}
                        >
                          {tab.label}
                        </StarButton>
                      );
                    })}

                    <a
                      href={waBigOrderLink("Te escribo desde el catálogo completo de rangot4.com para cotizar al mayor.")}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-neutral-950/15 bg-white px-4 text-xs font-bold text-neutral-950 shadow-xs transition hover:border-[#8cc400] hover:bg-[#c5ff33] hover:text-black sm:ml-auto sm:h-11 sm:px-5"
                    >
                      <MessageCircle className="size-3.5 text-neutral-900" />
                      <span>Pedidos grandes · WhatsApp</span>
                    </a>
                  </div>

                  {/* Sub-filtros por categoría */}
                  {mainCat === "chaquetas" && (
                    <div onClick={(e) => e.stopPropagation()} className="mb-6 flex flex-wrap items-center gap-2">
                      {JACKET_SUBS.map((sub) => {
                        const active = jacketSub === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setJacketSub(sub.id);
                              setModalOpenId(null);
                            }}
                            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                              active
                                ? "border-neutral-950 bg-neutral-950 text-[#c5ff33] shadow-sm"
                                : "border-black/12 bg-white text-neutral-700 hover:border-black/35 hover:text-neutral-950"
                            }`}
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                      {jacketSub === "cortaviento" && (
                        <span className="ml-auto hidden text-[11px] font-medium text-neutral-500 md:inline">
                          Ordenado por gama: Oscuros → Azules → Verdes → Claros y Fuertes · Precios a tasa BCV
                        </span>
                      )}
                    </div>
                  )}

                  {mainCat === "franelas" && (
                    <div onClick={(e) => e.stopPropagation()} className="mb-6 flex flex-wrap items-center gap-2">
                      {SHIRT_SUBS.map((sub) => {
                        const active = shirtSub === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setShirtSub(sub.id);
                              setModalOpenId(null);
                            }}
                            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                              active
                                ? "border-neutral-950 bg-neutral-950 text-[#c5ff33] shadow-sm"
                                : "border-black/12 bg-white text-neutral-700 hover:border-black/35 hover:text-neutral-950"
                            }`}
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {mainCat === "calzados" && (
                    <div className="mb-6">
                      <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-semibold text-neutral-800">
                        Línea A1WIN · 3 combinaciones oficiales en la misma cápsula · Oferta $55 BCV (antes $69,99)
                      </span>
                    </div>
                  )}

                  {/* Grid completo: 4 columnas en PC, 2 columnas en teléfono */}
                  {mainCat === "calzados" ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
                      <A1WinSneakerCard
                        seen
                        open={modalOpenId === CALZADO_A1WIN.id}
                        onOpen={() => setModalOpenId(CALZADO_A1WIN.id)}
                        onClose={() => setModalOpenId((cur) => (cur === CALZADO_A1WIN.id ? null : cur))}
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
                      {displayedProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          seen
                          open={modalOpenId === product.id}
                          onOpen={() => setModalOpenId(product.id)}
                          onClose={() => setModalOpenId((cur) => (cur === product.id ? null : cur))}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </section>
  );
}
