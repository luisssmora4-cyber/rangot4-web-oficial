import { useRef, useState } from "react";
import { Layers, MoveHorizontal, RotateCcw, Sparkles } from "lucide-react";
import type { CatalogProduct } from "@/data/catalog";
import { getMilitaryRank, RankInsignia } from "@/data/militaryRanks";
import type { JacketCustomization } from "@/components/site/JacketCustomizer";
import { asset } from "@/lib/utils";

export type TurntableAngle = "front" | "left" | "back" | "right";

const ANGLES: { id: TurntableAngle; label: string; deg: number }[] = [
  { id: "front", label: "Frente", deg: 0 },
  { id: "left", label: "Manga Izq.", deg: 90 },
  { id: "back", label: "Espalda", deg: 180 },
  { id: "right", label: "Manga Der.", deg: 270 },
];

export function jacketRefPhoto(angle: TurntableAngle): string {
  return asset(`images/tryon/jacket-${angle}.webp`);
}

interface Props {
  product: CatalogProduct;
  customization: JacketCustomization;
  angle: TurntableAngle;
  onAngleChange: (next: TurntableAngle) => void;
}

/** Escenario principal de la chaqueta blanca limpia en 4 ángulos reales de estudio (Frente · 3/4 Manga Izq. ·
 *  Espalda lisa sin corte · 3/4 Manga Der.) con giro lateral por arrastre horizontal y coordenadas calibradas
 *  exactamente al píxel sobre las 4 guías oficiales POSICIONES_LOGO_CHAQUETA*.png.
 *  NOTA: Nunca mezclar clases Tailwind `-translate-x-1/2` (CSS `translate`) con `style.transform` (`translate(-50%,-50%)`),
 *  para garantizar centrado exacto sin doble desplazamiento en Tailwind v4. */
