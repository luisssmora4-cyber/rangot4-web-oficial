import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Lock, Minus, Plus, ShoppingCart, Sparkles } from "lucide-react";
import { PadlockOtp } from "@/components/ui/padlock-otp";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { GlowButton } from "@/components/ui/glow-button";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { useCart } from "@/context/CartContext";
import { ADULT_SIZES, KID_SIZES, MAX_ORDER_QTY, TEXTURAS_EXCLUSIVAS, type ExclusiveTextureProduct } from "@/data/catalog";
import { waLink } from "@/data/site";
import { useInView, useVisible } from "@/hooks/useInView";

// Código privado de acceso para desbloquear la bóveda de Texturas Exclusivas
const VALID_CODES = new Set(["402718"]);
const NEON: [string, string] = ["#c5ff33", "#39ff14"];

const ROW_1 = TEXTURAS_EXCLUSIVAS.slice(0, 5);
const ROW_2 = TEXTURAS_EXCLUSIVAS.slice(5, 10);
const ROW_3 = TEXTURAS_EXCLUSIVAS.slice(10, 15);

interface TextureCardProps {
  texture: ExclusiveTextureProduct;
  open: boolean;
  isSelected: boolean;
  onOpen: () => void;
  onClose: () => void;
}

function TextureCatalogCard({ texture, open, isSelected, onOpen, onClose }: TextureCardProps) {
  const { addItem, setSelectedTexture } = useCart();
  const [sizeGroup, setSizeGroup] = useState<"adulto" | "nino">("adulto");
  const [size, setSize] = useState("L");
  const [qty, setQty] = useState(1);
  const [qtyInput, setQtyInput] = useState("1");
  const [addedHint, setAddedHint] = useState(false);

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
    setSelectedTexture(`${texture.name} (${texture.code})`);
    addItem(
      {
        code: texture.code,
        name: texture.name,
        image: texture.src,
        size,
        qty,
        price: texture.price,
        isTexture: true,
      },
      true,
    );
    setAddedHint(true);
    window.setTimeout(() => setAddedHint(false), 1200);
  };

  const handleMouseLeave = () => {
    if (open && window.matchMedia("(hover: hover) and (pointer: fine)").matches) onClose();
  };

  return (
    <article
      onClick={() => {
        if (!open) onOpen();
      }}
      onMouseLeave={handleMouseLeave}
      className={`group relative aspect-[3/4.35] sm:aspect-[3/4] w-full overflow-hidden rounded-[20px] sm:rounded-[24px] border bg-neutral-900 select-none transition duration-300 ${
        isSelected
          ? "border-[#c5ff33] ring-2 ring-[#c5ff33]/35 shadow-[0_14px_38px_rgba(197,255,51,0.16)]"
          : "border-white/15 hover:border-white/35 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      } ${open ? "" : "cursor-pointer"}`}
    >
      <img
        src={texture.src}
        alt={texture.name}
        loading="lazy"
        draggable={false}
        className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "scale-105 brightness-75" : "group-hover:scale-105"
        }`}
      />

      {isSelected && !open && (
        <span className="absolute left-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-[#c5ff33] px-2 py-0.5 text-[10px] font-bold text-black shadow">
          <Check className="size-3" strokeWidth={3} /> Elegida
        </span>
      )}

      {/* Botón + / × */}
      <button
        type="button"
        aria-label={open ? "Cerrar textura" : "Seleccionar textura"}
        onClick={(e) => {
          e.stopPropagation();
          if (open) onClose();
          else onOpen();
        }}
        className={`absolute right-2.5 top-2.5 z-20 grid size-7 sm:size-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-all duration-300 ${
          open ? "rotate-45 bg-white/20" : "hover:bg-black/80"
        }`}
      >
        <Plus className="size-3.5 sm:size-4" strokeWidth={2.4} />
      </button>

      {/* Primer vistazo: código + nombre + Metal pill Detalles + precio */}
      <div
        className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/92 via-black/55 to-transparent px-2.5 pb-2.5 pt-10 transition-opacity duration-200 sm:px-3.5 sm:pb-3.5 ${
          open ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <span className="block text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#c5ff33]">{texture.code}</span>
        <h3 className="truncate text-[13px] font-bold text-white sm:text-[15px]">{texture.name}</h3>
        <div className="mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            className="r4-metal-pill"
          >
            <span className="r4-metal-pill-inner px-2.5 py-1 text-[10px] font-semibold sm:px-3 sm:text-xs">Detalles</span>
          </button>
          <span className="text-[15px] font-bold tabular-nums text-white sm:text-[18px]">
            $58<span className="text-[10.5px] text-white/75">,99</span>
          </span>
        </div>
      </div>

      {/* Capa desplegada idéntica al catálogo: estrellas, Adultos/Niños, cantidad hasta 5.000, StarButton Agregar */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            "linear-gradient(to top, rgba(7,7,9,0.99) 0%, rgba(7,7,9,0.95) 58%, rgba(7,7,9,0.8) 78%, rgba(7,7,9,0.35) 100%)",
        }}
        className={`absolute inset-0 z-10 flex flex-col justify-end p-2.5 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:justify-center sm:p-4 sm:pt-10 ${
          open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <span className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#c5ff33] sm:text-[11px]">
          {texture.code} · VIP
        </span>
        <h3 className="mt-0.5 text-[14px] font-bold leading-tight text-white sm:text-[19px]">{texture.name}</h3>
        <p className="mt-0.5 hidden line-clamp-2 text-[12px] leading-snug text-white/80 sm:block">{texture.description}</p>

        {/* 5 estrellas doradas */}
        <div className="mt-1 flex items-center gap-1 sm:mt-1.5">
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
          <span className="text-[10px] font-semibold text-amber-200/90 sm:text-xs">5.0</span>
        </div>

        {/* Adultos / Niños */}
        <div className="mt-1.5 flex items-center gap-1 sm:mt-2">
          <button
            type="button"
            onClick={() => switchGroup("adulto")}
            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold transition sm:px-2.5 sm:text-[11px] ${
              sizeGroup === "adulto" ? "bg-white text-black" : "bg-white/10 text-white/70 hover:bg-white/20"
            }`}
          >
            Adultos
          </button>
          <button
            type="button"
            onClick={() => switchGroup("nino")}
            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold transition sm:px-2.5 sm:text-[11px] ${
              sizeGroup === "nino" ? "bg-white text-black" : "bg-white/10 text-white/70 hover:bg-white/20"
            }`}
          >
            Niños
          </button>
        </div>

        {/* Tallas */}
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

        {/* Cantidad hasta 5.000 + StarButton Agregar al carrito */}
        <div className="mt-2 flex flex-col gap-1.5 sm:mt-3 sm:flex-row sm:items-center">
          <div className="flex h-7 items-center justify-between rounded-full border border-white/22 bg-white/10 px-1 backdrop-blur sm:h-9">
            <button
              type="button"
              onClick={() => applyQty(qty - 1)}
              aria-label="Restar cantidad"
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
              aria-label="Cantidad textura"
              className="w-11 bg-transparent text-center text-[11px] font-bold tabular-nums text-white focus:outline-none sm:w-12 sm:text-xs [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => applyQty(qty + 1)}
              aria-label="Sumar cantidad"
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
            <span>{addedHint ? `✓ ${qty}× ${size}` : "Agregar"}</span>
          </StarButton>
        </div>
      </div>
    </article>
  );
}

