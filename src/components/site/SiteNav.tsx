import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Navigation } from "lucide-react";
import { SITE, waLink } from "@/data/site";

type Tone = "dark" | "light";

const ITEMS = [
  { label: "Home", href: "#home", id: "home" },
  { label: "Sobre nosotros", href: "#nosotros", id: "nosotros" },
  { label: "Lo nuevo", href: "#nuevo", id: "nuevo" },
  { label: "Texturas", href: "#proximamente", id: "proximamente", soon: true },
  { label: "Servicios", href: "#proximamente", id: "proximamente", soon: true },
  { label: "Contacto", href: waLink("Hola RangoT4, quiero información."), id: "contacto", external: true },
];

/** Navegación flotante (animación de larsen66/navigation-menu): se contrae a un círculo al bajar,
 *  se expande al subir o al tocarla, y adapta su tono (claro/oscuro) al fondo que tiene debajo. */
export function SiteNav() {
  const [open, setOpen] = useState(true);
  const [tone, setTone] = useState<Tone>("dark");
  const [active, setActive] = useState("home");
  const last = useRef(0);
  const anchor = useRef(0);

  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const y = window.scrollY;
      // dirección → contraer / expandir
      const dy = y - last.current;
      last.current = y;
      if (dy > 0) {
        anchor.current = y; // punto más bajo alcanzado
        if (y > 150) setOpen(false);
      } else if (dy < 0) {
        if (y < 40 || anchor.current - y > 80) setOpen(true);
      }
      // tono según la sección que hay bajo la píldora
      const els = document.elementsFromPoint(window.innerWidth / 2, 40);
      for (const el of els) {
        const s = el.closest<HTMLElement>("[data-tone]");
        if (s) {
          setTone(s.dataset.tone === "light" ? "light" : "dark");
          break;
        }
      }
      // sección activa
      let cur = "home";
      for (const it of ITEMS) {
        if (it.external) continue;
        const sec = document.getElementById(it.id);
        if (sec && sec.getBoundingClientRect().top <= window.innerHeight * 0.45) cur = it.id;
      }
      setActive(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    const syncToneOnly = () => {
      last.current = window.scrollY;
      anchor.current = window.scrollY;
      const els = document.elementsFromPoint(window.innerWidth / 2, 40);
      for (const el of els) {
        const sec = el.closest<HTMLElement>("[data-tone]");
        if (sec) {
          setTone(sec.dataset.tone === "light" ? "light" : "dark");
          break;
        }
      }
      let cur = "home";
      for (const it of ITEMS) {
        if (it.external) continue;
        const sec = document.getElementById(it.id);
        if (sec && sec.getBoundingClientRect().top <= window.innerHeight * 0.45) cur = it.id;
      }
      setActive(cur);
    };
    syncToneOnly();
    const t0 = requestAnimationFrame(syncToneOnly);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(t0);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const dark = tone === "dark";
  const glass = dark ? "bg-black/45 border-white/20 text-white shadow-[0_8px_40px_rgba(0,0,0,0.35)]" : "bg-white/80 border-black/12 text-neutral-900 shadow-[0_8px_30px_rgba(0,0,0,0.08)]";
  const hover = dark ? "hover:bg-white/15" : "hover:bg-black/10";
  const pillActive = dark ? "bg-white/20" : "bg-black/10";

  return (
    <div className="pointer-events-none fixed inset-x-0 top-5 z-50 flex justify-center px-3 sm:top-6">
      <motion.nav
        layout
        aria-label="Navegación principal"
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        style={{ borderRadius: 9999 }}
        className={`pointer-events-auto flex items-center gap-1 border p-1.5 backdrop-blur-xl transition-colors duration-500 ${glass}`}
      >
        <motion.button
          layout
          type="button"
          aria-label={open ? "Inicio" : "Abrir menú"}
          onClick={() => (open ? document.getElementById("home")?.scrollIntoView({ behavior: "smooth" }) : setOpen(true))}
          className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${hover}`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={open ? "n" : "m"}
              initial={{ opacity: 0, rotate: -40, scale: 0.6 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 40, scale: 0.6 }}
              transition={{ duration: 0.14 }}
              className="grid place-items-center"
            >
              {open ? <Navigation className="size-[18px]" strokeWidth={2} /> : <Menu className="size-[18px]" strokeWidth={2} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.ul
              key="items"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="m-0 flex list-none items-center gap-0.5 overflow-hidden p-0"
            >
              {ITEMS.map((it, i) => (
                <li key={it.label} className={it.soon ? "hidden md:block" : i > 2 && i < 5 ? "" : ""}>
                  <a
                    href={it.href}
                    target={it.external ? "_blank" : undefined}
                    rel={it.external ? "noreferrer" : undefined}
                    className={`block whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium tracking-tight transition-colors sm:px-3.5 sm:text-sm ${hover} ${
                      active === it.id && !it.external ? pillActive : ""
                    }`}
                  >
                    {it.label}
                  </a>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </motion.nav>
      <span className="sr-only">{SITE.whatsappLabel}</span>
    </div>
  );
}
