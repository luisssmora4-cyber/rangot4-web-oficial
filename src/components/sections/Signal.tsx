import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Palette, RotateCcw, Share2, X } from "lucide-react";
import { ShaderBackground } from "@/components/ui/hero-background";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { GlowButton } from "@/components/ui/glow-button";
import { Typed, chunkPhrase, mdSegs } from "@/components/site/Typed";
import { SENALES } from "@/data/quotes";
import { renderRecap } from "@/lib/recap";
import { useInView } from "@/hooks/useInView";

type Phase = "idle" | "searching" | "typing" | "done";
const NEON: [string, string] = ["#c5ff33", "#39ff14"];
const KEY = "r4-ultima-senal";

function pickPhrase(avoid?: string) {
  let last = avoid ?? "";
  try {
    last = last || localStorage.getItem(KEY) || "";
  } catch {
    /* sin almacenamiento */
  }
  const pool = SENALES.filter((s) => s !== last);
  const p = pool[Math.floor(Math.random() * pool.length)];
  try {
    localStorage.setItem(KEY, p);
  } catch {
    /* sin almacenamiento */
  }
  return p;
}

// Primera visita: la frase del diseño de referencia con sus negritas exactas
const REF_PHRASE = SENALES[0];
const REF_MD = "**La gloria** está en quien ve **al que no puede y lo ayuda** a convertirse **en mejor.**";

