import { useId, useRef, useState } from "react";
import { Layers, MoveHorizontal, RotateCcw, Sparkles } from "lucide-react";
import type { CatalogProduct } from "@/data/catalog";
import { getMilitaryRank, RankInsignia, type MilitaryRank } from "@/data/militaryRanks";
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

interface SleeveCurve {
  /** Punto inicial superior (y=455, siempre despejado debajo del escudo superior) */
  p0: [number, number];
  /** Punto de control medio siguiendo la curvatura anatómica de la manga */
  p1: [number, number];
  /** Punto final inferior (y=830, antes del puño) */
  p2: [number, number];
}

// Curvas Bezier medidas directamente sobre el contorno anatómico de cada manga (espacio 1000×1000)
const SLEEVE_CURVES: Record<string, SleeveCurve> = {
  "front-left": { p0: [774, 456], p1: [795, 628], p2: [804, 828] },
  "front-right": { p0: [204, 456], p1: [184, 628], p2: [174, 828] },
  "back-left": { p0: [203, 456], p1: [181, 628], p2: [170, 828] },
  "back-right": { p0: [778, 456], p1: [798, 628], p2: [811, 828] },
  "left-left": { p0: [786, 456], p1: [801, 628], p2: [810, 828] },
  "right-right": { p0: [205, 456], p1: [191, 628], p2: [184, 828] },
};

function sleeveCurvePath(curve: SleeveCurve, dir: "down" | "up"): string {
  const { p0, p1, p2 } = curve;
  if (dir === "down") {
    return `M ${p0[0]},${p0[1]} Q ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`;
  }
  return `M ${p2[0]},${p2[1]} Q ${p1[0]},${p1[1]} ${p0[0]},${p0[1]}`;
}

/** Calcula tamaño de fuente en unidades 1000×1000 garantizando que textos largos nunca toquen el logo superior */
function fittedSleeveFontUnits(text: string, sizeCm: 5 | 6 | 7): number {
  const base = sizeCm === 5 ? 27 : sizeCm === 6 ? 33 : 39;
  const len = Math.max(1, text.trim().length);
  // Longitud útil de la curva (~352 u); reduce suavemente si el texto supera ~10 caracteres
  const maxFit = Math.floor(342 / (len * 0.67));
  return Math.max(15, Math.min(base, maxFit));
}

function CurvedSleeveSvgText({
  id,
  curve,
  text,
  sizeCm,
  dir,
  lightText = false,
}: {
  id: string;
  curve: SleeveCurve;
  text: string;
  sizeCm: 5 | 6 | 7;
  dir: "down" | "up";
  lightText?: boolean;
}) {
  const clean = text.trim().toUpperCase();
  if (!clean) return null;
  const d = sleeveCurvePath(curve, dir);
  const fontSize = fittedSleeveFontUnits(clean, sizeCm);

  return (
    <svg
      viewBox="0 0 1000 1000"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <path id={id} d={d} fill="none" />
      </defs>
      <text
        fill={lightText ? "#ffffff" : "#111318"}
        stroke={lightText ? "rgba(0,0,0,0.72)" : "none"}
        strokeWidth={lightText ? 3.5 : 0}
        paintOrder="stroke fill"
        fontSize={fontSize}
        fontWeight={900}
        letterSpacing={clean.length > 14 ? "1.2" : "2.4"}
        dominantBaseline="central"
        style={{ fontFamily: 'var(--font-sans), "SF Pro Display", Inter, Arial, sans-serif' }}
      >
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {clean}
        </textPath>
      </text>
    </svg>
  );
}

interface Props {
  product: CatalogProduct;
  customization: JacketCustomization;
  angle: TurntableAngle;
  onAngleChange: (next: TurntableAngle) => void;
}

/** Escenario principal de la chaqueta blanca limpia en 4 ángulos reales de estudio (Frente · 3/4 Manga Izq. ·
 *  Espalda lisa sin corte · 3/4 Manga Der.) + "Ver mi diseño" a escala 1:1 idéntica a la chaqueta blanca. */