/** 6 · Texturas Exclusivas:
 *  - Bloqueada: texturas reales visibles moviéndose lentamente de derecha a izquierda bajo un blur sutil y velo ligero + candado OTP.
 *  - Desbloqueada: transición fluida hacia el frente con interacción tipo catálogo para agregar cualquier textura al carrito. */
export function Textures() {
  const [ref, seen] = useInView<HTMLElement>(0.18);
  const visible = useVisible(ref);
  const { selectedTexture } = useCart();
  const [code, setCode] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [openTexId, setOpenTexId] = useState<string | null>(null);
  const scrollRef = useRef(0);

  useEffect(() => {
    if (!openTexId) return;
    scrollRef.current = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - scrollRef.current) > 28) setOpenTexId(null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [openTexId]);

  const rows = [
    { items: ROW_1, dur: "52s" },
    { items: ROW_2, dur: "64s" },
    { items: ROW_3, dur: "58s" },
  ];

  return (
    <section
      ref={ref}
      id="texturas"
      data-tone="dark"
      aria-label="Texturas Exclusivas"
      onClick={() => {
        if (openTexId) setOpenTexId(null);
      }}
      className="relative z-10 flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[#060608] px-3.5 py-24 text-white sm:px-8"
    >
      {/* Muro en movimiento continuo de derecha a izquierda con blur suave y mayor nitidez para vislumbrar las texturas */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-[-6%] flex flex-col justify-center gap-4 -rotate-2 transform-gpu transition-all duration-700 ${
          unlocked ? "scale-105 opacity-15 blur-[6px]" : "scale-102 opacity-90 blur-[2.2px]"
        }`}
      >
        {rows.map((row, rIdx) => (
          <div
            key={rIdx}
            className="r4-tex-row gap-4"
            style={{
              ["--dur" as string]: row.dur,
              animationPlayState: visible && !unlocked ? "running" : "paused",
            }}
          >
            {[...row.items, ...row.items, ...row.items, ...row.items].map((t, idx) => (
              <div
                key={`${rIdx}-${t.id}-${idx}`}
                className="relative h-[220px] w-[170px] shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-neutral-900 shadow-2xl sm:h-[290px] sm:w-[225px]"
              >
                <img src={t.src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Velo oscuro ligero (menos opacidad bloqueado para que se aprecien las texturas atrás) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: unlocked
            ? "radial-gradient(ellipse 92% 85% at 50% 50%, rgba(6,6,8,0.88), rgba(6,6,8,0.97) 80%)"
            : "radial-gradient(ellipse 64% 64% at 50% 50%, rgba(5,5,7,0.34), rgba(5,5,7,0.68) 78%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-center">
        <AnimatePresence mode="wait">
          {!unlocked ? (
            <motion.div
              key="locked"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <Typed
                as="h2"
                start={seen}
                speed={16}
                segments={mdSegs("**Texturas** **Exclusivas**")}
                boldClass="font-bold text-white"
                lightClass="font-normal text-white/75"
                className="sr-only"
              />

              {/* Solo el candado interactivo ymolliks_cb511ece/padlock-otp */}
              <PadlockOtp
                value={code}
                onValueChange={setCode}
                onVerify={(c) => VALID_CODES.has(c)}
                onOpen={() => window.setTimeout(() => setUnlocked(true), 680)}
                onResend={() => {
                  window.open(
                    waLink("Hola RangoT4, solicito un código VIP para acceder a las Texturas Exclusivas."),
                    "_blank",
                    "noopener",
                  );
                }}
                metal="#d4a843"
                copy={{
                  title: "Texturas Exclusivas",
                  description: "Introduce tu código privado",
                  openTitle: "Bóveda desbloqueada",
                  openDescription: "Texturas exclusivas al frente.",
                  expires: "Acceso VIP",
                  expired: "Solicita un nuevo código",
                  checking: "Verificando…",
                  wrong: "Código incorrecto. Intenta de nuevo.",
                  accepted: "Acceso verificado",
                  resend: "Solicitar código",
                }}
                className="mx-auto"
              />

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <div className="grid size-12 place-items-center rounded-full border border-white/15 bg-black/65 backdrop-blur-md">
                  <ThinkingOrb state="working" size={32} theme="dark" color="#c5ff33" paused={!visible} />
                </div>
                <GlowButton
                  colors={NEON}
                  onClick={() =>
                    window.open(
                      waLink("Hola RangoT4, quiero el código de acceso a las Texturas Exclusivas."),
                      "_blank",
                      "noopener",
                    )
                  }
                  className="text-[14.5px] font-semibold"
                >
                  Solicitar código VIP
                </GlowButton>
              </div>
              <p className="mt-3 text-center text-[11.5px] text-white/60 drop-shadow">
                Ingresa tu clave privada de 6 dígitos para desbloquear y agregar texturas a tu carrito.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="unlocked"
              initial={{ opacity: 0, y: 26, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c5ff33]/40 bg-[#c5ff33]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5ff33]">
                    <Sparkles className="size-3" /> Bóveda VIP desbloqueada · 15 texturas
                  </span>
                  <Typed
                    as="h2"
                    start
                    speed={9}
                    segments={mdSegs("**Texturas** **Exclusivas** listas para tu carrito.")}
                    boldClass="font-bold text-white"
                    lightClass="font-normal text-white/75"
                    className="mt-2 text-[clamp(1.65rem,2.8vw,2.6rem)] leading-tight tracking-[-0.03em]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUnlocked(false);
                    setOpenTexId(null);
                    setCode("");
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-medium text-white/80 backdrop-blur transition hover:border-white/35 hover:text-white"
                >
                  <Lock className="size-3.5" /> Bloquear bóveda
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
                {TEXTURAS_EXCLUSIVAS.map((t) => (
                  <TextureCatalogCard
                    key={t.id}
                    texture={t}
                    open={openTexId === t.id}
                    isSelected={selectedTexture === `${t.name} (${t.code})`}
                    onOpen={() => setOpenTexId(t.id)}
                    onClose={() => setOpenTexId((cur) => (cur === t.id ? null : cur))}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