/** 2 · Interfaz de mensaje motivacional */
export function Signal() {
  const [ref, seen] = useInView<HTMLElement>(0.3);
  const [phase, setPhase] = useState<Phase>("idle");
  const [initial] = useState(() => {
    try {
      const prev = localStorage.getItem(KEY);
      if (!prev) {
        localStorage.setItem(KEY, REF_PHRASE);
        return { phrase: REF_PHRASE, isRef: true };
      }
      return { phrase: pickPhrase(prev), isRef: false };
    } catch {
      return { phrase: REF_PHRASE, isRef: true };
    }
  });
  const [phrase, setPhrase] = useState(initial.phrase);
  const [first, setFirst] = useState(initial.isRef);
  const [recap, setRecap] = useState<{ url: string; blob: Blob; style: number } | null>(null);
  const [styleIndex, setStyleIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  const run = useCallback(() => {
    setPhase("searching");
    window.setTimeout(() => setPhase("typing"), 2100);
  }, []);

  useEffect(() => {
    if (seen && phase === "idle") run();
  }, [seen, phase, run]);

  const again = () => {
    setFirst(false);
    setPhrase(pickPhrase(phrase));
    run();
  };

  const makeRecap = async (nextStyle = styleIndex) => {
    setBusy(true);
    try {
      const blob = await renderRecap(phrase, first ? mdSegs(REF_MD) : undefined, nextStyle);
      if (recap) URL.revokeObjectURL(recap.url);
      setStyleIndex(nextStyle);
      setRecap({ blob, url: URL.createObjectURL(blob), style: nextStyle });
    } finally {
      setBusy(false);
    }
  };

  const nextRecapStyle = () => void makeRecap((styleIndex + 1) % 9);

  const closeRecap = () => {
    if (recap) URL.revokeObjectURL(recap.url);
    setRecap(null);
  };

  const file = () => new File([recap!.blob], "rangot4-senal.png", { type: "image/png" });
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator && recap && navigator.canShare?.({ files: [file()] });

  const segs = first ? mdSegs(REF_MD) : chunkPhrase(phrase);
  const searching = phase === "searching";
  const found = phase === "typing" || phase === "done";

  return (
    <section
      ref={ref}
      id="senal"
      data-tone="dark"
      aria-label="Mensaje del día"
      className="relative z-10 flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-black"
    >
      <ShaderBackground className="absolute inset-0 h-full w-full" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 70% 55% at 50% 50%, rgba(0,0,0,0.62), rgba(0,0,0,0) 75%)" }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-6 py-28 text-center">
        <div className="relative flex min-h-[9.5rem] w-full items-center justify-center sm:min-h-[12rem]">
          <AnimatePresence mode="wait">
            {searching && (
              <motion.div
                key="s"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.4 }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-5"
                role="status"
              >
                <ThinkingOrb state="searching" size={64} theme="dark" color="#c5ff33" />
                <span className="text-lg font-medium tracking-tight text-white/90 sm:text-xl">Buscando señal de ayuda</span>
              </motion.div>
            )}
          </AnimatePresence>
          {found && (
            <Typed
              key={first ? "ref" : phrase}
              segments={segs}
              as="h2"
              start
              speed={22}
              boldClass="font-bold text-white"
              lightClass="font-normal text-white/65"
              className="w-full text-balance text-[clamp(1.75rem,4.6vw,3.75rem)] leading-[1.1] tracking-[-0.025em]"
              onDone={() => setPhase("done")}
            />
          )}
        </div>

        {/* Fila unificada: Señal encontrada al lado de Obtén tu recap */}
        <div className="mt-10 flex min-h-[3.75rem] flex-wrap items-center justify-center gap-3">
          <AnimatePresence>
            {found && (
              <motion.div
                key="found-pill"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="flex h-12 items-center gap-2.5 rounded-full border border-white/15 bg-black/55 pl-2.5 pr-5 text-left backdrop-blur-md"
              >
                <ThinkingOrb state={phase === "done" ? "working" : "searching"} size={32} theme="dark" color="#c5ff33" paused={phase === "done"} />
                <span className="leading-tight">
                  <span className="block text-[12.5px] font-semibold text-white">Señal encontrada</span>
                  <span className="block text-[10.5px] text-white/55">Mensaje de hoy · RangoT4</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {phase === "done" && (
              <motion.div
                key="recap-actions"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="flex items-center gap-2.5"
              >
                <GlowButton colors={NEON} onClick={() => void makeRecap()} disabled={busy} className="text-[15px] font-medium">
                  {busy ? "Creando…" : "Obtén tu recap"}
                </GlowButton>
                <button
                  type="button"
                  onClick={again}
                  aria-label="Buscar otra señal"
                  title="Buscar otra señal"
                  className="grid size-11 place-items-center rounded-full border border-white/20 bg-black/45 text-white/80 backdrop-blur transition hover:border-[#c5ff33]/70 hover:text-[#c5ff33]"
                >
                  <RotateCcw className="size-[18px]" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {createPortal(
      <AnimatePresence>
        {recap && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Tu recap"
            onClick={closeRecap}
          >
            <motion.div
              initial={{ scale: 0.94, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-full flex-col items-center gap-4"
            >
              <img src={recap.url} alt="Recap vertical con tu frase" className="max-h-[72svh] w-auto rounded-2xl border border-white/10 shadow-2xl" />
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={nextRecapStyle}
                  disabled={busy}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#c5ff33]/55 px-5 text-[14px] font-semibold text-[#c5ff33] transition hover:bg-[#c5ff33]/10 disabled:opacity-50"
                >
                  <Palette className="size-4" /> {busy ? "Creando…" : `Otro diseño · ${recap.style + 1}/9`}
                </button>
                <a
                  href={recap.url}
                  download="rangot4-senal.png"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#c5ff33] px-5 text-[15px] font-semibold text-black transition hover:brightness-95"
                >
                  <Download className="size-4" /> Descargar PNG
                </a>
                {canShare && (
                  <button
                    type="button"
                    onClick={() => navigator.share({ files: [file()], title: "RangoT4" }).catch(() => {})}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-5 text-[15px] font-medium text-white transition hover:bg-white/10"
                  >
                    <Share2 className="size-4" /> Compartir
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeRecap}
                  aria-label="Cerrar"
                  className="grid size-11 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>
              <p className="text-xs text-white/50">Formato vertical 1080×1920 · listo para estados de WhatsApp e Instagram</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
        document.body,
      )}
    </section>
  );
}
