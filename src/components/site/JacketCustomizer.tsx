import { useRef, useState } from "react";
import { ArrowDownUp, ImagePlus, RotateCcw, Trash2 } from "lucide-react";
import { RankInsignia, VENEZUELA_MILITARY_RANKS } from "@/data/militaryRanks";
import { asset } from "@/lib/utils";

export type ZoneId = "leftChest" | "rightChest" | "back" | "leftSleeve" | "rightSleeve";

export interface JacketCustomization {
  leftChest: {
    logoUrl: string | null;
    logoName: string;
    sizeCm: 7 | 8 | 9;
  };
  rightChest: {
    nameText: string;
    rankId: string;
    logoUrl: string | null;
    logoName: string;
    logoSizeCm: 7 | 8 | 9;
  };
  back: {
    logoUrl: string | null;
    logoName: string;
    text: string;
    sizeCm: 21 | 25 | 29;
    lowerLogoUrl: string | null;
    lowerLogoName: string;
    lowerText: string;
    lowerSizeCm: 7 | 8 | 9;
  };
  leftSleeve: {
    mode: "logo" | "text";
    logoUrl: string | null;
    logoName: string;
    logoSizeCm: 6 | 7.5 | 9;
    text: string;
    textSizeCm: 5 | 6 | 7;
    /** Estándar textil manga izquierda: lectura de hombro hacia muñeca (arriba → abajo) */
    verticalDir: "down" | "up";
  };
  rightSleeve: {
    mode: "logo" | "text";
    logoUrl: string | null;
    logoName: string;
    logoSizeCm: 6 | 7.5 | 9;
    text: string;
    textSizeCm: 5 | 6 | 7;
    /** Estándar textil manga derecha: lectura de muñeca hacia hombro (abajo → arriba) */
    verticalDir: "up" | "down";
  };
}

export const INITIAL_CUSTOMIZATION: JacketCustomization = {
  leftChest: { logoUrl: null, logoName: "", sizeCm: 8 },
  rightChest: { nameText: "", rankId: "none", logoUrl: null, logoName: "", logoSizeCm: 7 },
  back: {
    logoUrl: null,
    logoName: "",
    text: "",
    sizeCm: 25,
    lowerLogoUrl: null,
    lowerLogoName: "",
    lowerText: "",
    lowerSizeCm: 8,
  },
  leftSleeve: {
    mode: "logo",
    logoUrl: null,
    logoName: "",
    logoSizeCm: 7.5,
    text: "",
    textSizeCm: 6,
    verticalDir: "down",
  },
  rightSleeve: {
    mode: "logo",
    logoUrl: null,
    logoName: "",
    logoSizeCm: 7.5,
    text: "",
    textSizeCm: 6,
    verticalDir: "up",
  },
};

const ZONES: { id: ZoneId; short: string; label: string; view: "front" | "back" }[] = [
  { id: "leftChest", short: "Frente Izq.", label: "Frente Izquierdo (Logo)", view: "front" },
  { id: "rightChest", short: "Frente Der.", label: "Frente Derecho (Nombre / Grado / Logo)", view: "front" },
  { id: "back", short: "Espalda", label: "Espalda + Zona Inferior", view: "back" },
  { id: "leftSleeve", short: "Manga Izq.", label: "Manga Izquierda", view: "front" },
  { id: "rightSleeve", short: "Manga Der.", label: "Manga Derecha", view: "front" },
];

const RANK_GROUPS = Array.from(new Set(VENEZUELA_MILITARY_RANKS.filter((r) => r.id !== "none").map((r) => r.group)));

function readImageAsDataUrl(file: File, onLoad: (url: string, name: string) => void) {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") onLoad(reader.result, file.name);
  };
  reader.readAsDataURL(file);
}

interface Props {
  value: JacketCustomization;
  onChange: (next: JacketCustomization) => void;
}

