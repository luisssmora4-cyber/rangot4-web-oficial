import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Lock, ShoppingCart, Sparkles } from "lucide-react";
import { PadlockOtp } from "@/components/ui/padlock-otp";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { GlowButton } from "@/components/ui/glow-button";
import { StarButton } from "@/components/ui/star-button";
import { Typed, mdSegs } from "@/components/site/Typed";
import { useCart } from "@/context/CartContext";
import { TEXTURAS_EXCLUSIVAS, type ExclusiveTextureProduct } from "@/data/catalog";
import { textureRequestLink } from "@/data/site";
import { issuePreviewCode, isPreviewCodeValid, readTextureAccess, redeemPreviewCode, spendTextureCredit, type TextureAccessKind } from "@/lib/texturePreviewAccess";
import { useInView, useVisible } from "@/hooks/useInView";

// Código privado de acceso para desbloquear la bóveda de Texturas Exclusivas

const NEON: [string, string] = ["#c5ff33", "#39ff14"];

// 3 filas con secuencias distintas de las 15 texturas para sensación abundante y sin repeticiones visibles juntas
const ROW_1 = [
  TEXTURAS_EXCLUSIVAS[0],
  TEXTURAS_EXCLUSIVAS[3],
  TEXTURAS_EXCLUSIVAS[6],
  TEXTURAS_EXCLUSIVAS[9],
  TEXTURAS_EXCLUSIVAS[12],
  TEXTURAS_EXCLUSIVAS[2],
  TEXTURAS_EXCLUSIVAS[7],
  TEXTURAS_EXCLUSIVAS[11],
];
const ROW_2 = [
  TEXTURAS_EXCLUSIVAS[1],
  TEXTURAS_EXCLUSIVAS[4],
  TEXTURAS_EXCLUSIVAS[8],
  TEXTURAS_EXCLUSIVAS[13],
  TEXTURAS_EXCLUSIVAS[5],
  TEXTURAS_EXCLUSIVAS[10],
  TEXTURAS_EXCLUSIVAS[14],
  TEXTURAS_EXCLUSIVAS[3],
];
const ROW_3 = [
  TEXTURAS_EXCLUSIVAS[14],
  TEXTURAS_EXCLUSIVAS[11],
  TEXTURAS_EXCLUSIVAS[7],
  TEXTURAS_EXCLUSIVAS[2],
  TEXTURAS_EXCLUSIVAS[12],
  TEXTURAS_EXCLUSIVAS[8],
  TEXTURAS_EXCLUSIVAS[4],
  TEXTURAS_EXCLUSIVAS[0],
];

interface TextureCardProps {
  texture: ExclusiveTextureProduct;
  open: boolean;
  isSelected: boolean;
  canAdd: boolean;
  onAdd: () => number | null;
  onOpen: () => void;
  onClose: () => void;
}

/** Tarjeta de Textura Exclusiva:
 *  - En reposo muestra la textura limpia sin ruido visual.
 *  - Al subir el cursor (PC) o presionar (móvil) revela únicamente: código, nombre, paleta de colores y Cargar al carrito. */
