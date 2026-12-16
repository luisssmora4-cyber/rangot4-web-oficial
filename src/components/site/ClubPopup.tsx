import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Mail, Phone, Sparkles, X } from "lucide-react";
import { StarButton } from "@/components/ui/star-button";
import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";
import { saveClubLeadToSheets } from "@/lib/sheetsApi";
import { asset } from "@/lib/utils";

const SESSION_KEY = "r4-club-popup-seen-v2";
const SUBSCRIBED_KEY = "r4-club-confirmed-v2";
const OPEN_EVENT = "r4:open-club";

function shouldSuppressClubPopup(): boolean {
  try {
    return localStorage.getItem(SUBSCRIBED_KEY) === "1" || sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function openClubPopup() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Ventana emergente "Club RangoT4" que aparece a los 4 segundos de entrar al sitio.
 *  Si la persona ya se suscribió, se guarda de forma permanente (localStorage + cookie) para no volver a aparecer. */
export function ClubPopup() {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== "undefined" ? window.innerWidth < 640 : false));
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const sync = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    const schedule = () => {
      if (document.visibilityState !== "visible" || shouldSuppressClubPopup()) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!shouldSuppressClubPopup()) setOpen(true);
      }, 4000);
    };
    const show = () => {
      setHint(null);
      setJoined(false);
      setOpen(true);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* sin almacenamiento */ }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    if (!cleanPhone && !cleanEmail) {
      setHint("Déjanos tu WhatsApp o tu correo (¡o ambos!) para activar tu acceso al Club.");
      return;
    }
    setHint(null);
    setSaving(true);
    const source: "mobile" | "desktop" = isMobile ? "mobile" : "desktop";
    const saved = await saveClubLeadToSheets({ phone: cleanPhone || null, email: cleanEmail || null, source });
    setSaving(false);
    if (!saved) {
      setHint("No pudimos guardar tu registro. Inténtalo de nuevo.");
      return;
    }
    try {
      localStorage.setItem(SUBSCRIBED_KEY, "1");
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch { /* el registro ya está guardado */ }
    setJoined(true);
    window.setTimeout(() => setOpen(false), 2600);
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          role="dialog"
          aria-modal="true"
          aria-label="Únete al Club RangoT4"
          onClick={dismiss}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-3.5 backdrop-blur-md sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92dvh] w-full max-w-[365px] overflow-y-auto rounded-[28px] border border-[#c5ff33]/35 bg-[#060706] text-white shadow-[0_30px_90px_rgba(0,0,0,0.85)] sm:max-w-[780px]"
          >
            {/* Video de fondo adaptativo: horizontal para PC, vertical para teléfono */}
            <div aria-hidden className="absolute inset-0 z-0 overflow-hidden">
              <video
                key={isMobile ? "club-mob" : "club-pc"}
                src={asset(isMobile ? "videos/club-mobile.mp4" : "videos/club-pc.mp4")}
                poster={asset(isMobile ? "videos/club-mobile-poster.webp" : "videos/club-pc-poster.webp")}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="h-full w-full object-cover"
              />
              {/* Capa negra con opacidad equilibrada para que se luzca el video y los textos sean 100% legibles */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(4,6,4,0.58) 0%, rgba(4,6,4,0.72) 55%, rgba(4,6,4,0.88) 100%)",
                }}
              />
            </div>

            {/* Botón cerrar pestaña */}
            <button
              type="button"
              onClick={dismiss}
              aria-label="Cerrar ventana del Club RangoT4"
              className="absolute right-3.5 top-3.5 z-20 grid size-9 place-items-center rounded-full border border-white/25 bg-black/55 text-white/85 backdrop-blur-md transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
            >
              <X className="size-4" />
            </button>

            {/* Contenido interactivo */}
            <div className="relative z-10 flex min-h-[470px] flex-col justify-between p-6 sm:min-h-[440px] sm:p-10">
              <div className="flex flex-col items-start">
                <svg
                  viewBox={`0 0 ${RANGOT4_LOGO_VIEWBOX[0]} ${RANGOT4_LOGO_VIEWBOX[1]}`}
                  className="h-6 w-auto fill-white sm:h-7"
                  aria-label="RangoT4"
                >
                  <path d={RANGOT4_LOGO_PATH} fillRule="evenodd" />
                </svg>

                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#c5ff33]/45 bg-[#c5ff33]/14 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#c5ff33] backdrop-blur-md">
                  <Sparkles className="size-3" /> Acceso VIP · Club RangoT4
                </span>

                <h2 className="mt-3 max-w-md text-[26px] font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-[36px]">
                  Únete al <span className="text-[#c5ff33]">Club RangoT4</span> y recibe lanzamientos primero.
                </h2>
                <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/80 sm:text-sm">
                  Lotes exclusivos, códigos VIP para nuevas texturas y beneficios especiales para tu equipo. Comparte tu
                  teléfono, tu correo o ambos.
                </p>
              </div>

              {joined ? (
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[#c5ff33]/50 bg-black/70 p-4 backdrop-blur-xl">
                  <CheckCircle2 className="size-6 shrink-0 text-[#c5ff33]" />
                  <div>
                    <p className="text-sm font-bold text-white">¡Bienvenido al Club RangoT4!</p>
                    <p className="text-xs text-white/75">
                      Tus datos quedaron registrados para recibir estrenos y beneficios exclusivos.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-2.5 sm:max-w-lg">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="relative block">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#c5ff33]/85" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="WhatsApp / Teléfono"
                        aria-label="Teléfono o WhatsApp"
                        className="h-11 w-full rounded-xl border border-white/20 bg-black/60 pl-10 pr-3.5 text-sm text-white placeholder:text-white/45 backdrop-blur-md focus:border-[#c5ff33] focus:outline-none"
                      />
                    </label>
                    <label className="relative block">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#c5ff33]/85" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Correo electrónico"
                        aria-label="Correo electrónico"
                        className="h-11 w-full rounded-xl border border-white/20 bg-black/60 pl-10 pr-3.5 text-sm text-white placeholder:text-white/45 backdrop-blur-md focus:border-[#c5ff33] focus:outline-none"
                      />
                    </label>
                  </div>

                  {hint && <p className="text-xs font-medium text-[#c5ff33]">{hint}</p>}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <StarButton
                      type="submit"
                      disabled={saving}
                      glowAura
                      lightColor="#c5ff33"
                      duration={2.2}
                      className="h-11 flex-1 px-6 text-sm font-bold sm:flex-initial"
                    >
                      {saving ? "Guardando registro…" : "Quiero unirme al Club"}
                    </StarButton>
                    <button
                      type="button"
                      onClick={dismiss}
                      className="text-xs font-medium text-white/65 transition hover:text-white"
                    >
                      Explorar ahora
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
