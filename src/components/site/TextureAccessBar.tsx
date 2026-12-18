import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { TEXTURAS_EXCLUSIVAS } from "@/data/catalog";
import { TEXTURES_PAGE_PATH } from "@/data/site";

const STRIP_TEXTURES = TEXTURAS_EXCLUSIVAS.slice(0, 8);

/** CTA fija de Texturas Exclusivas: ocupa el lugar del bloque promocional en la web principal. */
export function TextureAccessBar() {
  return (
    <aside className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] pb-[env(safe-area-inset-bottom)]" aria-label="Texturas Exclusivas">
      <div className="pointer-events-auto relative isolate flex h-[70px] w-full items-center justify-between gap-3 overflow-hidden border-t border-white/20 bg-[#090a08]/90 px-4 text-white shadow-[0_-12px_46px_rgba(0,0,0,0.48)] backdrop-blur-2xl sm:h-[78px] sm:px-8">
        <div aria-hidden="true" className="absolute inset-0 -z-20 overflow-hidden opacity-70">
          <div className="r4-tex-row h-full items-stretch" style={{ "--dur": "44s" } as CSSProperties}>
            {[...STRIP_TEXTURES, ...STRIP_TEXTURES].map((texture, index) => (
              <div key={`${texture.id}-${index}`} className="h-full w-[108px] shrink-0 border-r border-white/10 sm:w-[146px]">
                <img src={texture.src.replace("/texturas/", "/texturas-web/")} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/75 via-black/55 to-black/75" />
        <div className="relative z-10 mx-auto flex w-full max-w-[1400px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold tracking-[0.02em] sm:text-[16px]">Texturas Exclusivas</p>
          </div>
          <a href={TEXTURES_PAGE_PATH} target="_blank" rel="noreferrer" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#c5ff33]/80 bg-[#c5ff33] px-3.5 text-[11px] font-bold text-black shadow-[0_0_24px_rgba(197,255,51,0.18)] transition hover:bg-white hover:border-white active:scale-[0.98] sm:h-11 sm:gap-2 sm:px-5 sm:text-[13px]">
            Texturas personalizadas <ArrowUpRight className="size-3.5 sm:size-4" />
          </a>
        </div>
      </div>
    </aside>
  );
}