/** Personalizador interactivo de 5 zonas con previsualización proporcional real sobre maqueta neutra RangoT4 */
export function JacketCustomizer({ value, onChange }: Props) {
  const [zone, setZone] = useState<ZoneId>("leftChest");
  const [view, setView] = useState<"front" | "back">("front");
  const fileRef = useRef<HTMLInputElement>(null);
  const lowerFileRef = useRef<HTMLInputElement>(null);

  const selectZone = (z: ZoneId) => {
    setZone(z);
    setView(z === "back" ? "back" : "front");
  };

  const hasContent = (z: ZoneId) => {
    if (z === "leftChest") return Boolean(value.leftChest.logoUrl);
    if (z === "rightChest") return Boolean(value.rightChest.nameText.trim() || value.rightChest.logoUrl || value.rightChest.rankId !== "none");
    if (z === "back") return Boolean(value.back.logoUrl || value.back.text.trim() || value.back.lowerLogoUrl || value.back.lowerText.trim());
    if (z === "leftSleeve") return Boolean(value.leftSleeve.logoUrl || value.leftSleeve.text.trim());
    return Boolean(value.rightSleeve.logoUrl || value.rightSleeve.text.trim());
  };

  // Escalas proporcionales reales respecto al ancho del torso (~56 cm = 57% de la imagen)
  const cmToChestPct = (cm: 7 | 8 | 9) => (cm === 7 ? 11.2 : cm === 8 ? 13 : 14.8);
  const cmToBackPct = (cm: 21 | 25 | 29) => (cm === 21 ? 33 : cm === 25 ? 40 : 47);
  const cmToSleeveLogoPct = (cm: 6 | 7.5 | 9) => (cm === 6 ? 7.2 : cm === 7.5 ? 8.8 : 10.4);
  const cmToSleeveTextPx = (cm: 5 | 6 | 7) => (cm === 5 ? 9.5 : cm === 6 ? 11 : 12.5);

  const activeZoneMeta = ZONES.find((z) => z.id === zone)!;

  return (
    <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#c5ff33]">
            Personalización de logos y nombres · 5 zonas
          </span>
          <p className="mt-0.5 text-[11.5px] text-white/55">
            Sube tus logos o escribe nombres/grados y mira la proporción real al instante.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(INITIAL_CUSTOMIZATION)}
          className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-white/60 transition hover:border-white/30 hover:text-white"
        >
          <RotateCcw className="size-3" /> Reiniciar zonas
        </button>
      </div>

      {/* 5 cuadros seleccionables: Frente Izquierdo, Frente Derecho, Espalda, Manga Izquierda, Manga Derecha */}
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
        {ZONES.map((z) => {
          const active = zone === z.id;
          const filled = hasContent(z.id);
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => selectZone(z.id)}
              className={`relative flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition ${
                active
                  ? "border-[#c5ff33] bg-[#c5ff33]/15 text-[#c5ff33]"
                  : "border-white/12 bg-black/40 text-white/70 hover:border-white/30 hover:text-white"
              }`}
            >
              <span className="truncate">{z.short}</span>
              {filled && <span className="size-1.5 shrink-0 rounded-full bg-[#c5ff33]" />}
            </button>
          );
        })}
      </div>

      {/* Contenedor dividido: Maqueta interactiva en vivo + Controles de la zona activa */}
      <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-[230px_1fr]">
        {/* PREVISUALIZACIÓN EN VIVO SOBRE CHAQUETA BLANCA / FONDO GRIS NEUTRO */}
        <div className="flex flex-col items-center">
          <div className="relative aspect-[590/860] w-full max-w-[235px] overflow-hidden rounded-2xl border border-white/15 bg-[#e8eaee] shadow-inner select-none">
            <img
              src={asset(view === "front" ? "images/customizer/chq_base_frente.webp" : "images/customizer/chq_base_espalda.webp")}
              alt={view === "front" ? "Previsualización frente de chaqueta" : "Previsualización espalda de chaqueta"}
              draggable={false}
              className="h-full w-full object-contain"
            />

            {/* OVERLAYS DE VISTA FRONTAL */}
            {view === "front" && (
              <>
                {/* 1. PECHO IZQUIERDO (lado derecho en la foto frontal) */}
                <div
                  style={{
                    left: "63.5%",
                    top: "38.5%",
                    width: `${cmToChestPct(value.leftChest.sizeCm)}%`,
                  }}
                  onClick={() => selectZone("leftChest")}
                  title="Frente Izquierdo"
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center aspect-square rounded transition ${
                    zone === "leftChest"
                      ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/18"
                      : value.leftChest.logoUrl
                        ? ""
                        : "border border-dashed border-neutral-400/50"
                  }`}
                >
                  {value.leftChest.logoUrl ? (
                    <img
                      src={value.leftChest.logoUrl}
                      alt="Logo pecho izquierdo"
                      className="h-full w-full object-contain mix-blend-multiply drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]"
                    />
                  ) : (
                    <span className="text-[7px] font-bold uppercase tracking-wider text-neutral-500/80">Logo</span>
                  )}
                </div>

                {/* 2. PECHO DERECHO (lado izquierdo en la foto frontal): Grado Militar + Nombre 1,3 cm + Logo opcional */}
                <div
                  style={{
                    left: "35.5%",
                    top: "38.5%",
                    width: "24%",
                  }}
                  onClick={() => selectZone("rightChest")}
                  title="Frente Derecho"
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex flex-col items-center justify-center gap-0.5 rounded px-0.5 py-1 transition ${
                    zone === "rightChest"
                      ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/18"
                      : value.rightChest.nameText || value.rightChest.logoUrl || value.rightChest.rankId !== "none"
                        ? ""
                        : "border border-dashed border-neutral-400/50"
                  }`}
                >
                  {value.rightChest.logoUrl && (
                    <img
                      src={value.rightChest.logoUrl}
                      alt="Logo pecho derecho"
                      style={{ width: `${(cmToChestPct(value.rightChest.logoSizeCm) / 24) * 100}%` }}
                      className="max-h-7 object-contain mix-blend-multiply"
                    />
                  )}
                  {value.rightChest.rankId !== "none" && (
                    <RankInsignia rankId={value.rightChest.rankId} iconSize={9} />
                  )}
                  {value.rightChest.nameText.trim() ? (
                    <span className="max-w-full whitespace-nowrap text-center text-[6.8px] font-extrabold uppercase tracking-[0.04em] leading-none text-neutral-900">
                      {value.rightChest.nameText.trim()}
                    </span>
                  ) : (
                    !value.rightChest.logoUrl &&
                    value.rightChest.rankId === "none" && (
                      <span className="text-[7px] font-bold uppercase tracking-wider text-neutral-500/80">Nombre</span>
                    )
                  )}
                </div>

                {/* 4. MANGA IZQUIERDA (lado derecho exterior en la foto frontal) */}
                {value.leftSleeve.mode === "logo" ? (
                  <div
                    style={{
                      left: "86.5%",
                      top: "41.5%",
                      width: `${cmToSleeveLogoPct(value.leftSleeve.logoSizeCm)}%`,
                    }}
                    onClick={() => selectZone("leftSleeve")}
                    title="Manga Izquierda (Bandera / Logo)"
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rotate-[4deg] cursor-pointer flex items-center justify-center aspect-square rounded transition ${
                      zone === "leftSleeve"
                        ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/18"
                        : value.leftSleeve.logoUrl
                          ? ""
                          : "border border-dashed border-neutral-400/40"
                    }`}
                  >
                    {value.leftSleeve.logoUrl ? (
                      <img
                        src={value.leftSleeve.logoUrl}
                        alt="Logo manga izquierda"
                        className="h-full w-full object-contain mix-blend-multiply"
                      />
                    ) : (
                      <span className="text-[6px] font-bold uppercase text-neutral-500/70">M. Izq</span>
                    )}
                  </div>
                ) : (
                  <div
                    style={{ left: "87.5%", top: "56%" }}
                    onClick={() => selectZone("leftSleeve")}
                    title="Manga Izquierda (Texto vertical)"
                    className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center h-[35%] w-[9%] rounded transition ${
                      zone === "leftSleeve" ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/18" : ""
                    }`}
                  >
                    <span
                      style={{
                        fontSize: `${cmToSleeveTextPx(value.leftSleeve.textSizeCm)}px`,
                        transform: value.leftSleeve.verticalDir === "down" ? "rotate(90deg)" : "rotate(-90deg)",
                      }}
                      className="whitespace-nowrap font-black uppercase tracking-[0.14em] text-neutral-900"
                    >
                      {value.leftSleeve.text.trim() || "MANGA IZQ"}
                    </span>
                  </div>
                )}

                {/* 5. MANGA DERECHA (lado izquierdo exterior en la foto frontal) */}
                {value.rightSleeve.mode === "logo" ? (
                  <div
                    style={{
                      left: "13.2%",
                      top: "41.5%",
                      width: `${cmToSleeveLogoPct(value.rightSleeve.logoSizeCm)}%`,
                    }}
                    onClick={() => selectZone("rightSleeve")}
                    title="Manga Derecha (Bandera / Logo)"
                    className={`absolute -translate-x-1/2 -translate-y-1/2 -rotate-[4deg] cursor-pointer flex items-center justify-center aspect-square rounded transition ${
                      zone === "rightSleeve"
                        ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/18"
                        : value.rightSleeve.logoUrl
                          ? ""
                          : "border border-dashed border-neutral-400/40"
                    }`}
                  >
                    {value.rightSleeve.logoUrl ? (
                      <img
                        src={value.rightSleeve.logoUrl}
                        alt="Logo manga derecha"
                        className="h-full w-full object-contain mix-blend-multiply"
                      />
                    ) : (
                      <span className="text-[6px] font-bold uppercase text-neutral-500/70">M. Der</span>
                    )}
                  </div>
                ) : (
                  <div
                    style={{ left: "12.2%", top: "56%" }}
                    onClick={() => selectZone("rightSleeve")}
                    title="Manga Derecha (Texto vertical)"
                    className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center h-[35%] w-[9%] rounded transition ${
                      zone === "rightSleeve" ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/18" : ""
                    }`}
                  >
                    <span
                      style={{
                        fontSize: `${cmToSleeveTextPx(value.rightSleeve.textSizeCm)}px`,
                        transform: value.rightSleeve.verticalDir === "up" ? "rotate(-90deg)" : "rotate(90deg)",
                      }}
                      className="whitespace-nowrap font-black uppercase tracking-[0.14em] text-neutral-900"
                    >
                      {value.rightSleeve.text.trim() || "MANGA DER"}
                    </span>
                  </div>
                )}
              </>
            )}

            {/* OVERLAYS DE VISTA ESPALDA */}
            {view === "back" && (
              <>
                {/* Espalda Principal (21 / 25 / 29 cm) */}
                <div
                  style={{
                    left: "49.5%",
                    top: "45%",
                    width: `${cmToBackPct(value.back.sizeCm)}%`,
                  }}
                  onClick={() => selectZone("back")}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex min-h-[58px] flex-col items-center justify-center gap-1 rounded p-1 transition ${
                    zone === "back" ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/16" : ""
                  }`}
                >
                  {value.back.logoUrl ? (
                    <img
                      src={value.back.logoUrl}
                      alt="Logo espalda principal"
                      className="max-h-24 w-full object-contain mix-blend-multiply"
                    />
                  ) : null}
                  {value.back.text.trim() ? (
                    <span className="w-full break-words text-center text-[10px] font-black uppercase tracking-[0.1em] leading-tight text-neutral-900">
                      {value.back.text.trim()}
                    </span>
                  ) : (
                    !value.back.logoUrl && (
                      <span className="text-[8px] font-bold uppercase tracking-widest text-neutral-500/80">
                        Espalda ({value.back.sizeCm} cm)
                      </span>
                    )
                  )}
                </div>

                {/* Parte Inferior Espalda (7 / 8 / 9 cm) */}
                <div
                  style={{
                    left: "49.5%",
                    top: "84.5%",
                    width: `${cmToChestPct(value.back.lowerSizeCm)}%`,
                  }}
                  onClick={() => selectZone("back")}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex min-h-[22px] flex-col items-center justify-center rounded p-0.5 transition ${
                    zone === "back" ? "ring-1 ring-[#76a800] ring-dashed bg-[#c5ff33]/14" : ""
                  }`}
                >
                  {value.back.lowerLogoUrl ? (
                    <img
                      src={value.back.lowerLogoUrl}
                      alt="Logo espalda inferior"
                      className="max-h-7 w-full object-contain mix-blend-multiply"
                    />
                  ) : value.back.lowerText.trim() ? (
                    <span className="truncate text-center text-[7px] font-bold uppercase tracking-wider text-neutral-800">
                      {value.back.lowerText.trim()}
                    </span>
                  ) : (
                    <span className="text-[6px] font-semibold uppercase text-neutral-500/75">
                      Inf. {value.back.lowerSizeCm} cm
                    </span>
                  )}
                </div>
              </>
            )}

            {/* Etiqueta flotante de escala proporcional */}
            <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between rounded-full bg-black/75 px-2.5 py-1 text-[9.5px] font-semibold text-white backdrop-blur">
              <span>{view === "front" ? "Vista Frente" : "Vista Espalda"}</span>
              <span className="text-[#c5ff33]">{activeZoneMeta.short}</span>
            </div>
          </div>

          {/* Toggle manual Frente / Espalda */}
          <div className="mt-2 flex items-center gap-1.5 rounded-full border border-white/12 bg-black/50 p-0.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => setView("front")}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                view === "front" ? "bg-white text-black" : "text-white/65 hover:text-white"
              }`}
            >
              Frente
            </button>
            <button
              type="button"
              onClick={() => setView("back")}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                view === "back" ? "bg-white text-black" : "text-white/65 hover:text-white"
              }`}
            >
              Espalda
            </button>
          </div>
        </div>

        {/* CONTROLES DE LA ZONA SELECCIONADA */}
        <div className="flex flex-col justify-between space-y-3 rounded-xl border border-white/10 bg-black/45 p-3.5">
          <div>
            <h4 className="text-xs font-bold text-white">{activeZoneMeta.label}</h4>

            {/* === ZONA 1: PECHO IZQUIERDO === */}
            {zone === "leftChest" && (
              <div className="mt-3 space-y-3">
                <p className="text-[11px] leading-snug text-white/55">
                  El lado izquierdo siempre lleva el logotipo principal institucional o de marca.
                </p>

                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        readImageAsDataUrl(f, (url, name) =>
                          onChange({ ...value, leftChest: { ...value.leftChest, logoUrl: url, logoName: name } }),
                        );
                      }
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#c5ff33]/45 bg-[#c5ff33]/12 px-3 text-xs font-semibold text-[#c5ff33] transition hover:bg-[#c5ff33] hover:text-black"
                    >
                      <ImagePlus className="size-3.5" />
                      {value.leftChest.logoUrl ? "Cambiar logo" : "Subir logo (PNG / JPG)"}
                    </button>
                    {value.leftChest.logoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({ ...value, leftChest: { ...value.leftChest, logoUrl: null, logoName: "" } })
                        }
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/12 px-2.5 text-[11px] text-white/60 hover:border-red-400/50 hover:text-red-400"
                      >
                        <Trash2 className="size-3" /> Quitar
                      </button>
                    )}
                  </div>
                  {value.leftChest.logoName && (
                    <p className="mt-1 truncate text-[10.5px] text-white/50">Archivo: {value.leftChest.logoName}</p>
                  )}
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-medium text-white/65">
                    Tamaño del logo a proporción (7 cm – 9 cm)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([7, 8, 9] as const).map((cm) => (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => onChange({ ...value, leftChest: { ...value.leftChest, sizeCm: cm } })}
                        className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                          value.leftChest.sizeCm === cm
                            ? "border-[#c5ff33] bg-[#c5ff33] text-black"
                            : "border-white/15 bg-white/[0.04] text-white/75 hover:border-white/35"
                        }`}
                      >
                        {cm} cm
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* === ZONA 2: PECHO DERECHO (Nombre 1,3 cm + Grado Militar Venezuela + Logo opcional) === */}
            {zone === "rightChest" && (
              <div className="mt-3 space-y-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-white/65">
                    Nombre o apellido en pecho derecho (altura fija: 1,3 cm a proporción)
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={value.rightChest.nameText}
                    onChange={(e) =>
                      onChange({ ...value, rightChest: { ...value.rightChest, nameText: e.target.value } })
                    }
                    placeholder="Ej. CAP. MENDOZA · L. MORA"
                    className="h-9 w-full rounded-xl border border-white/15 bg-white/[0.05] px-3 text-xs font-semibold uppercase text-white placeholder:normal-case placeholder:font-normal placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-white/65">
                    Grado militar en Venezuela (soles, estrellas o jinetas encima del nombre)
                  </span>
                  <select
                    value={value.rightChest.rankId}
                    onChange={(e) =>
                      onChange({ ...value, rightChest: { ...value.rightChest, rankId: e.target.value } })
                    }
                    className="h-9 w-full rounded-xl border border-white/15 bg-[#121318] px-2.5 text-xs text-white focus:border-[#c5ff33] focus:outline-none"
                  >
                    <option value="none">Sin grado militar</option>
                    {RANK_GROUPS.map((grp) => (
                      <optgroup key={grp} label={grp}>
                        {VENEZUELA_MILITARY_RANKS.filter((r) => r.group === grp).map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>

                {/* Opción adicional de logo en pecho derecho */}
                <div className="border-t border-white/10 pt-2.5">
                  <span className="mb-1.5 block text-[11px] font-medium text-white/60">
                    Logo opcional en pecho derecho (7 – 9 cm)
                  </span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        readImageAsDataUrl(f, (url, name) =>
                          onChange({ ...value, rightChest: { ...value.rightChest, logoUrl: url, logoName: name } }),
                        );
                      }
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/18 bg-white/[0.05] px-2.5 text-[11px] font-semibold text-white/85 hover:border-[#c5ff33]/60 hover:text-[#c5ff33]"
                    >
                      <ImagePlus className="size-3.5" />
                      {value.rightChest.logoUrl ? "Cambiar logo" : "Subir logo aquí"}
                    </button>
                    {value.rightChest.logoUrl && (
                      <>
                        {([7, 8, 9] as const).map((cm) => (
                          <button
                            key={cm}
                            type="button"
                            onClick={() =>
                              onChange({ ...value, rightChest: { ...value.rightChest, logoSizeCm: cm } })
                            }
                            className={`rounded-lg border px-2 py-1 text-[10.5px] font-semibold ${
                              value.rightChest.logoSizeCm === cm
                                ? "border-[#c5ff33] bg-[#c5ff33] text-black"
                                : "border-white/15 text-white/70"
                            }`}
                          >
                            {cm} cm
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            onChange({ ...value, rightChest: { ...value.rightChest, logoUrl: null, logoName: "" } })
                          }
                          className="text-[11px] text-white/50 hover:text-red-400"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* === ZONA 3: ESPALDA (21 – 29 cm) + ZONA INFERIOR (7 – 9 cm) === */}
            {zone === "back" && (
              <div className="mt-3 space-y-3">
                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-white/80">
                    Espalda principal (21 cm – 29 cm a proporción)
                  </span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        readImageAsDataUrl(f, (url, name) =>
                          onChange({ ...value, back: { ...value.back, logoUrl: url, logoName: name } }),
                        );
                      }
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#c5ff33]/45 bg-[#c5ff33]/12 px-2.5 text-[11px] font-semibold text-[#c5ff33] hover:bg-[#c5ff33] hover:text-black"
                    >
                      <ImagePlus className="size-3.5" />
                      {value.back.logoUrl ? "Cambiar logo espalda" : "Subir logo espalda"}
                    </button>
                    {value.back.logoUrl && (
                      <button
                        type="button"
                        onClick={() => onChange({ ...value, back: { ...value.back, logoUrl: null, logoName: "" } })}
                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/12 px-2 text-[11px] text-white/60 hover:text-red-400"
                      >
                        <Trash2 className="size-3" /> Quitar
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={32}
                    value={value.back.text}
                    onChange={(e) => onChange({ ...value, back: { ...value.back, text: e.target.value } })}
                    placeholder="Texto o nombre en espalda (opcional)…"
                    className="mt-2 h-8.5 w-full rounded-xl border border-white/15 bg-white/[0.05] px-3 text-xs text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {([21, 25, 29] as const).map((cm) => (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => onChange({ ...value, back: { ...value.back, sizeCm: cm } })}
                        className={`rounded-xl border py-1 text-xs font-semibold transition ${
                          value.back.sizeCm === cm
                            ? "border-[#c5ff33] bg-[#c5ff33] text-black"
                            : "border-white/15 bg-white/[0.04] text-white/75"
                        }`}
                      >
                        {cm} cm
                      </button>
                    ))}
                  </div>
                </div>

                {/* Zona inferior espalda (7 – 9 cm) */}
                <div className="border-t border-white/10 pt-2.5">
                  <span className="mb-1 block text-[11px] font-semibold text-white/75">
                    Espalda inferior (7 cm – 9 cm a proporción)
                  </span>
                  <input
                    ref={lowerFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        readImageAsDataUrl(f, (url, name) =>
                          onChange({ ...value, back: { ...value.back, lowerLogoUrl: url, lowerLogoName: name } }),
                        );
                      }
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => lowerFileRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[11px] text-white/80 hover:border-[#c5ff33]/60 hover:text-[#c5ff33]"
                    >
                      <ImagePlus className="size-3" />
                      {value.back.lowerLogoUrl ? "Cambiar" : "Subir logo"}
                    </button>
                    <input
                      type="text"
                      maxLength={22}
                      value={value.back.lowerText}
                      onChange={(e) => onChange({ ...value, back: { ...value.back, lowerText: e.target.value } })}
                      placeholder="O texto corto (ej. web)"
                      className="h-8 min-w-[110px] flex-1 rounded-xl border border-white/15 bg-white/[0.04] px-2.5 text-[11px] text-white placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                    />
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {([7, 8, 9] as const).map((cm) => (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => onChange({ ...value, back: { ...value.back, lowerSizeCm: cm } })}
                        className={`rounded-lg border py-1 text-[11px] font-semibold ${
                          value.back.lowerSizeCm === cm
                            ? "border-[#c5ff33] bg-[#c5ff33] text-black"
                            : "border-white/15 text-white/70"
                        }`}
                      >
                        {cm} cm
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* === ZONAS 4 & 5: MANGA IZQUIERDA Y MANGA DERECHA === */}
            {(zone === "leftSleeve" || zone === "rightSleeve") && (() => {
              const isLeft = zone === "leftSleeve";
              const sleeve = isLeft ? value.leftSleeve : value.rightSleeve;
              const patch = (partial: Partial<typeof sleeve>) =>
                onChange({
                  ...value,
                  [zone]: { ...sleeve, ...partial },
                });

              return (
                <div className="mt-3 space-y-3">
                  {/* Modo: Bandera/Logo vs Nombre vertical a lo largo */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => patch({ mode: "logo" })}
                      className={`rounded-xl border py-1.5 text-[11px] font-semibold transition ${
                        sleeve.mode === "logo"
                          ? "border-[#c5ff33] bg-[#c5ff33]/15 text-[#c5ff33]"
                          : "border-white/12 bg-white/[0.03] text-white/65"
                      }`}
                    >
                      Bandera / Logo (6–9 cm)
                    </button>
                    <button
                      type="button"
                      onClick={() => patch({ mode: "text" })}
                      className={`rounded-xl border py-1.5 text-[11px] font-semibold transition ${
                        sleeve.mode === "text"
                          ? "border-[#c5ff33] bg-[#c5ff33]/15 text-[#c5ff33]"
                          : "border-white/12 bg-white/[0.03] text-white/65"
                      }`}
                    >
                      Nombre a lo largo (5–7 cm)
                    </button>
                  </div>

                  {sleeve.mode === "logo" ? (
                    <>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) readImageAsDataUrl(f, (url, name) => patch({ logoUrl: url, logoName: name }));
                          e.target.value = "";
                        }}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#c5ff33]/45 bg-[#c5ff33]/12 px-3 text-xs font-semibold text-[#c5ff33] hover:bg-[#c5ff33] hover:text-black"
                        >
                          <ImagePlus className="size-3.5" />
                          {sleeve.logoUrl ? "Cambiar bandera/logo" : "Subir bandera o logo"}
                        </button>
                        {sleeve.logoUrl && (
                          <button
                            type="button"
                            onClick={() => patch({ logoUrl: null, logoName: "" })}
                            className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/12 px-2.5 text-[11px] text-white/60 hover:text-red-400"
                          >
                            <Trash2 className="size-3" /> Quitar
                          </button>
                        )}
                      </div>
                      <div>
                        <span className="mb-1.5 block text-[11px] text-white/65">
                          Ancho a proporción (6 cm – 9 cm)
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {([6, 7.5, 9] as const).map((cm) => (
                            <button
                              key={cm}
                              type="button"
                              onClick={() => patch({ logoSizeCm: cm })}
                              className={`rounded-xl border py-1.5 text-xs font-semibold ${
                                sleeve.logoSizeCm === cm
                                  ? "border-[#c5ff33] bg-[#c5ff33] text-black"
                                  : "border-white/15 text-white/75"
                              }`}
                            >
                              {cm} cm
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <label className="block">
                        <span className="mb-1 block text-[11px] text-white/65">
                          Texto a lo largo de la {isLeft ? "manga izquierda" : "manga derecha"}
                        </span>
                        <input
                          type="text"
                          maxLength={22}
                          value={sleeve.text}
                          onChange={(e) => patch({ text: e.target.value })}
                          placeholder="Ej. VENEZUELA · RANGOT4"
                          className="h-9 w-full rounded-xl border border-white/15 bg-white/[0.05] px-3 text-xs font-semibold uppercase text-white placeholder:normal-case placeholder:font-normal placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                        />
                      </label>

                      <div>
                        <span className="mb-1.5 block text-[11px] text-white/65">
                          Ancho de letra a lo largo (5 cm – 7 cm a proporción)
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {([5, 6, 7] as const).map((cm) => (
                            <button
                              key={cm}
                              type="button"
                              onClick={() => patch({ textSizeCm: cm })}
                              className={`rounded-xl border py-1.5 text-xs font-semibold ${
                                sleeve.textSizeCm === cm
                                  ? "border-[#c5ff33] bg-[#c5ff33] text-black"
                                  : "border-white/15 text-white/75"
                              }`}
                            >
                              {cm} cm
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Regla técnica real de lectura según lado de la manga */}
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-[10.5px]">
                        <span className="text-white/70">
                          Lectura:{" "}
                          <strong className="text-[#c5ff33]">
                            {sleeve.verticalDir === "down" ? "Hombro → Muñeca (↓)" : "Muñeca → Hombro (↑)"}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => patch({ verticalDir: sleeve.verticalDir === "down" ? "up" : "down" })}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-white/80 hover:border-[#c5ff33] hover:text-[#c5ff33]"
                        >
                          <ArrowDownUp className="size-2.5" /> Invertir
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })()}
          </div>

          <p className="border-t border-white/8 pt-2 text-[10.5px] leading-snug text-white/45">
            Todas las ubicaciones y medidas en centímetros se incluirán automáticamente en tu Ficha Técnica PDF.
          </p>
        </div>
      </div>
    </div>
  );
}
