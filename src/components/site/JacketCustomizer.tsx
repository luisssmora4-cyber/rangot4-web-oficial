import { useRef, useState } from "react";
import { ArrowDownUp, ImagePlus, RotateCcw, Trash2 } from "lucide-react";
import { VENEZUELA_MILITARY_RANKS } from "@/data/militaryRanks";
import type { TurntableAngle } from "@/components/site/JacketTryOn";

export type ZoneId = "leftChest" | "rightChest" | "back" | "leftSleeve" | "rightSleeve";

export interface SleeveZone {
  logoUrl: string | null;
  logoName: string;
  logoSizeCm: 6 | 7.5 | 9;
  text: string;
  textSizeCm: 5 | 6 | 7;
  /** Lectura vertical a lo largo de la manga:
   *  - Manga izquierda estándar: hombro → muñeca ("down")
   *  - Manga derecha estándar: muñeca → hombro ("up") */
  verticalDir: "down" | "up";
}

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
  leftSleeve: SleeveZone;
  rightSleeve: SleeveZone;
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
    logoUrl: null,
    logoName: "",
    logoSizeCm: 7.5,
    text: "",
    textSizeCm: 6,
    verticalDir: "down",
  },
  rightSleeve: {
    logoUrl: null,
    logoName: "",
    logoSizeCm: 7.5,
    text: "",
    textSizeCm: 6,
    verticalDir: "up",
  },
};

const ZONES: { id: ZoneId; short: string; label: string; angle: TurntableAngle }[] = [
  { id: "leftChest", short: "Frente Izq.", label: "Frente Izquierdo · Logo principal", angle: "front" },
  { id: "rightChest", short: "Frente Der.", label: "Frente Derecho · Nombre / Grado / Logo", angle: "front" },
  { id: "back", short: "Espalda", label: "Espalda Principal + Zona Inferior", angle: "back" },
  { id: "leftSleeve", short: "Manga Izq.", label: "Manga Izquierda · Escudo + Texto vertical", angle: "left" },
  { id: "rightSleeve", short: "Manga Der.", label: "Manga Derecha · Escudo + Texto vertical", angle: "right" },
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
  onZoneFocus?: (angle: TurntableAngle) => void;
}

/** Personalizador interactivo de 5 zonas ubicado en la columna izquierda directamente debajo
 *  de la chaqueta blanca giratoria: permite cargar logos, nombres, grados FANB y en mangas
 *  combinar escudo/bandera superior (6–9 cm) + texto vertical a lo largo (5–7 cm) a la vez. */
