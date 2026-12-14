import { useRef, useState } from "react";
import { Layers, MoveHorizontal, RotateCcw, Sparkles } from "lucide-react";
import { LiquidGenderToggle } from "@/components/ui/liquid-toggle";
import type { CatalogProduct } from "@/data/catalog";
import { getMilitaryRank, RankInsignia } from "@/data/militaryRanks";
import type { JacketCustomization } from "@/components/site/JacketCustomizer";
import { asset } from "@/lib/utils";

export type GenderModel = "man" | "woman";
export type TurntableAngle = "front" | "left" | "back" | "right";

const ANGLES: { id: TurntableAngle; label: string; deg: number }[] = [
  { id: "front", label: "Frente", deg: 0 },
  { id: "left", label: "Manga Izq.", deg: 90 },
  { id: "back", label: "Espalda", deg: 180 },
  { id: "right", label: "Manga Der.", deg: 270 },
];

export function tryOnPhoto(gender: GenderModel, angle: TurntableAngle): string {
  return asset(`images/tryon/${gender}-${angle}.webp`);
}

interface Props {
  product: CatalogProduct;
  customization: JacketCustomization;
  gender: GenderModel;
  onGenderChange: (next: GenderModel) => void;
  angle: TurntableAngle;
  onAngleChange: (next: TurntableAngle) => void;
}

/** Escenario principal protagonista del modelo humano giratorio lateralmente (4 vistas reales de estudio:
 *  Frente · Manga Izq. · Espalda · Manga Der.) con botón deepaksslibra/liquid-toggle (solo íconos Hombre/Mujer),
 *  giro horizontal con arrastre (inspirado en wireframe-dotted-globe), alternancia Chaqueta Blanca / Mi Diseño
 *  y previsualización en vivo de logos, nombres, grados militares FANB y proporciones en centímetros. */