export function JacketTryOn({ product, customization, angle, onAngleChange }: Props) {
  const uid = useId().replace(/:/g, "");
  const [showDesign, setShowDesign] = useState(false);
  const [dragDelta, setDragDelta] = useState(0);
  const dragStartRef = useRef<{ x: number; idx: number } | null>(null);

  const angleIdx = ANGLES.findIndex((a) => a.id === angle);
  const rank = getMilitaryRank(customization.rightChest.rankId);

  // 1. Escalas visuales ampliadas en frente (mantiene etiquetas reales 7 / 8 / 9 cm)
  const leftChestW =
    customization.leftChest.sizeCm === 7 ? "11.8%" : customization.leftChest.sizeCm === 8 ? "13.6%" : "15.5%";
  const rightChestLogoW =
    customization.rightChest.logoSizeCm === 7 ? "10.8%" : customization.rightChest.logoSizeCm === 8 ? "12.6%" : "14.4%";

  // 3. Espalda principal sin tope max-h para que 21 / 25 / 29 cm escalen claramente al tocar cada opción
  const backMainW =
    customization.back.sizeCm === 21 ? "23%" : customization.back.sizeCm === 25 ? "29.5%" : "36.5%";
  const backTextClass =
    customization.back.sizeCm === 21
      ? "text-[11px] sm:text-[12.5px]"
      : customization.back.sizeCm === 25
        ? "text-[13.5px] sm:text-[15.5px]"
        : "text-[16px] sm:text-[18.5px]";
  const backLowerW =
    customization.back.lowerSizeCm === 7 ? "10%" : customization.back.lowerSizeCm === 8 ? "12%" : "14%";

  // 4. Escudos de manga más grandes en las 3 opciones (6 / 7.5 / 9 cm) centrados dentro del bíceps sin sobresalir
  const leftSleeveLogoW =
    customization.leftSleeve.logoSizeCm === 6
      ? "8.4%"
      : customization.leftSleeve.logoSizeCm === 7.5
        ? "9.8%"
        : "11.2%";
  const rightSleeveLogoW =
    customization.rightSleeve.logoSizeCm === 6
      ? "8.4%"
      : customization.rightSleeve.logoSizeCm === 7.5
        ? "9.8%"
        : "11.2%";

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
  // Detecta si la chaqueta de diseño elegido es clara (ej. Sierra Nevada / Arena) para contraste del texto
  const isLightDesign = product.category === "Claros";

  // Coordenadas calibradas (pecho derecho ligeramente más centrado para que el nombre estándar nunca se salga)
  const chestCoords =
    angle === "front"
      ? { rx: "39.0%", ry: "31.0%", lx: "59.0%", ly: "31.0%", scale: 1 }
      : angle === "left"
        ? { rx: "33.6%", ry: "28.2%", lx: "54.2%", ly: "28.8%", scale: 0.96 }
        : angle === "right"
          ? { rx: "46.2%", ry: "28.2%", lx: "65.8%", ly: "28.8%", scale: 0.96 }
          : null;

  const rightNameLen = customization.rightChest.nameText.trim().length;
  const rightNameFontClass =
    rightNameLen > 16
      ? "text-[5.5px] sm:text-[6.2px]"
      : rightNameLen > 11
        ? "text-[6.2px] sm:text-[6.9px]"
        : "text-[6.8px] sm:text-[7.6px]";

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

      {/* Escenario cuadrado 1:1 — % CSS idéntico 1:1 entre maqueta blanca y "Ver mi diseño" */}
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
          {/* Las 4 vistas reales de la chaqueta blanca limpia */}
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

          {/* 5. "Ver mi diseño" calibrado exactamente al mismo tamaño y posición 1:1 que la chaqueta blanca */}
          {isDesignCard && product.frontImage && (
            <img
              src={product.frontImage}
              alt={`Diseño ${product.name}`}
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              style={{ transform: "translate(-1.2%, 2.4%) scale(1.046)" }}
            />
          )}

          {/* ================= CAPAS INTERACTIVAS CALIBRADAS ================= */}

          {/* 1. PECHO IZQUIERDO + PECHO DERECHO (Frente, 3/4 Izq./Der. y "Ver mi diseño") */}
          {chestCoords && (
            <div className="pointer-events-none absolute inset-0 z-20">
              {/* Pecho Izquierdo (lado derecho visual) — Logo principal ampliado (7 / 8 / 9 cm) */}
              {customization.leftChest.logoUrl && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: chestCoords.lx,
                    top: chestCoords.ly,
                    width: leftChestW,
                    height: leftChestW,
                    transform: `translate(-50%, -50%) scale(${chestCoords.scale})`,
                  }}
                >
                  <img
                    src={customization.leftChest.logoUrl}
                    alt="Logo pecho izquierdo"
                    className="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                  />
                </div>
              )}

              {/* Pecho Derecho (lado izquierdo visual) — Insignia FANB transparente (SIN caja negra) + Nombre estándar 1,3 cm */}
              {(rank.id !== "none" || customization.rightChest.nameText.trim()) && (
                <div
                  className="absolute flex flex-col items-center gap-[2px] text-center"
                  style={{
                    left: chestCoords.rx,
                    top: chestCoords.ry,
                    width: "15.5%",
                    transform: `translate(-50%, -50%) scale(${chestCoords.scale})`,
                  }}
                >
                  {rank.id !== "none" && (
                    <div className="flex items-center justify-center">
                      <RankInsignia rankId={rank.id} iconSize={9} />
                    </div>
                  )}
                  {customization.rightChest.nameText.trim() && (
                    <span
                      className={`max-w-full overflow-hidden text-ellipsis whitespace-nowrap font-extrabold uppercase leading-none tracking-[0.03em] ${rightNameFontClass} ${
                        isDesignCard && !isLightDesign
                          ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                          : "text-neutral-950"
                      }`}
                    >
                      {customization.rightChest.nameText.trim()}
                    </span>
                  )}
                </div>
              )}

              {/* Logo opcional en pecho derecho (dimensionado directamente relativo a la chaqueta) */}
              {customization.rightChest.logoUrl && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    left: chestCoords.rx,
                    top:
                      customization.rightChest.nameText.trim() || rank.id !== "none"
                        ? angle === "front"
                          ? "39.5%"
                          : "36.5%"
                        : chestCoords.ry,
                    width: rightChestLogoW,
                    height: rightChestLogoW,
                    transform: `translate(-50%, -50%) scale(${chestCoords.scale})`,
                  }}
                >
                  <img
                    src={customization.rightChest.logoUrl}
                    alt="Logo pecho derecho"
                    className="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                  />
                </div>
              )}
            </div>
          )}

          {/* 2. MANGA IZQUIERDA (Frente, "Ver mi diseño" y 3/4 Manga Izq.) */}
          {(angle === "front" || angle === "left") && (
            <>
              {customization.leftSleeve.logoUrl && (
                <div
                  className="pointer-events-none absolute z-20 flex items-center justify-center"
                  style={{
                    left: angle === "left" ? "76.2%" : "75.6%",
                    top: "35.4%",
                    width: leftSleeveLogoW,
                    height: leftSleeveLogoW,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <img
                    src={customization.leftSleeve.logoUrl}
                    alt="Escudo manga izquierda"
                    className="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                  />
                </div>
              )}
              <CurvedSleeveSvgText
                id={`${uid}-${angle}-ls`}
                curve={angle === "left" ? SLEEVE_CURVES["left-left"] : SLEEVE_CURVES["front-left"]}
                text={customization.leftSleeve.text}
                sizeCm={customization.leftSleeve.textSizeCm}
                dir={customization.leftSleeve.verticalDir}
                lightText={isDesignCard && !isLightDesign}
              />
            </>
          )}

          {/* 3. MANGA DERECHA (Frente, "Ver mi diseño" y 3/4 Manga Der.) */}
          {(angle === "front" || angle === "right") && (
            <>
              {customization.rightSleeve.logoUrl && (
                <div
                  className="pointer-events-none absolute z-20 flex items-center justify-center"
                  style={{
                    left: angle === "right" ? "22.6%" : "22.0%",
                    top: "35.4%",
                    width: rightSleeveLogoW,
                    height: rightSleeveLogoW,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <img
                    src={customization.rightSleeve.logoUrl}
                    alt="Escudo manga derecha"
                    className="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                  />
                </div>
              )}
              <CurvedSleeveSvgText
                id={`${uid}-${angle}-rs`}
                curve={angle === "right" ? SLEEVE_CURVES["right-right"] : SLEEVE_CURVES["front-right"]}
                text={customization.rightSleeve.text}
                sizeCm={customization.rightSleeve.textSizeCm}
                dir={customization.rightSleeve.verticalDir}
                lightText={isDesignCard && !isLightDesign}
              />
            </>
          )}

          {/* 4. VISTA ESPALDA LISA: Principal escalable 21/25/29 cm (SIN tope max-h) + Inferior + Mangas curvas */}
          {!isDesignCard && angle === "back" && (
            <>
              <div className="pointer-events-none absolute inset-0 z-20">
                {(customization.back.logoUrl || customization.back.text.trim()) && (
                  <div
                    className="absolute flex flex-col items-center gap-1 text-center"
                    style={{
                      left: "48.8%",
                      top: "38.0%",
                      width: backMainW,
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    {customization.back.logoUrl && (
                      <div className="flex w-full items-center justify-center" style={{ aspectRatio: "1 / 1" }}>
                        <img
                          src={customization.back.logoUrl}
                          alt="Logo espalda principal"
                          className="h-full w-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.24)]"
                        />
                      </div>
                    )}
                    {customization.back.text.trim() && (
                      <span
                        className={`max-w-full break-words font-black uppercase leading-tight tracking-[0.06em] text-neutral-950 ${backTextClass}`}
                      >
                        {customization.back.text.trim()}
                      </span>
                    )}
                  </div>
                )}

                {/* Zona inferior espalda (mantiene posición y proporción exactas aprobadas) */}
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
                        className="max-h-10 max-w-full object-contain drop-shadow"
                      />
                    )}
                    {customization.back.lowerText.trim() && (
                      <span className="whitespace-nowrap text-[8px] font-extrabold uppercase tracking-[0.06em] text-neutral-950 sm:text-[9px]">
                        {customization.back.lowerText.trim()}
                      </span>
                    )}
                  </div>
                )}

                {/* Escudos de manga en vista trasera (Manga Izq. a la izquierda, Manga Der. a la derecha) */}
                {customization.leftSleeve.logoUrl && (
                  <div
                    className="absolute flex items-center justify-center"
                    style={{
                      left: "21.8%",
                      top: "35.4%",
                      width: leftSleeveLogoW,
                      height: leftSleeveLogoW,
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <img src={customization.leftSleeve.logoUrl} alt="" className="h-full w-full object-contain" />
                  </div>
                )}
                {customization.rightSleeve.logoUrl && (
                  <div
                    className="absolute flex items-center justify-center"
                    style={{
                      left: "76.0%",
                      top: "35.4%",
                      width: rightSleeveLogoW,
                      height: rightSleeveLogoW,
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <img src={customization.rightSleeve.logoUrl} alt="" className="h-full w-full object-contain" />
                  </div>
                )}
              </div>

              <CurvedSleeveSvgText
                id={`${uid}-back-ls`}
                curve={SLEEVE_CURVES["back-left"]}
                text={customization.leftSleeve.text}
                sizeCm={customization.leftSleeve.textSizeCm}
                dir={customization.leftSleeve.verticalDir}
              />
              <CurvedSleeveSvgText
                id={`${uid}-back-rs`}
                curve={SLEEVE_CURVES["back-right"]}
                text={customization.rightSleeve.text}
                sizeCm={customization.rightSleeve.textSizeCm}
                dir={customization.rightSleeve.verticalDir}
              />
            </>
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

/** Dibuja soles, estrellas o jinetas FANB directamente sobre el canvas SIN fondo negro (efecto PNG transparente) */
function drawRankInsigniaCanvas(ctx: CanvasRenderingContext2D, rank: MilitaryRank, cx: number, cy: number, scale = 1) {
  if (rank.kind === "none" || rank.count <= 0) return;
  ctx.save();
  if (rank.kind === "chevron") {
    const w = 18 * scale;
    const step = 4 * scale;
    ctx.strokeStyle = "#d9a422";
    ctx.lineWidth = 2.2 * scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < rank.count; i++) {
      const y = cy - ((rank.count - 1) * step) / 2 + i * step;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, y + 3 * scale);
      ctx.lineTo(cx, y - 1.5 * scale);
      ctx.lineTo(cx + w / 2, y + 3 * scale);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const r = 5.5 * scale;
  const gap = 12.5 * scale;
  const startX = cx - ((rank.count - 1) * gap) / 2;

  for (let i = 0; i < rank.count; i++) {
    const x = startX + i * gap;
    ctx.save();
    ctx.translate(x, cy);
    if (rank.kind === "sun") {
      // Sol venezolano dorado limpio sin caja negra
      ctx.fillStyle = "#d9a422";
      for (let k = 0; k < 12; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 6);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.lineTo(r * 0.24, -r * 0.52);
        ctx.lineTo(-r * 0.24, -r * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = "#f3c64f";
      ctx.fill();
      ctx.strokeStyle = "#855a09";
      ctx.lineWidth = 0.7 * scale;
      ctx.stroke();
    } else {
      // Estrella de 5 puntas dorada o plateada sin caja negra
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rad = k % 2 === 0 ? r * 1.05 : r * 0.45;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = rank.kind === "star-silver" ? "#d5dde8" : "#f0bc38";
      ctx.fill();
      ctx.strokeStyle = rank.kind === "star-silver" ? "#475569" : "#7c5206";
      ctx.lineWidth = 0.8 * scale;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Dibuja texto siguiendo la curva Bezier exacta de la manga en el canvas del PDF (sin tocar el escudo) */
function drawCurvedSleeveTextCanvas(
  ctx: CanvasRenderingContext2D,
  S: number,
  curve: SleeveCurve,
  text: string,
  sizeCm: 5 | 6 | 7,
  dir: "down" | "up",
) {
  const clean = text.trim().toUpperCase().slice(0, 22);
  if (!clean) return;
  const k = S / 1000;
  const p0 = dir === "down" ? curve.p0 : curve.p2;
  const p1 = curve.p1;
  const p2 = dir === "down" ? curve.p2 : curve.p0;

  const fontUnits = fittedSleeveFontUnits(clean, sizeCm);
  const px = Math.max(8, Math.round(fontUnits * k));

  ctx.save();
  ctx.font = `900 ${px}px Arial, sans-serif`;
  ctx.fillStyle = "#111318";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Muestrea puntos a lo largo de la curva cuadrática para calcular longitud real
  const N = 80;
  const pts: { x: number; y: number; dist: number; ang: number }[] = [];
  let acc = 0;
  let prevX = p0[0] * k;
  let prevY = p0[1] * k;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const x = (u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]) * k;
    const y = (u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]) * k;
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    if (i > 0) acc += Math.hypot(x - prevX, y - prevY);
    pts.push({ x, y, dist: acc, ang: Math.atan2(dy, dx) });
    prevX = x;
    prevY = y;
  }

  const totalLen = acc;
  const letterSpacing = clean.length > 14 ? 0.8 : 1.5;
  const chars = Array.from(clean);
  const widths = chars.map((ch) => ctx.measureText(ch).width + letterSpacing);
  const textTotalW = widths.reduce((a, b) => a + b, 0);
  let cursor = Math.max(2, (totalLen - textTotalW) / 2);

  const sampleAt = (d: number) => {
    const clamped = Math.max(0, Math.min(totalLen, d));
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].dist >= clamped) return pts[i];
    }
    return pts[pts.length - 1];
  };

  for (let i = 0; i < chars.length; i++) {
    const half = widths[i] / 2;
    const pt = sampleAt(cursor + half);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.ang);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    cursor += widths[i];
  }
  ctx.restore();
}

/** Genera montajes fotográficos limpios (560×560 JPEG DataURL) de la chaqueta blanca oficial en los ángulos
 *  activos con coordenadas 100% idénticas a la vista previa en vivo. */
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

    const drawChest = async (rxP: number, ryP: number, lxP: number, lyP: number, scale = 1) => {
      const lcPct =
        customization.leftChest.sizeCm === 7 ? 0.118 : customization.leftChest.sizeCm === 8 ? 0.136 : 0.155;
      const lcS = S * lcPct * scale;
      await drawCenteredImg(customization.leftChest.logoUrl, S * lxP, S * lyP, lcS, lcS);

      const rx = S * rxP;
      const ry = S * ryP;
      const hasRank = rank.id !== "none";
      const cleanName = customization.rightChest.nameText.trim().toUpperCase().slice(0, 22);

      if (hasRank) {
        drawRankInsigniaCanvas(ctx, rank, rx, cleanName ? ry - 7 * scale : ry, scale * 0.9);
      }
      if (cleanName) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#111318";
        const namePx = Math.round((cleanName.length > 14 ? 7.5 : 8.5) * scale);
        ctx.font = `800 ${namePx}px Arial, sans-serif`;
        ctx.fillText(cleanName, rx, hasRank ? ry + 5 * scale : ry, S * 0.145 * scale);
      }
      if (customization.rightChest.logoUrl) {
        const rcPct =
          customization.rightChest.logoSizeCm === 7 ? 0.108 : customization.rightChest.logoSizeCm === 8 ? 0.126 : 0.144;
        const rcS = S * rcPct * scale;
        const logoY = cleanName || hasRank ? (ang === "front" ? S * 0.395 : S * 0.365) : ry;
        await drawCenteredImg(customization.rightChest.logoUrl, rx, logoY, rcS, rcS);
      }
    };

    const lsPct =
      customization.leftSleeve.logoSizeCm === 6 ? 0.084 : customization.leftSleeve.logoSizeCm === 7.5 ? 0.098 : 0.112;
    const rsPct =
      customization.rightSleeve.logoSizeCm === 6 ? 0.084 : customization.rightSleeve.logoSizeCm === 7.5 ? 0.098 : 0.112;

    if (ang === "front") {
      await drawChest(0.39, 0.31, 0.59, 0.31, 1);
      await drawCenteredImg(customization.leftSleeve.logoUrl, S * 0.756, S * 0.354, S * lsPct, S * lsPct);
      drawCurvedSleeveTextCanvas(
        ctx,
        S,
        SLEEVE_CURVES["front-left"],
        customization.leftSleeve.text,
        customization.leftSleeve.textSizeCm,
        customization.leftSleeve.verticalDir,
      );
      await drawCenteredImg(customization.rightSleeve.logoUrl, S * 0.22, S * 0.354, S * rsPct, S * rsPct);
      drawCurvedSleeveTextCanvas(
        ctx,
        S,
        SLEEVE_CURVES["front-right"],
        customization.rightSleeve.text,
        customization.rightSleeve.textSizeCm,
        customization.rightSleeve.verticalDir,
      );
    } else if (ang === "back") {
      const bmPct = customization.back.sizeCm === 21 ? 0.23 : customization.back.sizeCm === 25 ? 0.295 : 0.365;
      const bmS = S * bmPct;
      await drawCenteredImg(customization.back.logoUrl, S * 0.488, S * 0.38, bmS, bmS);
      if (customization.back.text.trim()) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#111318";
        ctx.font = `800 ${Math.round((customization.back.sizeCm / 25) * 18)}px Arial, sans-serif`;
        ctx.fillText(
          customization.back.text.trim().toUpperCase().slice(0, 26),
          S * 0.488,
          customization.back.logoUrl ? S * (0.38 + bmPct * 0.56) : S * 0.38,
        );
      }
      const blS = (customization.back.lowerSizeCm / 8) * 52;
      await drawCenteredImg(customization.back.lowerLogoUrl, S * 0.485, S * 0.835, blS, blS);
      if (customization.back.lowerText.trim()) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#111318";
        ctx.font = "800 10px Arial, sans-serif";
        ctx.fillText(
          customization.back.lowerText.trim().toUpperCase().slice(0, 22),
          S * 0.485,
          customization.back.lowerLogoUrl ? S * 0.885 : S * 0.835,
        );
      }
      await drawCenteredImg(customization.leftSleeve.logoUrl, S * 0.218, S * 0.354, S * lsPct, S * lsPct);
      drawCurvedSleeveTextCanvas(
        ctx,
        S,
        SLEEVE_CURVES["back-left"],
        customization.leftSleeve.text,
        customization.leftSleeve.textSizeCm,
        customization.leftSleeve.verticalDir,
      );
      await drawCenteredImg(customization.rightSleeve.logoUrl, S * 0.76, S * 0.354, S * rsPct, S * rsPct);
      drawCurvedSleeveTextCanvas(
        ctx,
        S,
        SLEEVE_CURVES["back-right"],
        customization.rightSleeve.text,
        customization.rightSleeve.textSizeCm,
        customization.rightSleeve.verticalDir,
      );
    } else if (ang === "left") {
      await drawChest(0.336, 0.282, 0.542, 0.288, 0.96);
      await drawCenteredImg(customization.leftSleeve.logoUrl, S * 0.762, S * 0.354, S * lsPct, S * lsPct);
      drawCurvedSleeveTextCanvas(
        ctx,
        S,
        SLEEVE_CURVES["left-left"],
        customization.leftSleeve.text,
        customization.leftSleeve.textSizeCm,
        customization.leftSleeve.verticalDir,
      );
    } else if (ang === "right") {
      await drawChest(0.462, 0.282, 0.658, 0.288, 0.96);
      await drawCenteredImg(customization.rightSleeve.logoUrl, S * 0.226, S * 0.354, S * rsPct, S * rsPct);
      drawCurvedSleeveTextCanvas(
        ctx,
        S,
        SLEEVE_CURVES["right-right"],
        customization.rightSleeve.text,
        customization.rightSleeve.textSizeCm,
        customization.rightSleeve.verticalDir,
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
