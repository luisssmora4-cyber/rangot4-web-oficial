import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mail, MessageCircle, Phone, X } from "lucide-react";
import { SITE, waLink } from "@/data/site";

const VIDEO_SOURCES = ["/videos/club-a.mp4", "/videos/club-b.mp4"];
type VideoInfo = { src: string; width: number; height: number };

export function ClubPopup() {
  const [open, setOpen] = useState(false);
  const [videos, setVideos] = useState<VideoInfo[]>([]);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (sessionStorage.getItem("r4-club-popup-seen")) return;
    } catch {
      // Si el navegador bloquea el almacenamiento, se muestra una vez en esta visita.
    }
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem("r4-club-popup-seen", "1");
      } catch {
        // La ventana sigue disponible aunque no pueda recordarse entre pantallas.
      }
      setOpen(true);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    Promise.all(
      VIDEO_SOURCES.map(
        (src) =>
          new Promise<VideoInfo>((resolve) => {
            const video = document.createElement("video");
            const timeout = window.setTimeout(() => resolve({ src, width: 0, height: 0 }), 8000);
            video.preload = "metadata";
            video.onloadedmetadata = () => {
              window.clearTimeout(timeout);
              resolve({ src, width: video.videoWidth, height: video.videoHeight });
              video.removeAttribute("src");
              video.load();
            };
            video.onerror = () => {
              window.clearTimeout(timeout);
              resolve({ src, width: 0, height: 0 });
            };
            video.src = src;
          }),
      ),
    ).then((items) => {
      if (active) setVideos(items);
    });
    return () => {
      active = false;
    };
  }, [open]);

  const isMobile = typeof window !== "undefined" && window.matchMedia("(max-width: 700px)").matches;
  const preferred = videos.find((video) => video.width && (isMobile ? video.height > video.width : video.width >= video.height));
  const fallback = isMobile ? videos[1] : videos[0];
  const videoSrc = preferred?.src ?? fallback?.src ?? VIDEO_SOURCES[isMobile ? 1 : 0];

  const close = () => setOpen(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() && !phone.trim()) {
      close();
      return;
    }
    if (!consent) {
      setError("Autoriza el contacto para compartir tus datos por WhatsApp.");
      return;
    }
    const message = [
      "Hola RangoT4, quiero unirme al club.",
      email.trim() ? `Mi correo: ${email.trim()}` : "",
      phone.trim() ? `Mi teléfono: ${phone.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    window.open(waLink(message), "_blank", "noopener,noreferrer");
    close();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Club RangoT4"
          onMouseDown={(event) => event.target === event.currentTarget && close()}
          onKeyDown={(event) => event.key === "Escape" && close()}
        >
          <motion.div
            className="relative w-full max-w-[860px] overflow-hidden rounded-[26px] border border-[#c5ff33]/30 bg-[#080908]/95 shadow-[0_30px_120px_rgba(0,0,0,0.72)]"
            initial={{ y: 22, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 14, scale: 0.98, opacity: 0 }}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar ventana"
              className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full border border-white/25 bg-black/65 text-white transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
            >
              <X className="size-4" />
            </button>

            <video
              key={videoSrc}
              src={videoSrc}
              className={`w-full bg-black ${isMobile ? "max-h-[42svh] object-contain" : "max-h-[52svh] object-cover"}`}
              autoPlay
              muted
              loop
              playsInline
              preload="none"
              aria-label="Video del club RangoT4"
            />

            <div className="grid gap-5 p-5 sm:grid-cols-[1fr_0.85fr] sm:p-7">
              <div className="self-center">
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#c5ff33]">RangoT4 · Hecho en Venezuela</span>
                <h2 className="mt-2 text-[clamp(1.45rem,3vw,2rem)] font-bold leading-tight text-white">Únete al club RangoT4</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-white/65">
                  Recibe novedades, lanzamientos y contenido de nuestros proyectos.
                </p>
                <a
                  href={waLink("Hola RangoT4, quiero conocer las novedades del club.")}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-full border border-[#c5ff33]/50 px-4 text-xs font-semibold text-[#c5ff33] transition hover:bg-[#c5ff33]/10"
                >
                  <MessageCircle className="size-4" /> WhatsApp {SITE.whatsappLabel}
                </a>
              </div>

              <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-sm font-semibold text-white">Déjanos un contacto (opcional)</p>
                <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3">
                  <Mail className="size-3.5 text-white/45" />
                  <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="Correo electrónico" className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/35" />
                </label>
                <label className="mt-2 flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3">
                  <Phone className="size-3.5 text-white/45" />
                  <input value={phone} onChange={(event) => setPhone(event.target.value)} type="tel" placeholder="Teléfono" className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/35" />
                </label>
                {(email.trim() || phone.trim()) && (
                  <label className="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-white/55">
                    <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 accent-[#c5ff33]" />
                    Acepto compartir estos datos con RangoT4 por WhatsApp para que me contacten.
                  </label>
                )}
                {error && <p className="mt-2 text-[10px] font-medium text-[#c5ff33]">{error}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#c5ff33] px-4 text-xs font-bold text-black transition hover:bg-[#b2f52b]">
                    <MessageCircle className="size-3.5" /> {email.trim() || phone.trim() ? "Enviar por WhatsApp" : "Listo"}
                  </button>
                  <button type="button" onClick={close} className="h-10 rounded-full px-3 text-xs font-medium text-white/60 transition hover:text-white">Seguir navegando</button>
                </div>
                <p className="mt-2 text-[9px] leading-relaxed text-white/35">El sitio no guarda tus datos. Solo se comparten si marcas tu autorización y abres WhatsApp.</p>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