export function JacketTryOn({ product, customization, gender, onGenderChange, angle, onAngleChange }: Props) {
  const [showDesign, setShowDesign] = useState(false);
  const [dragDelta, setDragDelta] = useState(0);
  const dragStartRef = useRef<{ x: number; idx: number } | null>(null);

  const angleIdx = ANGLES.findIndex((a) => a.id === angle);
  const rank = getMilitaryRank(customization.rightChest.rankId);

  // Escalas proporcionales en píxeles relativos (%) para reflejar medidas reales en cm
  const leftChestW = customization.leftChest.sizeCm === 7 ? "11.5%" : customization.leftChest.sizeCm === 8 ? "13.2%" : "15%";
  const rightChestLogoW =
    customization.rightChest.logoSizeCm === 7 ? "11%" : customization.rightChest.logoSizeCm === 8 ? "12.5%" : "14%";
  const backMainW = customization.back.sizeCm === 21 ? "25%" : customization.back.sizeCm === 25 ? "30%" : "35%";
  const backLowerW =
    customization.back.lowerSizeCm === 7 ? "11%" : customization.back.lowerSizeCm === 8 ? "13%" : "15%";
  const leftSleeveLogoW =
    customization.leftSleeve.logoSizeCm === 6 ? "12%" : customization.leftSleeve.logoSizeCm === 7.5 ? "14.5%" : "17%";
  const rightSleeveLogoW =
    customization.rightSleeve.logoSizeCm === 6 ? "12%" : customization.rightSleeve.logoSizeCm === 7.5 ? "14.5%" : "17%";

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, idx: angleIdx };
    setDragDelta(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    setDragDelta(dx);
    // Cada 68px de arrastre horizontal gira 90° hacia el siguiente ángulo lateral
    const steps = Math.trunc(dx / 68);
    if (steps !== 0) {
      const nextIdx = (((dragStartRef.current.idx - steps) % 4) + 4) % 4;
      if (ANGLES[nextIdx].id !== angle) {
        onAngleChange(ANGLES[nextIdx].id);
        dragStartRef.current = { x: e.clientX, idx: nextIdx };
        setDragDelta(0);
      }
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setDragDelta(0);
  };

  const stepAngle = (delta: number) => {
    const nextIdx = (((angleIdx + delta) % 4) + 4) % 4;
    onAngleChange(ANGLES[nextIdx].id);
  };

  // Pequeña inclinación sutil horizontal durante el arrastre para sensación táctil 3D fluida
  const tiltY = Math.max(-10, Math.min(10, dragDelta * 0.14));
  const currentDeg = ANGLES[angleIdx]?.deg ?? 0;

  const isDesignCard = showDesign && angle === "front" && Boolean(product.frontImage);

  return (
    <div
      className={`relative flex h-full min-h-[540px] flex-col overflow-hidden rounded-[28px] border border-white/14 shadow-2xl transition-colors duration-300 lg:h-[676px] ${
        isDesignCard ? "bg-white" : "bg-[#cccfd3]"
      }`}
    >
      {/* Barra superior flotante: Liquid Toggle Hombre/Mujer (sin nombres) + alternancia Modelo / Mi Diseño */}
      <div className="absolute inset-x-3.5 top-3.5 z-30 flex flex-wrap items-center justify-between gap-2">
        <LiquidGenderToggle
          value={gender}
          onChange={(g) => {
            setShowDesign(false);
            onGenderChange(g);
          }}
        />

        {product.frontImage && (
          <button
            type="button"
            onClick={() => {
              if (!showDesign && angle !== "front") onAngleChange("front");
              setShowDesign((v) => !v);
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[11px] font-bold backdrop-blur-xl transition ${
              isDesignCard
                ? "border-[#c5ff33] bg-[#0b0c0e]/92 text-[#c5ff33] shadow-[0_0_18px_rgba(197,255,51,0.3)]"
                : "border-black/15 bg-white/88 text-neutral-900 hover:bg-white"
            }`}
          >
            {isDesignCard ? <Sparkles className="size-3.5" /> : <Layers className="size-3.5" />}
            <span>{isDesignCard ? `Ver modelo · ${product.name}` : "Ver mi diseño"}</span>
          </button>
        )}
      </div>

      {/* Escenario fotográfico giratorio lateralmente (arrastre horizontal) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex flex-1 cursor-grab items-center justify-center overflow-hidden select-none touch-pan-y active:cursor-grabbing"
        style={{ perspective: "1100px" }}
      >
        <div
          className="relative h-full w-full max-w-[500px] transition-transform duration-150 ease-out"
          style={{ transform: `rotateY(${tiltY}deg)` }}
        >
          {/* Las 4 vistas reales precargadas para giro lateral instantáneo con bordes fundidos al estudio */}
          {ANGLES.map((a) => (
            <img
              key={`${gender}-${a.id}`}
              src={tryOnPhoto(gender, a.id)}
              alt={`Vista ${a.label}`}
              draggable={false}
              style={{
                maskImage: "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
                WebkitMaskImage: "linear-gradient(90deg, transparent 0%, black 5%, black 95%, transparent 100%)",
              }}
              className={`pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom transition-opacity duration-250 ${
                !isDesignCard && a.id === angle ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}

          {/* Vista 4K nítida del diseño elegido con personalización en vivo (sin recortes artificiales) */}
          {isDesignCard && product.frontImage && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8 pt-16 pb-14">
              <img
                src={product.frontImage}
                alt={`Diseño ${product.name}`}
                draggable={false}
                className="max-h-full max-w-full object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.14)]"
              />
            </div>
          )}

          {/* ================= CAPAS INTERACTIVAS EN VIVO (5 ZONAS PROPORCIONALES) ================= */}

          {/* 1. VISTA FRENTE: Pecho Izquierdo (lado derecho visual) + Pecho Derecho (lado izquierdo visual) */}
          {angle === "front" && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {/* Pecho Izquierdo del usuario → derecha de la foto */}
              {customization.leftChest.logoUrl && (
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{
                    left: isDesignCard ? "62%" : gender === "woman" ? "58.5%" : "60%",
                    top: isDesignCard ? "41%" : gender === "woman" ? "46.5%" : "44%",
                    width: leftChestW,
                    aspectRatio: "1 / 1",
                  }}
                >
                  <img
                    src={customization.leftChest.logoUrl}
                    alt="Logo pecho izquierdo"
                    className="max-h-full max-w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                  />
                </div>
              )}

              {/* Pecho Derecho del usuario → izquierda de la foto: Grado FANB + Nombre (1,3 cm) + Logo opcional */}
              <div
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 text-center"
                style={{
                  left: isDesignCard ? "38%" : gender === "woman" ? "41.5%" : "40%",
                  top: isDesignCard ? "41%" : gender === "woman" ? "46.5%" : "44%",
                  width: "19%",
                }}
              >
                {rank.id !== "none" && (
                  <div className="mb-0.5 flex items-center justify-center rounded bg-black/75 px-1.5 py-0.5 shadow-sm">
                    <RankInsignia rankId={rank.id} iconSize={12} />
                  </div>
                )}
                {customization.rightChest.nameText.trim() && (
                  <span
                    className={`max-w-full truncate rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] sm:text-[11px] ${
                      isDesignCard ? "bg-black/72 text-white shadow-xs" : "text-neutral-900"
                    }`}
                  >
                    {customization.rightChest.nameText.trim()}
                  </span>
                )}
                {customization.rightChest.logoUrl && (
                  <div style={{ width: rightChestLogoW, minWidth: "34px" }} className="mt-1">
                    <img
                      src={customization.rightChest.logoUrl}
                      alt="Logo pecho derecho"
                      className="mx-auto max-h-12 max-w-full object-contain drop-shadow"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. VISTA ESPALDA: Principal (21–29 cm) + Inferior (7–9 cm) */}
          {angle === "back" && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {(customization.back.logoUrl || customization.back.text.trim()) && (
                <div
                  className="absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center"
                  style={{
                    top: gender === "woman" ? "50%" : "47.5%",
                    width: backMainW,
                  }}
                >
                  {customization.back.logoUrl && (
                    <img
                      src={customization.back.logoUrl}
                      alt="Logo espalda"
                      className="max-h-36 max-w-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]"
                    />
                  )}
                  {customization.back.text.trim() && (
                    <span className="max-w-full break-words text-[13px] font-black uppercase leading-tight tracking-[0.06em] text-neutral-900 sm:text-[15px]">
                      {customization.back.text.trim()}
                    </span>
                  )}
                </div>
              )}

              {(customization.back.lowerLogoUrl || customization.back.lowerText.trim()) && (
                <div
                  className="absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 text-center"
                  style={{
                    top: gender === "woman" ? "74.5%" : "72.5%",
                    width: backLowerW,
                  }}
                >
                  {customization.back.lowerLogoUrl && (
                    <img
                      src={customization.back.lowerLogoUrl}
                      alt="Logo espalda inferior"
                      className="max-h-12 max-w-full object-contain drop-shadow"
                    />
                  )}
                  {customization.back.lowerText.trim() && (
                    <span className="text-[9.5px] font-extrabold uppercase tracking-[0.1em] text-neutral-800">
                      {customization.back.lowerText.trim()}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. VISTA MANGA IZQUIERDA */}
          {angle === "left" && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {customization.leftSleeve.mode === "logo" && customization.leftSleeve.logoUrl && (
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{
                    left: gender === "woman" ? "55%" : "57%",
                    top: gender === "woman" ? "39%" : "45%",
                    width: leftSleeveLogoW,
                  }}
                >
                  <img
                    src={customization.leftSleeve.logoUrl}
                    alt="Bandera o logo manga izquierda"
                    className="max-h-20 max-w-full object-contain drop-shadow"
                  />
                </div>
              )}
              {customization.leftSleeve.mode === "text" && customization.leftSleeve.text.trim() && (
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{
                    left: gender === "woman" ? "54%" : "56%",
                    top: gender === "woman" ? "55%" : "58%",
                  }}
                >
                  <span
                    className="whitespace-nowrap font-black uppercase tracking-[0.16em] text-neutral-900"
                    style={{
                      fontSize:
                        customization.leftSleeve.textSizeCm === 5
                          ? "13px"
                          : customization.leftSleeve.textSizeCm === 6
                            ? "16px"
                            : "19px",
                      writingMode: "vertical-rl",
                      transform: customization.leftSleeve.verticalDir === "down" ? "rotate(0deg)" : "rotate(180deg)",
                    }}
                  >
                    {customization.leftSleeve.text.trim()}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 4. VISTA MANGA DERECHA */}
          {angle === "right" && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {customization.rightSleeve.mode === "logo" && customization.rightSleeve.logoUrl && (
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{
                    left: gender === "woman" ? "45%" : "43%",
                    top: gender === "woman" ? "39%" : "45%",
                    width: rightSleeveLogoW,
                  }}
                >
                  <img
                    src={customization.rightSleeve.logoUrl}
                    alt="Bandera o logo manga derecha"
                    className="max-h-20 max-w-full object-contain drop-shadow"
                  />
                </div>
              )}
              {customization.rightSleeve.mode === "text" && customization.rightSleeve.text.trim() && (
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{
                    left: gender === "woman" ? "46%" : "44%",
                    top: gender === "woman" ? "55%" : "58%",
                  }}
                >
                  <span
                    className="whitespace-nowrap font-black uppercase tracking-[0.16em] text-neutral-900"
                    style={{
                      fontSize:
                        customization.rightSleeve.textSizeCm === 5
                          ? "13px"
                          : customization.rightSleeve.textSizeCm === 6
                            ? "16px"
                            : "19px",
                      writingMode: "vertical-rl",
                      transform: customization.rightSleeve.verticalDir === "down" ? "rotate(0deg)" : "rotate(180deg)",
                    }}
                  >
                    {customization.rightSleeve.text.trim()}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Órbita punteada horizontal discreta (inspirada en wireframe-dotted-globe) indicando giro lateral 360° */}
        {!isDesignCard && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-8 bottom-16 z-10 flex flex-col items-center"
          >
            <svg viewBox="0 0 360 32" className="h-7 w-full max-w-[300px] opacity-65">
              <ellipse
                cx="180"
                cy="16"
                rx="168"
                ry="11"
                fill="none"
                stroke="#0c0e10"
                strokeWidth="1.5"
                strokeDasharray="3 5"
              />
              <circle
                cx={180 + Math.sin((currentDeg * Math.PI) / 180) * 168}
                cy={16 + Math.cos((currentDeg * Math.PI) / 180) * 11}
                r="4.5"
                fill="#c5ff33"
                stroke="#0c0e10"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Barra inferior de control lateral 360° */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 bg-[#0b0c0e]/92 px-3.5 py-2.5 text-white backdrop-blur-xl">
        <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-white/70">
          <MoveHorizontal className="size-3.5 text-[#c5ff33]" />
          <span>Arrastra lateralmente ({currentDeg}°)</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {ANGLES.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onAngleChange(a.id)}
              className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                angle === a.id
                  ? "bg-[#c5ff33] text-black shadow-xs"
                  : "bg-white/[0.08] text-white/75 hover:bg-white/15 hover:text-white"
              }`}
            >
              {a.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => stepAngle(1)}
            aria-label="Girar 90 grados"
            title="Girar 90°"
            className="ml-0.5 grid size-7 place-items-center rounded-full border border-white/15 text-white/75 transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Genera montajes fotográficos reales (JPEG DataURL) del modelo elegido con los logos y textos aplicados
 *  para incrustarlos automáticamente en la Ficha Técnica PDF final. */
export async function renderModelMontagesForPdf(
  gender: GenderModel,
  customization: JacketCustomization,
): Promise<Partial<Record<TurntableAngle, string>>> {
  const rank = getMilitaryRank(customization.rightChest.rankId);
  const anglesToRender: TurntableAngle[] = ["front", "back"];
  if (customization.leftSleeve.logoUrl || customization.leftSleeve.text.trim()) {
    anglesToRender.push("left");
  }
  if (customization.rightSleeve.logoUrl || customization.rightSleeve.text.trim()) {
    anglesToRender.push("right");
  }

  const out: Partial<Record<TurntableAngle, string>> = {};
  const W = 420;
  const H = 560;

  for (const ang of anglesToRender) {
    const base = await loadImg(tryOnPhoto(gender, ang));
    if (!base) continue;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) continue;

    ctx.fillStyle = "#cfd4da";
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0, W, H);

    const drawCenteredImg = async (url: string | null, cx: number, cy: number, maxW: number, maxH: number) => {
      if (!url) return;
      const im = await loadImg(url);
      if (!im) return;
      const s = Math.min(maxW / Math.max(1, im.naturalWidth), maxH / Math.max(1, im.naturalHeight));
      const dw = im.naturalWidth * s;
      const dh = im.naturalHeight * s;
      ctx.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh);
    };

    if (ang === "front") {
      const lcS = (customization.leftChest.sizeCm / 8) * 56;
      await drawCenteredImg(customization.leftChest.logoUrl, W * (gender === "woman" ? 0.585 : 0.6), H * (gender === "woman" ? 0.465 : 0.44), lcS, lcS);

      const rx = W * (gender === "woman" ? 0.415 : 0.4);
      const ry = H * (gender === "woman" ? 0.465 : 0.44);
      ctx.textAlign = "center";
      if (rank.id !== "none") {
        ctx.fillStyle = "#111318";
        ctx.fillRect(rx - 36, ry - 26, 72, 16);
        ctx.fillStyle = "#facc15";
        ctx.font = "bold 9px Arial, sans-serif";
        ctx.fillText(rank.shortLabel.slice(0, 14), rx, ry - 15);
      }
      if (customization.rightChest.nameText.trim()) {
        ctx.fillStyle = "#111318";
        ctx.font = "800 11px Arial, sans-serif";
        ctx.fillText(customization.rightChest.nameText.trim().toUpperCase().slice(0, 18), rx, ry + 2);
      }
      const rcS = (customization.rightChest.logoSizeCm / 7) * 46;
      await drawCenteredImg(customization.rightChest.logoUrl, rx, ry + 28, rcS, rcS);
    } else if (ang === "back") {
      const bmS = (customization.back.sizeCm / 25) * 124;
      await drawCenteredImg(customization.back.logoUrl, W * 0.5, H * 0.46, bmS, bmS);
      if (customization.back.text.trim()) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#111318";
        ctx.font = `800 ${Math.round((customization.back.sizeCm / 25) * 16)}px Arial, sans-serif`;
        ctx.fillText(customization.back.text.trim().toUpperCase().slice(0, 26), W * 0.5, H * 0.57);
      }
      const blS = (customization.back.lowerSizeCm / 8) * 52;
      await drawCenteredImg(customization.back.lowerLogoUrl, W * 0.5, H * 0.72, blS, blS);
      if (customization.back.lowerText.trim()) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#111318";
        ctx.font = "700 10px Arial, sans-serif";
        ctx.fillText(customization.back.lowerText.trim().toUpperCase().slice(0, 22), W * 0.5, H * 0.76);
      }
    } else if (ang === "left") {
      const sl = customization.leftSleeve;
      if (sl.mode === "logo") {
        const s = (sl.logoSizeCm / 7.5) * 64;
        await drawCenteredImg(sl.logoUrl, W * 0.56, H * 0.44, s, s);
      } else if (sl.text.trim()) {
        ctx.save();
        ctx.translate(W * 0.56, H * 0.57);
        ctx.rotate(sl.verticalDir === "down" ? Math.PI / 2 : -Math.PI / 2);
        ctx.textAlign = "center";
        ctx.fillStyle = "#111318";
        ctx.font = `800 ${Math.round((sl.textSizeCm / 6) * 16)}px Arial, sans-serif`;
        ctx.fillText(sl.text.trim().toUpperCase().slice(0, 20), 0, 5);
        ctx.restore();
      }
    } else if (ang === "right") {
      const sr = customization.rightSleeve;
      if (sr.mode === "logo") {
        const s = (sr.logoSizeCm / 7.5) * 64;
        await drawCenteredImg(sr.logoUrl, W * 0.44, H * 0.44, s, s);
      } else if (sr.text.trim()) {
        ctx.save();
        ctx.translate(W * 0.44, H * 0.57);
        ctx.rotate(sr.verticalDir === "down" ? Math.PI / 2 : -Math.PI / 2);
        ctx.textAlign = "center";
        ctx.fillStyle = "#111318";
        ctx.font = `800 ${Math.round((sr.textSizeCm / 6) * 16)}px Arial, sans-serif`;
        ctx.fillText(sr.text.trim().toUpperCase().slice(0, 20), 0, 5);
        ctx.restore();
      }
    }

    // Etiqueta discreta inferior con ángulo
    ctx.fillStyle = "rgba(10,12,14,0.82)";
    ctx.fillRect(0, H - 28, W, 28);
    ctx.fillStyle = "#c5ff33";
    ctx.font = "bold 11px Arial, sans-serif";
    ctx.textAlign = "center";
    const lbl = ANGLES.find((x) => x.id === ang)?.label.toUpperCase() ?? ang.toUpperCase();
    ctx.fillText(`VISTA ${lbl} · MONTAJE DE REFERENCIA`, W / 2, H - 10);

    out[ang] = c.toDataURL("image/jpeg", 0.88);
  }
  return out;
}
