import { SITE, waLink } from "@/data/site";

/** Cierre. También es el destino honesto de «Texturas» y «Servicios», que llegan en la próxima entrega. */
export function Footer() {
  return (
    <footer id="proximamente" data-tone="dark" className="relative z-10 w-full bg-[#050505] px-6 py-20 text-center">
      <p className="text-[11px] uppercase tracking-[0.3em] text-white/40">Próximamente</p>
      <p className="mx-auto mt-4 max-w-xl text-balance text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        Más secciones en camino: <span className="text-[#c5ff33]">modelos existentes, IA de tallas, texturas y clientes.</span>
      </p>
      <a
        id="contacto"
        href={waLink("Hola RangoT4, quiero información.")}
        target="_blank"
        rel="noreferrer"
        className="mt-8 inline-flex h-11 items-center rounded-full bg-[#c5ff33] px-6 text-[15px] font-semibold text-black transition hover:brightness-95"
      >
        Escríbenos por WhatsApp · {SITE.whatsappLabel}
      </a>
      <p className="mt-10 text-xs text-white/35">© {new Date().getFullYear()} RangoT4 · Confección textil personalizada · 100% hecha en Venezuela</p>
    </footer>
  );
}