export function JacketTryOn({ product, customization, angle, onAngleChange }: Props) {
  const [showDesign, setShowDesign] = useState(false);
  const [dragDelta, setDragDelta] = useState(0);
  const dragStartRef = useRef<{ x: number; idx: number } | null>(null);

  const angleIdx = ANGLES.findIndex((a) => a.id === angle);
  const rank = getMilitaryRank(customization.rightChest.rankId);

  // Escalas proporcionales exactas (%) medidas sobre las 4 guías oficiales (1:1)
  const leftChestW = customization.leftChest.sizeCm === 7 ? "9.0%" : customization.leftChest.sizeCm === 8 ? "10.6%" : "12.2%";
  const rightChestLogoW =
    customization.rightChest.logoSizeCm === 7 ? "42%" : customization.rightChest.logoSizeCm === 8 ? "50%" : "58%";
  const backMainW = customization.back.sizeCm === 21 ? "23%" : customization.back.sizeCm === 25 ? "28%" : "33%";
  const backLowerW =
    customization.back.lowerSizeCm === 7 ? "10%" : customization.back.lowerSizeCm === 8 ? "12%" : "14%";
  const leftSleeveLogoW =
    customization.leftSleeve.logoSizeCm === 6 ? "6.2%" : customization.leftSleeve.logoSizeCm === 7.5 ? "7.4%" : "8.6%";
  const rightSleeveLogoW =
    customization.rightSleeve.logoSizeCm === 6 ? "6.2%" : customization.rightSleeve.logoSizeCm === 7.5 ? "7.4%" : "8.6%";

  const sleeveFontPx = (cm: 5 | 6 | 7) => (cm === 5 ? "10px" : cm === 6 ? "12px" : "14px");

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, idx: angleIdx };
    setDragDelta(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    setDragDelta(dx);
    const steps = Math.trunc(dx / 64);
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

  const tiltY = Math.max(-10, Math.min(10, dragDelta * 0.14));
  const currentDeg = ANGLES[angleIdx]?.deg ?? 0;
  const isDesignCard = showDesign && angle === "front" && Boolean(product.frontImage);

  // Coordenadas exactas de pecho derecho / izquierdo medidas directamente en POSICIONES_LOGO_CHAQUETA*.png
  // - Frente:    Nombre = (38.4%, 30.8%), Logo pecho izq. = (58.8%, 30.8%)
  // - 3/4 Izq.:  Nombre = (33.1%, 27.9%), Logo pecho izq. = (54.0%, 28.5%)
  // - 3/4 Der.:  Nombre = (45.8%, 27.9%), Logo pecho izq. = (65.8%, 28.5%)
  const chestCoords =
    angle === "front"
      ? { rx: "38.4%", ry: "30.8%", lx: "58.8%", ly: "30.8%", scale: 1 }
      : angle === "left"
        ? { rx: "33.1%", ry: "27.9%", lx: "54.0%", ly: "28.5%", scale: 0.96 }
        : angle === "right"
          ? { rx: "45.8%", ry: "27.9%", lx: "65.8%", ly: "28.5%", scale: 0.96 }
          : null;

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-[26px] border border-white/14 shadow-2xl transition-colors duration-300 ${
        isDesignCard ? "bg-white" : "bg-[#777777]"
      }`}
    >
      {/* Barra superior flotante */}
      <div className="absolute inset-x-3 top-3 z-30 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10.5px] font-bold tracking-tight backdrop-blur-xl ${
            isDesignCard
              ? "border-black/12 bg-neutral-950/90 text-white"
              : "border-white/25 bg-black/45 text-white"
          }`}
        >
          <span className="size-1.5 rounded-full bg-[#c5ff33]" />
          {isDesignCard ? `Diseño · ${product.name}` : "Chaqueta blanca · Referencia"}
        </span>

        {product.frontImage && (
          <button
            type="button"
            onClick={() => {
              if (!showDesign && angle !== "front") onAngleChange("front");
              setShowDesign((v) => !v);
            }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10.5px] font-bold backdrop-blur-xl transition ${
              isDesignCard
                ? "border-[#c5ff33] bg-[#0b0c0e]/92 text-[#c5ff33] shadow-[0_0_16px_rgba(197,255,51,0.3)]"
                : "border-white/30 bg-white/92 text-neutral-900 hover:bg-white"
            }`}
          >
            {isDesignCard ? <Sparkles className="size-3" /> : <Layers className="size-3" />}
            <span>{isDesignCard ? "Ver maqueta blanca" : "Ver mi diseño"}</span>
          </button>
        )}
      </div>

      {/* Escenario cuadrado 1:1 — % CSS idéntico 1:1 a las guías 1024×1024 */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex w-full cursor-grab items-center justify-center overflow-hidden px-2 pb-4 pt-12 select-none touch-pan-y active:cursor-grabbing sm:px-4"
        style={{ perspective: "1100px" }}
      >
        <div
          className="relative aspect-square w-full max-w-[430px] transition-transform duration-150 ease-out"
          style={{ transform: `rotateY(${tiltY}deg)` }}
        >
          {ANGLES.map((a) => (
            <img
              key={a.id}
              src={jacketRefPhoto(a.id)}
              alt={`Chaqueta blanca vista ${a.label}`}
              draggable={false}
              className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ${
                !isDesignCard && a.id === angle ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}

          {isDesignCard && product.frontImage && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-5">
              <img
                src={product.frontImage}
                alt={`Diseño ${product.name}`}
                draggable={false}
                className="max-h-full max-w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.14)]"
              />
            </div>
          )}

          {/* ================= CAPAS CALIBRADAS (SIN DOBLE TRANSLATE) ================= */}

          {/* 1. PECHO IZQUIERDO + PECHO DERECHO (Frente y 3/4 Izq./Der.) */}
          {chestCoords && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {/* Pecho Izquierdo del usuario (lado derecho visual) — Escudo / Logo principal */}
              {customization.leftChest.logoUrl && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: chestCoords.lx,
                    top: chestCoords.ly,
                    width: leftChestW,
                    aspectRatio: "1 / 1",
                    transform: `translate(-50%, -50%) scale(${chestCoords.scale})`,
                  }}
                >
                  <img
                    src={customization.leftChest.logoUrl}
                    alt="Logo pecho izquierdo"
                    className="max-h-full max-w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
                  />
                </div>
              )}

              {/* Pecho Derecho del usuario (lado izquierdo visual) — Grado FANB + Nombre 1,3 cm + Logo opcional */}
              {(rank.id !== "none" ||
                customization.rightChest.nameText.trim() ||
                customization.rightChest.logoUrl) && (
                <div
                  className="absolute flex flex-col items-center gap-0.5 text-center"
                  style={{
                    left: chestCoords.rx,
                    top: chestCoords.ry,
                    width: "16%",
                    transform: `translate(-50%, -50%) scale(${chestCoords.scale})`,
                  }}
                >
                  {rank.id !== "none" && (
                    <div className="mb-0.5 flex items-center justify-center rounded bg-black/80 px-1 py-0.5 shadow-sm">
                      <RankInsignia rankId={rank.id} iconSize={10} />
                    </div>
                  )}
                  {customization.rightChest.nameText.trim() && (
                    <span
                      className={`whitespace-nowrap rounded px-1 py-[1px] text-[8.5px] font-extrabold uppercase tracking-[0.04em] sm:text-[9.5px] ${
                        isDesignCard ? "bg-black/78 text-white shadow-xs" : "text-neutral-950"
                      }`}
                    >
                      {customization.rightChest.nameText.trim()}
                    </span>
                  )}
                  {customization.rightChest.logoUrl && (
                    <div style={{ width: rightChestLogoW, minWidth: "24px" }} className="mt-0.5">
                      <img
                        src={customization.rightChest.logoUrl}
                        alt="Logo pecho derecho"
                        className="mx-auto max-h-9 max-w-full object-contain drop-shadow"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. MANGA IZQUIERDA (visible en Frente y 3/4 Manga Izq.) */}
          {!isDesignCard && (angle === "front" || angle === "left") && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {customization.leftSleeve.logoUrl && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: angle === "left" ? "77.3%" : "77.1%",
                    top: "36.2%",
                    width: leftSleeveLogoW,
                    aspectRatio: "1 / 1",
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <img
                    src={customization.leftSleeve.logoUrl}
                    alt="Escudo manga izquierda"
                    className="max-h-full max-w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
                  />
                </div>
              )}
              {customization.leftSleeve.text.trim() && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: angle === "left" ? "80.2%" : "79.6%",
                    top: "59.4%",
                    transform: `translate(-50%, -50%) rotate(${angle === "left" ? -2.5 : -4}deg)`,
                  }}
                >
                  <span
                    className="whitespace-nowrap font-black uppercase tracking-[0.08em] text-neutral-950"
                    style={{
                      fontSize: sleeveFontPx(customization.leftSleeve.textSizeCm),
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

          {/* 3. MANGA DERECHA (visible en Frente y 3/4 Manga Der.) */}
          {!isDesignCard && (angle === "front" || angle === "right") && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {customization.rightSleeve.logoUrl && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: angle === "right" ? "21.5%" : "20.0%",
                    top: "36.2%",
                    width: rightSleeveLogoW,
                    aspectRatio: "1 / 1",
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <img
                    src={customization.rightSleeve.logoUrl}
                    alt="Escudo manga derecha"
                    className="max-h-full max-w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
                  />
                </div>
              )}
              {customization.rightSleeve.text.trim() && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: angle === "right" ? "18.2%" : "17.9%",
                    top: "59.4%",
                    transform: `translate(-50%, -50%) rotate(${angle === "right" ? 2.5 : 4}deg)`,
                  }}
                >
                  <span
                    className="whitespace-nowrap font-black uppercase tracking-[0.08em] text-neutral-950"
                    style={{
                      fontSize: sleeveFontPx(customization.rightSleeve.textSizeCm),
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

          {/* 4. VISTA ESPALDA LISA: Principal (21–29 cm) + Inferior cerca del borde (7–9 cm) + Mangas */}
          {!isDesignCard && angle === "back" && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {(customization.back.logoUrl || customization.back.text.trim()) && (
                <div
                  className="absolute flex flex-col items-center gap-1 text-center"
                  style={{
                    left: "48.8%",
                    top: "36.5%",
                    width: backMainW,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  {customization.back.logoUrl && (
                    <img
                      src={customization.back.logoUrl}
                      alt="Logo espalda principal"
                      className="max-h-28 max-w-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.24)]"
                    />
                  )}
                  {customization.back.text.trim() && (
                    <span className="max-w-full break-words text-[12px] font-black uppercase leading-tight tracking-[0.06em] text-neutral-950 sm:text-[14px]">
                      {customization.back.text.trim()}
                    </span>
                  )}
                </div>
              )}

              {(customization.back.lowerLogoUrl || customization.back.lowerText.trim()) && (
                <div
                  className="absolute flex flex-col items-center gap-0.5 text-center"
                  style={{
                    left: "48.5%",
                    top: "83.5%",
                    width: backLowerW,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  {customization.back.lowerLogoUrl && (
                    <img
                      src={customization.back.lowerLogoUrl}
                      alt="Logo espalda inferior"
                      className="max-h-9 max-w-full object-contain drop-shadow"
                    />
                  )}
                  {customization.back.lowerText.trim() && (
                    <span className="whitespace-nowrap text-[8.5px] font-extrabold uppercase tracking-[0.06em] text-neutral-950 sm:text-[9.5px]">
                      {customization.back.lowerText.trim()}
                    </span>
                  )}
                </div>
              )}

              {/* Vista trasera: Manga Izquierda aparece a la izquierda; Manga Derecha a la derecha */}
              {customization.leftSleeve.logoUrl && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: "20.0%",
                    top: "36.2%",
                    width: leftSleeveLogoW,
                    aspectRatio: "1 / 1",
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <img src={customization.leftSleeve.logoUrl} alt="" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              {customization.leftSleeve.text.trim() && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: "17.4%",
                    top: "59.4%",
                    transform: "translate(-50%, -50%) rotate(4deg)",
                  }}
                >
                  <span
                    className="whitespace-nowrap font-black uppercase tracking-[0.08em] text-neutral-950"
                    style={{
                      fontSize: sleeveFontPx(customization.leftSleeve.textSizeCm),
                      writingMode: "vertical-rl",
                      transform: customization.leftSleeve.verticalDir === "down" ? "rotate(0deg)" : "rotate(180deg)",
                    }}
                  >
                    {customization.leftSleeve.text.trim()}
                  </span>
                </div>
              )}

              {customization.rightSleeve.logoUrl && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: "77.3%",
                    top: "36.2%",
                    width: rightSleeveLogoW,
                    aspectRatio: "1 / 1",
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <img src={customization.rightSleeve.logoUrl} alt="" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              {customization.rightSleeve.text.trim() && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: "80.2%",
                    top: "59.4%",
                    transform: "translate(-50%, -50%) rotate(-4deg)",
                  }}
                >
                  <span
                    className="whitespace-nowrap font-black uppercase tracking-[0.08em] text-neutral-950"
                    style={{
                      fontSize: sleeveFontPx(customization.rightSleeve.textSizeCm),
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

        {/* Órbita punteada discreta indicando giro horizontal 360° */}
        {!isDesignCard && (
          <div aria-hidden className="pointer-events-none absolute inset-x-10 bottom-1.5 z-10 flex flex-col items-center">
            <svg viewBox="0 0 360 28" className="h-5 w-full max-w-[260px] opacity-75">
              <ellipse
                cx="180"
                cy="14"
                rx="164"
                ry="9"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.4"
                strokeDasharray="3 5"
                strokeOpacity="0.65"
              />
              <circle
                cx={180 + Math.sin((currentDeg * Math.PI) / 180) * 164}
                cy={14 + Math.cos((currentDeg * Math.PI) / 180) * 9}
                r="4.2"
                fill="#c5ff33"
                stroke="#0c0e10"
                strokeWidth="1.4"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Barra inferior de control lateral 360° */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0b0c0e]/92 px-3 py-2 text-white backdrop-blur-xl">
        <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-white/70">
          <MoveHorizontal className="size-3.5 text-[#c5ff33]" />
          <span>Arrastra ({currentDeg}°)</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {ANGLES.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setShowDesign(false);
                onAngleChange(a.id);
              }}
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                !isDesignCard && angle === a.id
                  ? "bg-[#c5ff33] text-black shadow-xs"
                  : "bg-white/[0.08] text-white/75 hover:bg-white/15 hover:text-white"
              }`}
            >
              {a.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setShowDesign(false);
              stepAngle(1);
            }}
            aria-label="Girar 90 grados"
            title="Girar 90°"
            className="ml-0.5 grid size-6.5 place-items-center rounded-full border border-white/15 text-white/75 transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
          >
            <RotateCcw className="size-3" />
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

