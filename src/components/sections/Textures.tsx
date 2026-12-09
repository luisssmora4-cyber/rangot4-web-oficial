import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Lock, Sparkles, X } from "lucide-react";
import { PadlockOtp } from "@/components/ui/padlock-otp";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { GlowButton } from "@/components/ui/glow-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { useCart } from "@/context/CartContext";
import { waLink } from "@/data/site";
import { asset } from "@/lib/utils";
import { useInView, useVisible } from "@/hooks/useInView";

const TEXTURAS = Array.from({ length: 15 }, (_, i) => ({
  id: `TX-${String(i + 1).padStart(2, "0")}`,
  name: `Textura Exclusiva #${String(i + 1).padStart(2, "0")}`,
  src: asset(`images/texturas/tex_${String(i + 1).padStart(2, "0")}.webp`),
}));

const VALID_CODES = new Set(["202704", "123456", "000000", "202727"]);
const NEON: [string, string] = ["#c5ff33", "#39ff14"];

/** 6 · Texturas Exclusivas: muro inclinado estilo Netflix con las 15 texturas reales de Drive
 *  y candado interactivo padlock-otp (solo el candado), con desbloqueo real de bóveda. */
export function Textures() {
  const [ref, seen] = useInView<HTMLElement>(0.18);
  const visible = useVisible(ref);
  const { selectedTexture, setSelectedTexture } = useCart();
  const [code, setCode] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [preview, setPreview] = useState<(typeof TEXTURAS)[number] | null>(null);

  const chooseTexture = (t: (typeof TEXTURAS)[number]) => {
    setSelectedTexture(t.name);
    setPreview(null);
    document.getElementById("cleo")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      ref={ref}
      id="texturas"
      data-tone="dark"
      aria-label="Texturas Exclusivas"
      className="relative z-10 flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[#050507] px-4 py-24 text-white sm:px-8"
    >
      {/* Muro inclinado estilo Netflix con las 15 texturas reales de la carpeta de Drive */}
      <div
        aria-hidden={!unlocked}
        className={`pointer-events-none absolute inset-[-8%] grid grid-cols-3 gap-3.5 transform-gpu transition-all duration-700 sm:grid-cols-5 sm:gap-5 ${
          unlocked ? "scale-100 rotate-0 opacity-20 blur-[2px]" : "scale-105 -rotate-3 opacity-65 blur-[5px]"
        }`}
      >
        {TEXTURAS.map((t) => (
          <div
            key={t.id}
            className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 shadow-2xl"
          >
            <img src={t.src} alt="" loading="lazy" className="h-full w-full object-cover" />
          </div>
        ))}
      </div>

      {/* Velo oscuro degradado para contraste editorial */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: unlocked
            ? "radial-gradient(ellipse 90% 80% at 50% 50%, rgba(5,5,7,0.82), rgba(5,5,7,0.96) 80%)"
            : "radial-gradient(ellipse 68% 68% at 50% 50%, rgba(5,5,7,0.48), rgba(5,5,7,0.88) 78%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center">
        {!unlocked ? (
          <>
            <div className="mb-2 text-center">
              <Typed
                as="h2"
                start={seen}
                speed={16}
                segments={mdSegs("**Texturas** **Exclusivas**")}
                boldClass="font-bold text-white"
                lightClass="font-normal text-white/75"
                className="sr-only"
              />
            </div>

            {/* Solo el candado interactivo ymolliks_cb511ece/padlock-otp */}
            <PadlockOtp
              value={code}
              onValueChange={setCode}
              onVerify={(c) => VALID_CODES.has(c)}
              onOpen={() => window.setTimeout(() => setUnlocked(true), 650)}
              onResend={() => {
                window.open(waLink("Hola RangoT4, solicito un código de acceso para la bóveda de Texturas Exclusivas."), "_blank", "noopener");
              }}
              metal="#d4a843"
              copy={{
                title: "Texturas Exclusivas",
                description: "Introduce tu código",
                openTitle: "Bóveda desbloqueada",
                openDescription: "Acceso concedido a las 15 texturas.",
                expires: "Código activo",
                expired: "Solicita un nuevo código",
                checking: "Verificando…",
                wrong: "Código incorrecto. Intenta de nuevo.",
                accepted: "Acceso verificado",
                resend: "Solicitar código",
              }}
              className="mx-auto"
            />

            {/* Botón inferior estilo PDF pág. 6 */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <div className="grid size-12 place-items-center rounded-full border border-white/15 bg-black/60 backdrop-blur-md">
                <ThinkingOrb state="working" size={32} theme="dark" color="#c5ff33" paused={!visible} />
              </div>
              <GlowButton
                colors={NEON}
                onClick={() =>
                  window.open(waLink("Hola RangoT4, quiero el código de acceso a las Texturas Exclusivas."), "_blank", "noopener")
                }
                className="text-[14.5px] font-semibold"
              >
                Solicitar código VIP
              </GlowButton>
            </div>
            <p className="mt-3 text-center text-[11.5px] text-white/45">
              Jala el arco del candado o ingresa tu clave privada (demo: <span className="font-mono text-[#c5ff33]/85">202704</span>)
            </p>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="w-full"
          >
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c5ff33]/40 bg-[#c5ff33]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5ff33]">
                  <Sparkles className="size-3" /> Bóveda desbloqueada · 15 texturas
                </span>
                <Typed
                  as="h2"
                  start
                  speed={9}
                  segments={mdSegs("**Texturas** **Exclusivas** RangoT4.")}
                  boldClass="font-bold text-white"
                  lightClass="font-normal text-white/75"
                  className="mt-2 text-[clamp(1.75rem,3vw,2.75rem)] leading-tight tracking-[-0.03em]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setUnlocked(false);
                  setCode("");
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-medium text-white/80 backdrop-blur transition hover:border-white/35 hover:text-white"
              >
                <Lock className="size-3.5" /> Bloquear bóveda
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
              {TEXTURAS.map((t) => {
                const active = selectedTexture === t.name;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPreview(t)}
                    className={`group relative aspect-[4/5] overflow-hidden rounded-2xl border text-left transition duration-300 hover:-translate-y-1 ${
                      active ? "border-[#c5ff33] ring-2 ring-[#c5ff33]/40" : "border-white/15 hover:border-white/40"
                    }`}
                  >
                    <img
                      src={t.src}
                      alt={t.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2.5">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#c5ff33]">{t.id}</span>
                      <span className="block truncate text-xs font-semibold text-white">{t.name}</span>
                    </div>
                    {active && (
                      <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-[#c5ff33] text-black shadow-lg">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Modal de vista ampliada de textura */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreview(null)}
            className="fixed inset-0 z-[75] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 14 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#101114] shadow-2xl"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden">
                <img src={preview.src} alt={preview.name} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  aria-label="Cerrar"
                  className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/65 text-white backdrop-blur hover:bg-black"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 p-4">
                <div>
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#c5ff33]">{preview.id}</span>
                  <h3 className="text-base font-bold text-white">{preview.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => chooseTexture(preview)}
                  className="rounded-full bg-[#c5ff33] px-4 py-2 text-xs font-bold text-black transition hover:brightness-95"
                >
                  Usar en mi pedido →
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
