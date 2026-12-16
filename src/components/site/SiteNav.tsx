import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Navigation, ShoppingCart, Sparkles, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { SITE } from "@/data/site";
import { openClubPopup } from "@/components/site/ClubPopup";

type Tone = "dark" | "light";

const ITEMS = [
  { label: "Home", href: "#home", id: "home" },
  { label: "Sobre nosotros", href: "#nosotros", id: "nosotros" },
  { label: "Lo nuevo", href: "#nuevo", id: "nuevo" },
  { label: "Modelos", href: "#modelos", id: "modelos" },
  { label: "Texturas", href: "#texturas", id: "texturas" },
  { label: "Pedido", href: "#cleo", id: "cleo" },
  { label: "Clientes", href: "#clientes", id: "clientes" },
  { label: "Contacto", href: "#contacto", id: "contacto" },
];

/** Navegación flotante inspirada en larsen66/navigation-menu, corregida para abrir y cerrar
 *  hacia adelante o hacia atrás sin saltos ni deformaciones (CSS grid transition en lugar de layout+width:auto).
 *  Adapta su tono (claro/oscuro) al fondo debajo y ofrece menú desplegable limpio en teléfonos. */
export function SiteNav() {
  const { totalQty, setCartOpen } = useCart();
  const [open, setOpen] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [tone, setTone] = useState<Tone>("dark");
  const [active, setActive] = useState("home");
  const lastY = useRef(0);
  const anchorY = useRef(0);

  useEffect(() => {
    let raf = 0;

    const readToneAndActive = () => {
      const els = document.elementsFromPoint(window.innerWidth / 2, 42);
      for (const el of els) {
        const s = el.closest<HTMLElement>("[data-tone]");
        if (s) {
          setTone(s.dataset.tone === "light" ? "light" : "dark");
          break;
        }
      }
      let cur = "home";
      for (const it of ITEMS) {
        const sec = document.getElementById(it.id);
        if (sec && sec.getBoundingClientRect().top <= window.innerHeight * 0.42) {
          cur = it.id;
        }
      }
      setActive(cur);
    };

    const run = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - lastY.current;
      lastY.current = y;
      if (dy > 2) {
        anchorY.current = y;
        if (y > 140) {
          setOpen(false);
          setMobileMenu(false);
        }
      } else if (dy < -2) {
        if (y < 40 || anchorY.current - y > 70) {
          setOpen(true);
        }
      }
      readToneAndActive();
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };

    lastY.current = window.scrollY;
    anchorY.current = window.scrollY;
    readToneAndActive();
    const t0 = requestAnimationFrame(readToneAndActive);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", readToneAndActive);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", readToneAndActive);
      cancelAnimationFrame(t0);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const dark = tone === "dark";
  const glass = dark
    ? "bg-black/55 border-white/20 text-white shadow-[0_8px_40px_rgba(0,0,0,0.42)]"
    : "bg-white/85 border-black/12 text-neutral-900 shadow-[0_8px_30px_rgba(0,0,0,0.09)]";
  const hover = dark ? "hover:bg-white/15" : "hover:bg-black/8";
  const pillActive = dark ? "bg-white/18 text-white" : "bg-black/10 text-neutral-950";

  const go = (href: string) => {
    setMobileMenu(false);
    const id = href.replace("#", "");
    if (id === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center px-3 sm:top-6">
      <div className="flex items-center gap-2">
        <nav
          aria-label="Navegación principal"
          className={`pointer-events-auto flex items-center rounded-full border p-1.5 backdrop-blur-xl transition-colors duration-300 ${glass}`}
        >
          {/* Botón desktop: alterna expandir/colapsar o sube al inicio */}
          <button
            type="button"
            aria-label={open ? "Colapsar menú" : "Abrir menú"}
            onClick={() => {
              if (window.innerWidth < 768) {
                setMobileMenu((v) => !v);
              } else {
                setOpen((v) => !v);
              }
            }}
            className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${hover}`}
          >
            <span className="hidden md:grid md:place-items-center">
              {open ? <Navigation className="size-[17px]" strokeWidth={2} /> : <Menu className="size-[17px]" strokeWidth={2} />}
            </span>
            <span className="grid place-items-center md:hidden">
              {mobileMenu ? <X className="size-[17px]" strokeWidth={2.2} /> : <Navigation className="size-[17px]" strokeWidth={2} />}
            </span>
          </button>

          {/* Desktop links: AnimatePresence con maxWidth (sin layout prop) para colapso a círculo exacto 100% libre de errores */}
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                key="desktop-links"
                initial={{ maxWidth: 0, opacity: 0 }}
                animate={{ maxWidth: 780, opacity: 1 }}
                exit={{ maxWidth: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="hidden overflow-hidden md:block"
              >
                <ul className="m-0 flex list-none items-center gap-0.5 whitespace-nowrap p-0 pl-1">
                  {ITEMS.map((it) => (
                    <li key={it.id} className="shrink-0">
                      <a
                        href={it.href}
                        onClick={(e) => {
                          e.preventDefault();
                          go(it.href);
                        }}
                        className={`block whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium tracking-tight transition-colors ${hover} ${
                          active === it.id ? pillActive : ""
                        }`}
                      >
                        {it.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile compact label inside pill */}
          <button
            type="button"
            onClick={() => setMobileMenu((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium tracking-tight md:hidden"
          >
            <span>{ITEMS.find((i) => i.id === active)?.label ?? "RangoT4"}</span>
            <span className="text-[10px] opacity-60">{mobileMenu ? "▲" : "▼"}</span>
          </button>
        </nav>

        <button
          type="button"
          onClick={openClubPopup}
          aria-label="Abrir registro del Club RangoT4"
          className="pointer-events-auto flex h-10 items-center gap-1.5 rounded-full border border-[#c5ff33]/60 bg-black/85 px-3 text-xs font-bold text-[#c5ff33] backdrop-blur-xl transition hover:bg-[#c5ff33] hover:text-black sm:h-12 sm:px-4"
        >
          <Sparkles className="size-4" /> Club
        </button>

        {/* Botón flotante del carrito (siempre accesible cuando hay prendas o en la barra) */}
        <AnimatePresence>
          {totalQty > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.75 }}
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir carrito (${totalQty})`}
              className="pointer-events-auto flex h-12 items-center gap-2 rounded-full border border-[#c5ff33]/60 bg-black/80 px-3.5 text-xs font-bold text-white shadow-[0_6px_28px_rgba(197,255,51,0.22)] backdrop-blur-xl transition hover:border-[#c5ff33] active:scale-95"
            >
              <ShoppingCart className="size-4 text-[#c5ff33]" />
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-[#c5ff33] px-1.5 text-[11px] font-bold text-black tabular-nums">
                {totalQty}
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Menú móvil desplegable limpio */}
      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-auto mt-2.5 w-full max-w-[300px] overflow-hidden rounded-3xl border p-2 backdrop-blur-2xl md:hidden ${glass}`}
          >
            <ul className="m-0 grid list-none grid-cols-2 gap-1 p-0">
              {ITEMS.map((it) => (
                <li key={it.id}>
                  <a
                    href={it.href}
                    onClick={(e) => {
                      e.preventDefault();
                      go(it.href);
                    }}
                    className={`block rounded-2xl px-3.5 py-2.5 text-center text-[13px] font-medium transition-colors ${hover} ${
                      active === it.id ? pillActive : ""
                    }`}
                  >
                    {it.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <span className="sr-only">{SITE.whatsappLabel}</span>
    </div>
  );
}