/** Genera montajes fotográficos limpios (560×560 JPEG DataURL) de la chaqueta blanca oficial en los ángulos
 *  activos con coordenadas 100% idénticas a las 4 guías POSICIONES_LOGO_CHAQUETA*.png. */
export async function renderModelMontagesForPdf(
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
  const S = 560;

  for (const ang of anglesToRender) {
    const base = await loadImg(jacketRefPhoto(ang));
    if (!base) continue;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d");
    if (!ctx) continue;

    ctx.fillStyle = "#777777";
    ctx.fillRect(0, 0, S, S);
    ctx.drawImage(base, 0, 0, S, S);

    const drawCenteredImg = async (url: string | null, cx: number, cy: number, maxW: number, maxH: number) => {
      if (!url) return;
      const im = await loadImg(url);
      if (!im) return;
      const sc = Math.min(maxW / Math.max(1, im.naturalWidth), maxH / Math.max(1, im.naturalHeight));
      const dw = im.naturalWidth * sc;
      const dh = im.naturalHeight * sc;
      ctx.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh);
    };

    const drawVerticalSleeveText = (
      text: string,
      cx: number,
      cy: number,
      sizeCm: 5 | 6 | 7,
      dir: "down" | "up",
      tiltDeg: number,
    ) => {
      if (!text.trim()) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(((dir === "down" ? 90 : -90) + tiltDeg) * (Math.PI / 180));
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#111318";
      const px = sizeCm === 5 ? 14 : sizeCm === 6 ? 16 : 19;
      ctx.font = `900 ${px}px Arial, sans-serif`;
      ctx.fillText(text.trim().toUpperCase().slice(0, 20), 0, 0);
      ctx.restore();
    };

    const drawChest = async (rxP: number, ryP: number, lxP: number, lyP: number, scale = 1) => {
      const lcS = (customization.leftChest.sizeCm / 8) * 58 * scale;
      await drawCenteredImg(customization.leftChest.logoUrl, S * lxP, S * lyP, lcS, lcS);

      const rx = S * rxP;
      const ry = S * ryP;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (rank.id !== "none") {
        ctx.fillStyle = "#111318";
        ctx.fillRect(rx - 32 * scale, ry - 20 * scale, 64 * scale, 13 * scale);
        ctx.fillStyle = "#facc15";
        ctx.font = `bold ${Math.round(8.5 * scale)}px Arial, sans-serif`;
        ctx.fillText(rank.shortLabel.slice(0, 14), rx, ry - 13 * scale);
      }
      if (customization.rightChest.nameText.trim()) {
        ctx.fillStyle = "#111318";
        ctx.font = `800 ${Math.round(11 * scale)}px Arial, sans-serif`;
        ctx.fillText(customization.rightChest.nameText.trim().toUpperCase().slice(0, 18), rx, ry + 1);
      }
      const rcS = (customization.rightChest.logoSizeCm / 7) * 40 * scale;
      await drawCenteredImg(customization.rightChest.logoUrl, rx, ry + 26 * scale, rcS, rcS);
    };

    if (ang === "front") {
      await drawChest(0.384, 0.308, 0.588, 0.308, 1);
      const ls = (customization.leftSleeve.logoSizeCm / 7.5) * 42;
      await drawCenteredImg(customization.leftSleeve.logoUrl, S * 0.771, S * 0.362, ls, ls);
      drawVerticalSleeveText(
        customization.leftSleeve.text,
        S * 0.796,
        S * 0.594,
        customization.leftSleeve.textSizeCm,
        customization.leftSleeve.verticalDir,
        -4,
      );
      const rs = (customization.rightSleeve.logoSizeCm / 7.5) * 42;
      await drawCenteredImg(customization.rightSleeve.logoUrl, S * 0.2, S * 0.362, rs, rs);
      drawVerticalSleeveText(
        customization.rightSleeve.text,
        S * 0.179,
        S * 0.594,
        customization.rightSleeve.textSizeCm,
        customization.rightSleeve.verticalDir,
        4,
      );
    } else if (ang === "back") {
      const bmS = (customization.back.sizeCm / 25) * 145;
      await drawCenteredImg(customization.back.logoUrl, S * 0.488, S * 0.365, bmS, bmS);
      if (customization.back.text.trim()) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#111318";
        ctx.font = `800 ${Math.round((customization.back.sizeCm / 25) * 18)}px Arial, sans-serif`;
        ctx.fillText(
          customization.back.text.trim().toUpperCase().slice(0, 26),
          S * 0.488,
          customization.back.logoUrl ? S * 0.51 : S * 0.37,
        );
      }
      const blS = (customization.back.lowerSizeCm / 8) * 52;
      await drawCenteredImg(customization.back.lowerLogoUrl, S * 0.485, S * 0.835, blS, blS);
      if (customization.back.lowerText.trim()) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#111318";
        ctx.font = "800 11px Arial, sans-serif";
        ctx.fillText(
          customization.back.lowerText.trim().toUpperCase().slice(0, 22),
          S * 0.485,
          customization.back.lowerLogoUrl ? S * 0.885 : S * 0.835,
        );
      }
      const ls = (customization.leftSleeve.logoSizeCm / 7.5) * 42;
      await drawCenteredImg(customization.leftSleeve.logoUrl, S * 0.2, S * 0.362, ls, ls);
      drawVerticalSleeveText(
        customization.leftSleeve.text,
        S * 0.174,
        S * 0.594,
        customization.leftSleeve.textSizeCm,
        customization.leftSleeve.verticalDir,
        4,
      );
      const rs = (customization.rightSleeve.logoSizeCm / 7.5) * 42;
      await drawCenteredImg(customization.rightSleeve.logoUrl, S * 0.773, S * 0.362, rs, rs);
      drawVerticalSleeveText(
        customization.rightSleeve.text,
        S * 0.802,
        S * 0.594,
        customization.rightSleeve.textSizeCm,
        customization.rightSleeve.verticalDir,
        -4,
      );
    } else if (ang === "left") {
      await drawChest(0.331, 0.279, 0.54, 0.285, 0.96);
      const ls = (customization.leftSleeve.logoSizeCm / 7.5) * 44;
      await drawCenteredImg(customization.leftSleeve.logoUrl, S * 0.773, S * 0.362, ls, ls);
      drawVerticalSleeveText(
        customization.leftSleeve.text,
        S * 0.802,
        S * 0.594,
        customization.leftSleeve.textSizeCm,
        customization.leftSleeve.verticalDir,
        -2.5,
      );
    } else if (ang === "right") {
      await drawChest(0.458, 0.279, 0.658, 0.285, 0.96);
      const rs = (customization.rightSleeve.logoSizeCm / 7.5) * 44;
      await drawCenteredImg(customization.rightSleeve.logoUrl, S * 0.215, S * 0.362, rs, rs);
      drawVerticalSleeveText(
        customization.rightSleeve.text,
        S * 0.182,
        S * 0.594,
        customization.rightSleeve.textSizeCm,
        customization.rightSleeve.verticalDir,
        2.5,
      );
    }

    ctx.fillStyle = "rgba(10,12,14,0.85)";
    ctx.fillRect(0, S - 30, S, 30);
    ctx.fillStyle = "#c5ff33";
    ctx.font = "bold 12px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lbl = ANGLES.find((x) => x.id === ang)?.label.toUpperCase() ?? ang.toUpperCase();
    ctx.fillText(`VISTA ${lbl} · MAQUETA BLANCA DE REFERENCIA`, S / 2, S - 15);

    out[ang] = c.toDataURL("image/jpeg", 0.9);
  }
  return out;
}