export function JacketCustomizer({ value, onChange, onZoneFocus }: Props) {
  const [zone, setZone] = useState<ZoneId>("leftChest");
  const fileRef = useRef<HTMLInputElement>(null);
  const lowerFileRef = useRef<HTMLInputElement>(null);

  const selectZone = (z: ZoneId) => {
    setZone(z);
    const meta = ZONES.find((item) => item.id === z);
    if (meta) onZoneFocus?.(meta.angle);
  };

  const hasContent = (z: ZoneId) => {
    if (z === "leftChest") return Boolean(value.leftChest.logoUrl);
    if (z === "rightChest") return Boolean(value.rightChest.nameText.trim() || value.rightChest.logoUrl || value.rightChest.rankId !== "none");
    if (z === "back") return Boolean(value.back.logoUrl || value.back.text.trim() || value.back.lowerLogoUrl || value.back.lowerText.trim());
    if (z === "leftSleeve") return Boolean(value.leftSleeve.logoUrl || value.leftSleeve.text.trim());
    return Boolean(value.rightSleeve.logoUrl || value.rightSleeve.text.trim());
  };

  const activeZoneMeta = ZONES.find((z) => z.id === zone)!;

  return (
    <div className="rounded-[24px] border border-white/14 bg-[#0d0e13]/95 p-3.5 shadow-xl backdrop-blur-xl sm:p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#c5ff33]">
            Personalizar 5 zonas en la chaqueta
          </span>
          <p className="mt-0.5 text-[11px] text-white/55">
            Cada zona gira la chaqueta blanca arriba y muestra la ubicación exacta al instante.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(INITIAL_CUSTOMIZATION)}
          className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-white/60 transition hover:border-white/30 hover:text-white"
        >
          <RotateCcw className="size-3" /> Reiniciar
        </button>
      </div>

      {/* 5 pestañas de zona: Frente Izq., Frente Der., Espalda, Manga Izq., Manga Der. */}
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
        {ZONES.map((z) => {
          const active = zone === z.id;
          const filled = hasContent(z.id);
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => selectZone(z.id)}
              className={`relative flex items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-[10.5px] font-semibold transition ${
                active
                  ? "border-[#c5ff33] bg-[#c5ff33]/15 text-[#c5ff33]"
                  : "border-white/12 bg-black/45 text-white/70 hover:border-white/30 hover:text-white"
              }`}
            >
              <span className="truncate">{z.short}</span>
              {filled && <span className="size-1.5 shrink-0 rounded-full bg-[#c5ff33]" />}
            </button>
          );
        })}
      </div>

      {/* Controles de la zona seleccionada */}
      <div className="mt-3 space-y-3 rounded-2xl border border-white/10 bg-black/50 p-3 sm:p-3.5">
        <h4 className="text-xs font-bold text-white">{activeZoneMeta.label}</h4>

        {/* === ZONA 1: PECHO IZQUIERDO === */}
        {zone === "leftChest" && (
          <div className="space-y-2.5">
            <p className="text-[11px] leading-snug text-white/55">
              Ubicado en el pecho izquierdo superior (lado del corazón).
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
                Tamaño a proporción (7 cm – 9 cm)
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

        {/* === ZONA 2: PECHO DERECHO (Nombre 1,3 cm + Grado FANB + Logo opcional) === */}
        {zone === "rightChest" && (
          <div className="space-y-2.5">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-white/65">
                Nombre o apellido en pecho derecho (altura fija: 1,3 cm)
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
                Grado militar en Venezuela (encima del nombre)
              </span>
              <select
                value={value.rightChest.rankId}
                onChange={(e) =>
                  onChange({ ...value, rightChest: { ...value.rightChest, rankId: e.target.value } })
                }
                className="h-9 w-full rounded-xl border border-white/15 bg-[#121318] px-2.5 text-xs text-white focus:border-[#c5ff33] focus:outline-none"
              >
                <option value="none">Estándar (opcional · elegir grado)</option>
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
              <div className="flex flex-wrap items-center gap-1.5">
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
                      aria-label="Quitar logo pecho derecho"
                      className="p-1 text-white/50 hover:text-red-400"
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
          <div className="space-y-3">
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

            <div className="border-t border-white/10 pt-2.5">
              <span className="mb-1 block text-[11px] font-semibold text-white/75">
                Espalda inferior cerca del borde (7 cm – 9 cm)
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
                  placeholder="Ej. RANGOT4 / web"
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

        {/* === ZONAS 4 & 5: MANGAS (Escudo/Bandera superior + Texto vertical a lo largo SIMULTÁNEOS) === */}
        {(zone === "leftSleeve" || zone === "rightSleeve") && (() => {
          const isLeft = zone === "leftSleeve";
          const sleeve = isLeft ? value.leftSleeve : value.rightSleeve;
          const patch = (partial: Partial<SleeveZone>) =>
            onChange({
              ...value,
              [zone]: { ...sleeve, ...partial },
            });

          return (
            <div className="space-y-3">
              {/* Bloque A: Escudo / Bandera superior (6 – 9 cm) */}
              <div>
                <span className="mb-1.5 block text-[11px] font-semibold text-white/80">
                  1. Escudo o bandera superior (6 – 9 cm)
                </span>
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#c5ff33]/45 bg-[#c5ff33]/12 px-2.5 text-[11px] font-semibold text-[#c5ff33] hover:bg-[#c5ff33] hover:text-black"
                  >
                    <ImagePlus className="size-3.5" />
                    {sleeve.logoUrl ? "Cambiar escudo" : "Subir bandera / escudo"}
                  </button>
                  {sleeve.logoUrl && (
                    <button
                      type="button"
                      onClick={() => patch({ logoUrl: null, logoName: "" })}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/12 px-2 text-[11px] text-white/60 hover:text-red-400"
                    >
                      <Trash2 className="size-3" /> Quitar
                    </button>
                  )}
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {([6, 7.5, 9] as const).map((cm) => (
                    <button
                      key={cm}
                      type="button"
                      onClick={() => patch({ logoSizeCm: cm })}
                      className={`rounded-lg border py-1 text-[11px] font-semibold ${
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

              {/* Bloque B: Texto vertical a lo largo de la manga (5 – 7 cm) */}
              <div className="border-t border-white/10 pt-2.5">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-white/80">
                    2. Nombre o texto a lo largo de la {isLeft ? "manga izquierda" : "manga derecha"} (5 – 7 cm)
                  </span>
                  <input
                    type="text"
                    maxLength={22}
                    value={sleeve.text}
                    onChange={(e) => patch({ text: e.target.value })}
                    placeholder="Ej. VENEZUELA · RANGOT4"
                    className="h-8.5 w-full rounded-xl border border-white/15 bg-white/[0.05] px-3 text-xs font-semibold uppercase text-white placeholder:normal-case placeholder:font-normal placeholder:text-white/30 focus:border-[#c5ff33] focus:outline-none"
                  />
                </label>

                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {([5, 6, 7] as const).map((cm) => (
                    <button
                      key={cm}
                      type="button"
                      onClick={() => patch({ textSizeCm: cm })}
                      className={`rounded-lg border py-1 text-[11px] font-semibold ${
                        sleeve.textSizeCm === cm
                          ? "border-[#c5ff33] bg-[#c5ff33] text-black"
                          : "border-white/15 text-white/75"
                      }`}
                    >
                      {cm} cm
                    </button>
                  ))}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10.5px]">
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
              </div>
            </div>
          );
        })()}

        <p className="border-t border-white/8 pt-2 text-[10px] leading-snug text-white/45">
          Medidas en cm y montaje de los ángulos de la chaqueta blanca se incluyen automáticamente en tu Ficha PDF.
        </p>
      </div>
    </div>
  );
}
