import React from "react";

export type RankKind = "none" | "sun" | "star-gold" | "star-silver" | "chevron";

export interface MilitaryRank {
  id: string;
  label: string;
  shortLabel: string;
  group: string;
  kind: RankKind;
  count: number;
  withStar?: boolean;
}

/** Grados militares oficiales de la Fuerza Armada Nacional Bolivariana (Venezuela) */
export const VENEZUELA_MILITARY_RANKS: MilitaryRank[] = [
  { id: "none", label: "Sin grado militar", shortLabel: "", group: "General", kind: "none", count: 0 },

  // Oficiales Generales / Almirantes (Soles Dorados)
  {
    id: "gj",
    label: "General en Jefe / Almirante en Jefe (4 Soles)",
    shortLabel: "G/J · A/J",
    group: "Oficiales Generales y Almirantes (Soles)",
    kind: "sun",
    count: 4,
  },
  {
    id: "mg",
    label: "Mayor General / Almirante (3 Soles)",
    shortLabel: "M/G · ALM",
    group: "Oficiales Generales y Almirantes (Soles)",
    kind: "sun",
    count: 3,
  },
  {
    id: "gd",
    label: "General de División / Vicealmirante (2 Soles)",
    shortLabel: "G/D · V/A",
    group: "Oficiales Generales y Almirantes (Soles)",
    kind: "sun",
    count: 2,
  },
  {
    id: "gb",
    label: "General de Brigada / Contralmirante (1 Sol)",
    shortLabel: "G/B · C/A",
    group: "Oficiales Generales y Almirantes (Soles)",
    kind: "sun",
    count: 1,
  },

  // Oficiales Superiores (Estrellas Doradas)
  {
    id: "cnel",
    label: "Coronel / Capitán de Navío (3 Estrellas Doradas)",
    shortLabel: "CNEL · C/N",
    group: "Oficiales Superiores (Estrellas Doradas)",
    kind: "star-gold",
    count: 3,
  },
  {
    id: "tcnel",
    label: "Teniente Coronel / Capitán de Fragata (2 Estrellas Doradas)",
    shortLabel: "TCNEL · C/F",
    group: "Oficiales Superiores (Estrellas Doradas)",
    kind: "star-gold",
    count: 2,
  },
  {
    id: "may",
    label: "Mayor / Capitán de Corbeta (1 Estrella Dorada)",
    shortLabel: "MAY · C/C",
    group: "Oficiales Superiores (Estrellas Doradas)",
    kind: "star-gold",
    count: 1,
  },

  // Oficiales Subalternos (Estrellas Plateadas)
  {
    id: "cap",
    label: "Capitán / Teniente de Navío (3 Estrellas Plateadas)",
    shortLabel: "CAP · T/N",
    group: "Oficiales Subalternos (Estrellas Plateadas)",
    kind: "star-silver",
    count: 3,
  },
  {
    id: "ptte",
    label: "Primer Teniente / Teniente de Fragata (2 Estrellas Plateadas)",
    shortLabel: "1TTE · T/F",
    group: "Oficiales Subalternos (Estrellas Plateadas)",
    kind: "star-silver",
    count: 2,
  },
  {
    id: "tte",
    label: "Teniente / Teniente de Corbeta (1 Estrella Plateada)",
    shortLabel: "TTE · T/C",
    group: "Oficiales Subalternos (Estrellas Plateadas)",
    kind: "star-silver",
    count: 1,
  },

  // Tropa Profesional (Jinetas / Sargentos)
  {
    id: "ssup",
    label: "Sargento Supervisor",
    shortLabel: "S/SUP",
    group: "Tropa Profesional (Sargentos)",
    kind: "chevron",
    count: 3,
    withStar: true,
  },
  {
    id: "say",
    label: "Sargento Ayudante",
    shortLabel: "S/AY",
    group: "Tropa Profesional (Sargentos)",
    kind: "chevron",
    count: 3,
  },
  {
    id: "sm1",
    label: "Sargento Mayor (1ra / 2da / 3ra)",
    shortLabel: "S/M",
    group: "Tropa Profesional (Sargentos)",
    kind: "chevron",
    count: 2,
    withStar: true,
  },
  {
    id: "s1",
    label: "Sargento Primero",
    shortLabel: "S/1RO",
    group: "Tropa Profesional (Sargentos)",
    kind: "chevron",
    count: 2,
  },
  {
    id: "s2",
    label: "Sargento Segundo",
    shortLabel: "S/2DO",
    group: "Tropa Profesional (Sargentos)",
    kind: "chevron",
    count: 1,
  },
];

export function getMilitaryRank(id: string): MilitaryRank {
  return VENEZUELA_MILITARY_RANKS.find((r) => r.id === id) ?? VENEZUELA_MILITARY_RANKS[0];
}

function SunGlyph({ size }: { size: number }) {
  // Sol venezolano de 12 rayos en oro metálico limpio
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
      {rays.map((deg) => (
        <polygon
          key={deg}
          points="12,1.2 13.4,6.4 10.6,6.4"
          fill="#d9a422"
          stroke="#7a5407"
          strokeWidth="0.35"
          transform={`rotate(${deg} 12 12)`}
        />
      ))}
      <circle cx="12" cy="12" r="5.3" fill="#f3c64f" stroke="#855a09" strokeWidth="0.8" />
      <circle cx="12" cy="12" r="3.4" fill="#e0ab2a" />
    </svg>
  );
}

function StarGlyph({ size, silver }: { size: number; silver?: boolean }) {
  const fill = silver ? "#e2e8f0" : "#f0bc38";
  const stroke = silver ? "#475569" : "#7c5206";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
      <polygon
        points="12,2.1 14.9,8.4 21.8,9.2 16.6,13.9 18,20.8 12,17.3 6,20.8 7.4,13.9 2.2,9.2 9.1,8.4"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronGlyph({ count, withStar, size }: { count: number; withStar?: boolean; size: number }) {
  const h = Math.round(size * 1.15);
  return (
    <svg width={size * 1.5} height={h} viewBox="0 0 36 28" aria-hidden="true" className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
      {withStar && (
        <polygon
          points="18,1.5 19.3,4.4 22.4,4.8 20.1,6.9 20.7,10 18,8.4 15.3,10 15.9,6.9 13.6,4.8 16.7,4.4"
          fill="#f0bc38"
          stroke="#7c5206"
          strokeWidth="0.7"
        />
      )}
      {Array.from({ length: count }).map((_, idx) => {
        const y = (withStar ? 13 : 9) + idx * 5.2;
        return (
          <polyline
            key={idx}
            points={`5,${y + 4.5} 18,${y} 31,${y + 4.5}`}
            fill="none"
            stroke="#e0aa28"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

/** Renderiza la insignia del grado militar venezolano lista para ir encima del nombre en el pecho derecho */
export const RankInsignia: React.FC<{ rankId: string; iconSize?: number; className?: string }> = ({
  rankId,
  iconSize = 11,
  className = "",
}) => {
  const rank = getMilitaryRank(rankId);
  if (rank.kind === "none") return null;

  if (rank.kind === "chevron") {
    return (
      <span className={`inline-flex items-center justify-center ${className}`} title={rank.label}>
        <ChevronGlyph count={rank.count} withStar={rank.withStar} size={iconSize} />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center gap-[2px] ${className}`} title={rank.label}>
      {Array.from({ length: rank.count }).map((_, i) =>
        rank.kind === "sun" ? (
          <SunGlyph key={i} size={iconSize} />
        ) : (
          <StarGlyph key={i} size={iconSize} silver={rank.kind === "star-silver"} />
        ),
      )}
    </span>
  );
};
