import { ArrowUp, MessageCircle } from "lucide-react";
import HalftoneWordmarkFooter from "@/components/ui/halftone-wordmark-footer";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { GlowButton } from "@/components/ui/glow-button";
import { openClubPopup } from "@/components/site/ClubPopup";
import { Typed, mdSegs } from "@/components/site/Typed";
import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";
import { SITE, waBigOrderLink, waLink } from "@/data/site";
import { useInView, useVisible } from "@/hooks/useInView";

const NEON: [string, string] = ["#c5ff33", "#39ff14"];

/** 9 · Última página / Footer: CTA principal + columnas editoriales + recordatorio directo WhatsApp pedidos grandes
 *  + logo gigante RangoT4 con efecto halftone-wordmark-footer en verde fluorescente (#c5ff33). */
export function Footer() {
  const [ref, seen] = useInView<HTMLDivElement>(0.15);
  const visible = useVisible(ref);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div ref={ref} id="contacto" data-tone="dark" className="relative z-10 w-full bg-black text-white">
      <HalftoneWordmarkFooter
        wordmark="RANGOT4"
        logoSvg={{ viewBox: RANGOT4_LOGO_VIEWBOX, path: RANGOT4_LOGO_PATH, widthRatio: 0.96 }}
        palette={{ background: "#000000", ink: "#c5ff33", warm: "#ffffff" }}
        dotGap={6}
        radius={92}
        crop={0.12}
        grain={0.38}
        height="auto"
        className="min-h-[500px] sm:min-h-[720px]"
      >
        <div className="mx-auto flex w-full max-w-[1380px] flex-col px-5 pb-28 pt-12 sm:px-10 sm:pb-64 sm:pt-28 lg:pb-80">
          {/* Bloque superior: Título escrito + Botones Comprar / Volver arriba */}
          <div className="flex flex-col items-center justify-between gap-4 pb-7 text-center sm:gap-6 sm:pb-10 md:flex-row md:text-left">
            <Typed
              as="h2"
              start={seen}
              speed={16}
              segments={mdSegs("**Tu próximo proyecto** empieza **aquí.**")}
              boldClass="font-bold text-white"
              lightClass="font-normal text-white/75"
              className="text-[clamp(1.7rem,3.6vw,3.15rem)] leading-[1.06] tracking-[-0.03em]"
            />

            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <div className="grid size-11 place-items-center rounded-full border border-white/15 bg-black/70 backdrop-blur sm:size-12">
                <ThinkingOrb state="working" size={32} theme="dark" color="#c5ff33" paused={!visible} />
              </div>
              <GlowButton
                colors={NEON}
                onClick={() => scrollTo("modelos")}
                className="text-[14.5px] font-semibold sm:text-[15px]"
              >
                Comprar ahora
              </GlowButton>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-black/60 px-4 text-xs font-semibold text-white/85 backdrop-blur transition hover:border-[#c5ff33]/70 hover:text-[#c5ff33] sm:h-12 sm:px-5"
              >
                <ArrowUp className="size-3.5" />
                <span>Volver a ver</span>
              </button>
            </div>
          </div>

          {/* 3 Columnas editoriales + Recordatorio directo WhatsApp para cotizaciones grandes */}
          <div className="grid grid-cols-1 gap-6 border-t border-white/12 pt-6 text-sm sm:grid-cols-3 sm:gap-8 sm:pt-8">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/40">Explorar</h3>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13.5px] text-white/75">
                {[
                  ["Home", "home"],
                  ["Sobre nosotros", "nosotros"],
                  ["Lo nuevo", "nuevo"],
                  ["Modelos", "modelos"],
                  ["Texturas", "texturas"],
                  ["Pedido", "cleo"],
                  ["Clientes", "clientes"],
                ].map(([lbl, id]) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => scrollTo(id)}
                      className="transition hover:text-[#c5ff33]"
                    >
                      {lbl}
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={openClubPopup} className="transition hover:text-[#c5ff33]">
                    Club RangoT4
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/40">
                Contacto y Cotizaciones Grandes
              </h3>
              <ul className="mt-3 space-y-2 text-[13.5px] text-white/75">
                <li>
                  <a
                    href={waLink("Hola RangoT4, quiero iniciar un proyecto con ustedes.")}
                    target="_blank"
                    rel="noreferrer"
                    className="transition hover:text-[#c5ff33]"
                  >
                    WhatsApp {SITE.whatsappLabel}
                  </a>
                </li>
                <li>
                  <span className="text-white/75">Instagram {SITE.instagram}</span>
                </li>
                <li className="text-white/55">Hecho 100% en Venezuela</li>
              </ul>
              <a
                href={waBigOrderLink("Te escribo desde el cierre de rangot4.com.")}
                target="_blank"
                rel="noreferrer"
                className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-[#c5ff33]/55 bg-[#c5ff33]/12 px-4 py-2 text-xs font-semibold text-[#c5ff33] backdrop-blur transition hover:bg-[#c5ff33] hover:text-black"
              >
                <MessageCircle className="size-3.5" />
                <span>¿Pedido grande? Cotiza directo por WhatsApp →</span>
              </a>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/40">Acceso privado</h3>
              <p className="mt-3 text-[13.5px] text-white/70">Bóveda de texturas exclusivas para clientes</p>
              <button
                type="button"
                onClick={() => scrollTo("texturas")}
                className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-[#c5ff33]/45 bg-[#c5ff33]/10 px-4 py-2 text-xs font-semibold text-[#c5ff33] backdrop-blur transition hover:bg-[#c5ff33] hover:text-black"
              >
                Ingresar código →
              </button>
            </div>
          </div>
        </div>
      </HalftoneWordmarkFooter>
    </div>
  );
}
