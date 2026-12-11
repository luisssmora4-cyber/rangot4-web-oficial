import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CatalogProduct } from "@/data/catalog";

type GenderModel = "man" | "woman";

function GenderGlyph({ type }: { type: GenderModel }) {
  return (
    <span aria-hidden="true" className="text-[19px] font-medium leading-none">
      {type === "man" ? "♂" : "♀"}
    </span>
  );
}

export function JacketTryOn({ product }: { product: CatalogProduct }) {
  const [gender, setGender] = useState<GenderModel>("man");
  const [angle, setAngle] = useState(0);
  const turn = (step: number) => setAngle((value) => Math.max(-1, Math.min(1, value + step)));
  const transform = `perspective(900px) rotateY(${angle * 14}deg)`;
  const modelImage = gender === "man" ? "/assets/photos/modelo_hombre_referencia.jpg" : "/assets/photos/modelo_mujer_referencia.jpg";

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <section className="overflow-hidden rounded-2xl border border-white/12 bg-black/35">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">Modelo guía</span>
          <div className="flex items-center gap-1">
            {(["man", "woman"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setGender(type)}
                aria-label={type === "man" ? "Ver modelo masculino" : "Ver modelo femenino"}
                aria-pressed={gender === type}
                className={`grid size-8 place-items-center rounded-full border transition ${gender === type ? "border-[#c5ff33] bg-[#c5ff33] text-black" : "border-white/15 text-white/70 hover:border-white/35"}`}
              >
                <GenderGlyph type={type} />
              </button>
            ))}
          </div>
        </div>
        <div className="relative mx-auto aspect-[4/5] max-h-[310px] overflow-hidden bg-[#17191b] md:max-h-[340px]">
          <img
            key={modelImage}
            src={modelImage}
            alt="Modelo de referencia con cortaviento"
            className="h-full w-full object-cover object-top transition-transform duration-300"
            style={{ transform }}
          />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/85 to-transparent px-3 pb-3 pt-10">
            <button type="button" onClick={() => turn(-1)} disabled={angle <= -1} aria-label="Girar modelo hacia la izquierda" className="grid size-8 place-items-center rounded-full border border-white/25 bg-black/55 text-white transition hover:border-[#c5ff33] hover:text-[#c5ff33] disabled:opacity-30"><ChevronLeft className="size-4" /></button>
            <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/65">Vista lateral suave</span>
            <button type="button" onClick={() => turn(1)} disabled={angle >= 1} aria-label="Girar modelo hacia la derecha" className="grid size-8 place-items-center rounded-full border border-white/25 bg-black/55 text-white transition hover:border-[#c5ff33] hover:text-[#c5ff33] disabled:opacity-30"><ChevronRight className="size-4" /></button>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/12 bg-black/35">
        <div className="border-b border-white/10 px-3 py-2.5">
          <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">Diseño que estás preparando</span>
          <span className="mt-0.5 block truncate text-xs font-semibold text-[#c5ff33]">{product.code} · {product.name}</span>
        </div>
        <div className="relative mx-auto aspect-[4/5] max-h-[310px] overflow-hidden bg-[#e7e8eb] md:max-h-[340px]">
          {product.frontImage ? (
            <img src={product.frontImage} alt={`Vista del cortaviento ${product.name}`} className="h-full w-full object-contain p-2 transition-transform duration-300" style={{ transform }} />
          ) : (
            <div className="grid h-full place-items-center p-8 text-center text-xs text-neutral-500">Vista de prenda disponible al confirmar el modelo</div>
          )}
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-1.5 rounded-full border border-black/10 bg-white/80 px-2 py-1 text-[9px] font-medium text-neutral-700 backdrop-blur">
            <span className="size-1.5 rounded-full bg-[#8cc400]" /> La personalización exacta aparece en la maqueta inferior
          </div>
        </div>
      </section>
    </div>
  );
}
