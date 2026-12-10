import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import SphereImageGrid, { type ImageData } from "@/components/ui/img-sphere";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { GlowButton } from "@/components/ui/glow-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { CLIENTES } from "@/data/site";
import { asset } from "@/lib/utils";
import { useInView, useVisible } from "@/hooks/useInView";

const NEON: [string, string] = ["#c5ff33", "#39ff14"];

/** 8 · Clientes: esfera 3D interactiva (tonyzebastian/img-sphere) con logos reales a todo color.
 *  Al tocar cualquier cliente se abre el modal de chaqueta confeccionada (en blanco, listo para fotos futuras).
 *  Los textos laterales se escriben al estilo Quiénes somos y se agrandan suavemente al pasar el cursor. */
export function ClientsSphere() {
  const [ref, seen] = useInView<HTMLElement>(0.18);
  const visible = useVisible(ref);
  const [size, setSize] = useState(640);

  useEffect(() => {
    const sync = () => {
      const w = window.innerWidth;
      if (w < 430) setSize(Math.min(360, w - 20));
      else if (w < 640) setSize(420);
      else if (w < 1024) setSize(520);
      else if (w < 1340) setSize(590);
      else setSize(660);
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  // 28 nodos en la esfera Fibonacci con todos los logos reales a todo color
  const images: ImageData[] = useMemo(() => {
    const extended = [...CLIENTES, ...CLIENTES.slice(0, 12)];
    return extended.map((c, idx) => ({
      id: `${c.name}-${idx}`,
      src: asset(`assets/logos/${c.file}`),
      alt: c.name,
      title: c.name,
      description: "Confección oficial RangoT4 · Fotografía de prenda personalizada próximamente.",
    }));
  }, []);

  return (
    <section
      ref={ref}
      id="clientes"
      data-tone="light"
      aria-label="Clientes RangoT4"
      className="relative z-10 flex min-h-[100svh] w-full items-center overflow-hidden bg-[#ececec] px-3 py-20 text-neutral-900 sm:px-8 sm:py-24"
    >
      <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-4">
        {/* Columna izquierda: título escrito + agranda al hover + CTA */}
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <div className="origin-center cursor-default transition-transform duration-300 ease-out hover:scale-[1.07] lg:origin-left">
            <Typed
              as="h2"
              start={seen}
              speed={15}
              segments={mdSegs("**En terreno** con quienes exigen **más.**")}
              boldClass="font-bold text-neutral-950"
              lightClass="font-normal text-neutral-700"
              className="max-w-xs text-[clamp(1.75rem,3vw,2.65rem)] leading-[1.08] tracking-[-0.03em]"
            />
          </div>

          <div className="mt-8 flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-full bg-neutral-950 shadow-md">
              <ThinkingOrb state="working" size={32} theme="dark" color="#c5ff33" paused={!visible} />
            </div>
            <GlowButton
              colors={NEON}
              onClick={() => document.getElementById("cleo")?.scrollIntoView({ behavior: "smooth" })}
              className="text-sm font-semibold"
            >
              Cotizar para mi equipo
            </GlowButton>
          </div>
        </div>

        {/* Centro: Esfera 3D interactiva protagonista con logos a todo color */}
        <div className="flex flex-col items-center justify-center">
          <SphereImageGrid
            images={images}
            variant="logo"
            containerSize={size}
            sphereRadius={Math.round(size * 0.435)}
            baseImageScale={0.215}
            hoverScale={1.25}
            autoRotate
            autoRotateSpeed={0.28}
            dragSensitivity={0.65}
            renderModal={(item, close) =>
              createPortal(
                <div
                  className="fixed inset-0 z-[85] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Proyecto ${item.title}`}
                  onClick={close}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md overflow-hidden rounded-[26px] border border-black/10 bg-white text-neutral-900 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-black/8 px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid size-11 place-items-center rounded-full border border-black/10 bg-white p-1.5 shadow-xs">
                          <img src={item.src} alt={item.alt} className="h-full w-full object-contain" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                            Cliente oficial RangoT4
                          </span>
                          <h3 className="text-base font-bold leading-tight text-neutral-950">{item.title}</h3>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={close}
                        aria-label="Cerrar"
                        className="grid size-8 place-items-center rounded-full text-neutral-500 transition hover:bg-black/6 hover:text-neutral-950"
                      >
                        <X className="size-4" />
                      </button>
                    </div>

                    {/* Espacio limpio en blanco listo para la foto real de la chaqueta confeccionada a este cliente */}
                    <div className="p-5">
                      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-white text-center">
                        <div className="size-16 rounded-full border border-neutral-100 bg-neutral-50/70 p-3 opacity-35">
                          <img src={item.src} alt="" className="h-full w-full object-contain" />
                        </div>
                        <p className="mt-3 text-xs font-semibold text-neutral-500">Chaqueta confeccionada · {item.title}</p>
                        <p className="mt-1 max-w-[230px] text-[11px] text-neutral-400">
                          Espacio listo para incorporar la fotografía oficial de entrega.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>,
                document.body,
              )
            }
          />
          <p className="mt-2 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-neutral-500">
            Arrastra la esfera · Toca un logo para ver su chaqueta
          </p>
        </div>

        {/* Columna derecha: texto escrito + agranda al hover */}
        <div className="flex flex-col items-center text-center lg:items-end lg:text-right">
          <div className="origin-center cursor-default transition-transform duration-300 ease-out hover:scale-[1.07] lg:origin-right">
            <Typed
              as="p"
              start={seen}
              speed={13}
              segments={mdSegs("**Instituciones, unidades y marcas** vestidas en **toda Venezuela.**")}
              boldClass="font-semibold text-neutral-950"
              lightClass="font-normal text-neutral-600"
              className="max-w-xs text-[clamp(1rem,1.45vw,1.3rem)] leading-snug tracking-[-0.015em]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