function TextureCatalogCard({ texture, open, isSelected, canAdd, onAdd, onOpen, onClose }: TextureCardProps) {
  const { addItem } = useCart();
  const [addedHint, setAddedHint] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if(!canAdd) return;
    const price=onAdd();
    if(price===null) return;
    addItem(
      {
        code: texture.code,
        name: texture.name,
        image: texture.src,
        size: "Textura VIP",
        qty: 1,
        price,
        isTexture: true,
      },
      true,
    );
    setAddedHint(true);
    window.setTimeout(() => setAddedHint(false), 1200);
  };

  const handleMouseEnter = () => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      onOpen();
    }
  };

  const handleMouseLeave = () => {
    if (open && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      onClose();
    }
  };

  return (
    <article
      onClick={(e) => {
        e.stopPropagation();
        if (open) onClose();
        else onOpen();
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative aspect-[3/4] w-full overflow-hidden rounded-[20px] sm:rounded-[24px] border bg-neutral-900 select-none transition duration-300 cursor-pointer ${
        isSelected
          ? "border-[#c5ff33] ring-2 ring-[#c5ff33]/40 shadow-[0_14px_38px_rgba(197,255,51,0.18)]"
          : "border-white/15 hover:border-white/35 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      }`}
    >
      <img
        src={texture.src.replace("/texturas/","/texturas-web/")}
        srcSet={texture.id==="tx-02" ? undefined : `${texture.src.replace("/texturas/","/texturas-web/")} 1920w, ${texture.src} 4320w`}
        sizes="(min-width: 1024px) 400px, 50vw"
        alt={texture.name}
        loading="lazy"
        draggable={false}
        className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "scale-106 brightness-65" : "group-hover:scale-105"
        }`}
      />

      {!canAdd && !isSelected && !open && <span className="absolute left-2 top-2 z-20 grid size-7 place-items-center rounded-full bg-black/65 text-white/80"><Lock className="size-3.5"/></span>}
      {isSelected && !open && (
        <span className="absolute right-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-[#c5ff33] px-2.5 py-0.5 text-[10px] font-bold text-black shadow">
          <Check className="size-3" strokeWidth={3} /> Elegida
        </span>
      )}

      {/* Capa revelada SOLO al subir el cursor o presionar: código, nombre, paleta de colores y Cargar al carrito */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            "linear-gradient(to top, rgba(7,7,9,0.98) 0%, rgba(7,7,9,0.92) 56%, rgba(7,7,9,0.65) 82%, rgba(7,7,9,0.25) 100%)",
        }}
        className={`absolute inset-0 z-10 flex flex-col justify-end p-3 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-4 ${
          open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#c5ff33] sm:text-[11px]">
            {texture.code}
          </span>

        </div>

        <h3 className="mt-1 text-[15px] font-bold leading-tight text-white sm:text-[19px]">{texture.name}</h3>

        {/* Paleta de colores oficial de la textura */}
        <div className="mt-2.5">
          <span className="block text-[9.5px] font-semibold uppercase tracking-[0.14em] text-white/55">
            Paleta de colores
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {texture.basePalette.map((sw) => (
              <span
                key={sw.name}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-white/90"
              >
                <i className="size-2.5 rounded-full border border-white/30" style={{ backgroundColor: sw.hex }} />
                <span>{sw.name}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Botón Agregar al carrito */}
        <StarButton
          onClick={handleAdd}
          disabled={!canAdd || isSelected}
          lightColor="#c5ff33"
          duration={2.2}
          className="mt-3.5 h-9 w-full px-3 text-[11.5px] font-bold sm:h-10 sm:text-xs"
        >
          <ShoppingCart className="size-3.5 text-[#c5ff33]" />
          <span>{isSelected || addedHint ? "Cargada al carrito" : canAdd ? "Cargar al carrito" : "Requiere otra selección"}</span>
        </StarButton>
      </div>
    </article>
  );
}

/** 6 · Texturas Exclusivas:
 *  - Afuera (bloqueado): fotografías mucho más grandes moviéndose lentamente de derecha a izquierda sin parecer repetidas.
 *  - El catálogo muestra nombre, paleta de colores, código y Cargar al carrito. */
export function Textures() {
  const [ref, seen] = useInView<HTMLElement>(0.18);
  const visible = useVisible(ref);
  const { items } = useCart();
  const [access,setAccess]=useState(readTextureAccess);
  const [email,setEmail]=useState(()=>readTextureAccess().email);
  const [issuedCode,setIssuedCode]=useState("");
  const [accessError,setAccessError]=useState("");
  const [now,setNow]=useState(Date.now());
  const [code, setCode] = useState("");
  const [unlocked, setUnlocked] = useState(()=>readTextureAccess().expiresAt>Date.now());
  const [openTexId, setOpenTexId] = useState<string | null>(null);
  const scrollRef = useRef(0);
  const [captureNotice,setCaptureNotice]=useState(false);
  useEffect(()=>{
    let timer:number|undefined;
    const onKey=(e:KeyboardEvent)=>{
      const box=ref.current?.getBoundingClientRect();
      if(!box || box.bottom<=0 || box.top>=window.innerHeight) return;
      if(e.key==="PrintScreen" || (e.metaKey && e.shiftKey && ["3","4","5"].includes(e.key))){
        e.preventDefault();setCaptureNotice(true);
        window.clearTimeout(timer);timer=window.setTimeout(()=>setCaptureNotice(false),1600);
      }
    };
    window.addEventListener("keydown",onKey,true);
    return ()=>{window.removeEventListener("keydown",onKey,true);window.clearTimeout(timer);};
  },[ref]);
  useEffect(()=>{
    const refresh=()=>setAccess(readTextureAccess());
    const tick=()=>setNow(Date.now());
    window.addEventListener("r4:texture-access",refresh);
    window.addEventListener("storage",refresh);
    const timer=window.setInterval(tick,1000);
    return ()=>{window.removeEventListener("r4:texture-access",refresh);window.removeEventListener("storage",refresh);window.clearInterval(timer);};
  },[]);
  useEffect(()=>{
    if(unlocked && access.expiresAt<=now){setUnlocked(false);setCode("");}
  },[now,access.expiresAt,unlocked]);
  const issue=(kind:TextureAccessKind)=>{
    try{
      const next=issuePreviewCode(email,kind);
      setIssuedCode(next);setAccessError("");setUnlocked(false);setCode("");
    }catch(e){setAccessError(e instanceof Error?e.message:"No se pudo emitir el código.");}
  };
  const demoControls=import.meta.env.DEV && <div className="mt-5 w-full max-w-md rounded-2xl border border-white/15 bg-black/60 p-4 text-left">
    <p className="text-xs font-bold text-white">Prueba local de acceso</p>
    <p className="mt-1 text-xs text-white/65">Simula la confirmación de pago para probar los códigos. No procesa pagos reales.</p>
    <label className="mt-3 block text-xs text-white/80">Correo registrado en esta prueba
      <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@email.com" className="mt-1 w-full rounded-lg border border-white/20 bg-black px-3 py-2 text-sm"/>
    </label>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={()=>issue("initial")} className="rounded-full border border-white/25 px-3 py-2 text-xs">Simular pago inicial</button>
      <button type="button" onClick={()=>issue("extra")} className="rounded-full border border-white/25 px-3 py-2 text-xs">Simular pago adicional</button>
      <button type="button" onClick={()=>issue("renew")} className="rounded-full border border-white/25 px-3 py-2 text-xs">Simular renovación gratis</button>
    </div>
    {issuedCode && <p className="mt-2 text-sm font-bold text-[#c5ff33]">Código de prueba · {issuedCode}</p>}
    {accessError && <p role="alert" className="mt-2 text-xs text-red-300">{accessError}</p>}
  </div>;


  useEffect(() => {
    if (!openTexId) return;
    scrollRef.current = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - scrollRef.current) > 28) setOpenTexId(null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [openTexId]);

  const rows = [
    { items: ROW_1, dur: "74s" },
    { items: ROW_2, dur: "88s" },
    { items: ROW_3, dur: "80s" },
  ];

  return (
    <section
      ref={ref}
      id="texturas"
      data-tone="dark"
      aria-label="Texturas Exclusivas"
      onContextMenu={e=>e.preventDefault()}
      onDragStart={e=>e.preventDefault()}
      onCopy={e=>e.preventDefault()}
      onClick={() => {
        if (openTexId) setOpenTexId(null);
      }}
      className="relative z-10 flex min-h-0 w-full flex-col items-center justify-center overflow-hidden bg-[#060608] px-3.5 py-14 text-white sm:min-h-[100svh] sm:px-8 sm:py-24"
    >
      {captureNotice && <div className="absolute inset-0 z-50 grid place-items-center bg-black text-sm text-white">Las texturas son de uso exclusivo de RangoT4.</div>}
      {/* Muro en movimiento continuo derecha → izquierda con fotos mucho más grandes y secuencias variadas */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-[-12%] flex flex-col justify-center gap-4 -rotate-2 transform-gpu transition-all duration-700 sm:gap-5 ${
          unlocked ? "scale-105 opacity-12 blur-[6px]" : "scale-102 opacity-92 blur-[2px]"
        }`}
      >
        {rows.map((row, rIdx) => (
          <div
            key={rIdx}
            className="r4-tex-row gap-4 sm:gap-5"
            style={{
              ["--dur" as string]: row.dur,
              animationPlayState: visible && !unlocked ? "running" : "paused",
            }}
          >
            {[...row.items, ...row.items].map((t, idx) => (
              <div
                key={`${rIdx}-${t.id}-${idx}`}
                className="relative h-[220px] w-[180px] shrink-0 overflow-hidden rounded-3xl border border-white/15 bg-neutral-900 shadow-2xl sm:h-[420px] sm:w-[330px]"
              >
                <img src={t.src.replace("/texturas/","/texturas-web/")} alt="" loading="lazy" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Velo oscuro ligero para apreciar las texturas reales detrás del candado */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: unlocked
            ? "radial-gradient(ellipse 92% 85% at 50% 50%, rgba(6,6,8,0.88), rgba(6,6,8,0.97) 80%)"
            : "radial-gradient(ellipse 64% 64% at 50% 50%, rgba(5,5,7,0.34), rgba(5,5,7,0.68) 78%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-center">
        <AnimatePresence mode="wait">
          {!unlocked ? (
            <motion.div
              key="locked"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <Typed
                as="h2"
                start={seen}
                speed={16}
                segments={mdSegs("**Texturas** **Exclusivas**")}
                boldClass="font-bold text-white"
                lightClass="font-normal text-white/75"
                className="sr-only"
              />

              {access.expiresAt>now && <button type="button" onClick={()=>setUnlocked(true)} className="mb-4 rounded-full border border-white/20 px-4 py-2 text-xs">Volver al catálogo</button>}
              <PadlockOtp
                value={code}
                expiresIn={1800}
                onValueChange={setCode}
                onVerify={isPreviewCodeValid}
                onOpen={() => {if(redeemPreviewCode(code)){setIssuedCode("");window.setTimeout(() => setUnlocked(true), 680);}}}
                onResend={() => {
                  window.open(
                    textureRequestLink(),
                    "_blank",
                    "noopener",
                  );
                }}
                metal="#d4a843"
                copy={{
                  title: "Texturas Exclusivas",
                  description: "Introduce tu código privado",
                  openTitle: "Bóveda desbloqueada",
                  openDescription: "Texturas exclusivas al frente.",
                  expires: "Acceso VIP",
                  expired: "Solicita un nuevo código",
                  checking: "Verificando…",
                  wrong: "Verifica los 6 dígitos e inténtalo de nuevo.",
                  accepted: "Acceso verificado",
                  resend: "Solicitar código",
                }}
                className="mx-auto"
              />

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <div className="grid size-12 place-items-center rounded-full border border-white/15 bg-black/65 backdrop-blur-md">
                  <ThinkingOrb state="working" size={32} theme="dark" color="#c5ff33" paused={!visible} />
                </div>
                <GlowButton
                  colors={NEON}
                  onClick={() =>
                    window.open(
                      textureRequestLink(),
                      "_blank",
                      "noopener",
                    )
                  }
                  className="text-[14.5px] font-semibold"
                >
                  Solicitar código VIP
                </GlowButton>
              </div>
              <p className="mt-3 text-center text-[11.5px] text-white/60 drop-shadow">
                Incluye diseños personalizados y modificaciones. El acceso dura 24 horas. El primer código cuesta 13 € y cada selección adicional 10 €. La renovación del acceso es gratuita para usuarios registrados.
              </p>
              {access.expiresAt>0 && <button type="button" onClick={()=>window.open(textureRequestLink("renew"),"_blank","noopener")} className="mt-3 rounded-full border border-white/25 px-4 py-2 text-xs">Solicitar renovación gratuita</button>}
              {demoControls}
            </motion.div>
          ) : (
            <motion.div
              key="unlocked"
              initial={{ opacity: 0, y: 26, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c5ff33]/40 bg-[#c5ff33]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5ff33]">
                    <Sparkles className="size-3" /> Incluye diseños personalizados y modificaciones · 15 texturas
                  </span>
                  <Typed
                    as="h2"
                    start
                    speed={9}
                    segments={mdSegs("**Texturas** **Exclusivas** RangoT4.")}
                    boldClass="font-bold text-white"
                    lightClass="font-normal text-white/75"
                    className="mt-2 text-[clamp(1.65rem,2.8vw,2.6rem)] leading-tight tracking-[-0.03em]"
                  />
                  <p className="mt-2 text-xs text-white/65">
                    {access.credits>0 ? "Tienes una selección disponible." : "Selección utilizada. Para elegir otra textura, solicita un nuevo pago."}
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    Toca una textura para ver su nombre, paleta y código. Cada pago habilita una selección.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUnlocked(false);
                    setOpenTexId(null);
                    setCode("");
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-medium text-white/80 backdrop-blur transition hover:border-white/35 hover:text-white"
                >
                  <Lock className="size-3.5" /> Bloquear bóveda
                </button>
              </div>

              {access.credits===0 && <button type="button" onClick={()=>window.open(textureRequestLink("extra"),"_blank","noopener")} className="mb-5 rounded-full bg-[#c5ff33] px-4 py-2 text-xs font-bold text-black">Solicitar otra selección</button>}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
                {TEXTURAS_EXCLUSIVAS.map((t) => (
                  <TextureCatalogCard
                    key={t.id}
                    texture={t}
                    open={openTexId === t.id}
                    isSelected={items.some(i=>i.isTexture && i.code===t.code)}
                    canAdd={access.expiresAt>now && (access.credits>0 || access.purchased.includes(t.code))}
                    onAdd={()=>{
                      const current=readTextureAccess();
                      const index=current.purchased.indexOf(t.code);
                      const price=index>=0 ? (index===0?13:10) : (current.purchased.length===0?13:10);
                      return spendTextureCredit(t.code)?price:null;
                    }}
                    onOpen={() => setOpenTexId(t.id)}
                    onClose={() => setOpenTexId((cur) => (cur === t.id ? null : cur))}
                  />
                ))}
              </div>
              <p className="mt-5 text-xs text-white/55">No se permite capturar ni reproducir estas texturas sin autorización.</p>
              {demoControls}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
