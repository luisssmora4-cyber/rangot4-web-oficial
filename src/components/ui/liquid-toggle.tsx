import { useId } from "react";
import { cn } from "@/lib/utils";

interface LiquidGenderToggleProps {
  value: "man" | "woman";
  onChange: (next: "man" | "woman") => void;
  className?: string;
}

/** Selector líquido inspirado en deepaksslibra/liquid-toggle (filtro SVG #goo)
 *  con íconos limpios de Hombre y Mujer, sin mostrar nombres propios. */
export function LiquidGenderToggle({ value, onChange, className }: LiquidGenderToggleProps) {
  const filterId = useId().replace(/:/g, "");
  const isWoman = value === "woman";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 backdrop-blur-xl shadow-lg",
        className,
      )}
      role="group"
      aria-label="Seleccionar silueta del modelo"
    >
      {/* Ícono Hombre */}
      <button
        type="button"
        onClick={() => onChange("man")}
        aria-label="Modelo masculino"
        aria-pressed={!isWoman}
        className={cn(
          "grid size-7 place-items-center rounded-full transition-colors",
          !isWoman ? "bg-[#c5ff33] text-black shadow-[0_0_12px_rgba(197,255,51,0.45)]" : "text-white/55 hover:text-white",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10" cy="14" r="5" />
          <path d="M19 5l-5.4 5.4" />
          <path d="M15 5h4v4" />
        </svg>
      </button>

      {/* Interruptor líquido con filtro gooey */}
      <label className="relative block h-7 w-[52px] cursor-pointer select-none">
        <input
          type="checkbox"
          checked={isWoman}
          onChange={(e) => onChange(e.target.checked ? "woman" : "man")}
          aria-label="Alternar modelo hombre o mujer"
          className="peer sr-only"
        />
        <span
          className={cn(
            "block h-full w-full rounded-full border transition-colors duration-500",
            isWoman
              ? "border-[#c5ff33]/75 bg-[#c5ff33]/25"
              : "border-white/25 bg-white/12",
          )}
        />
        <svg viewBox="0 0 52 28" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <filter id={`goo-${filterId}`}>
              <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
          <g filter={`url(#goo-${filterId})`}>
            <circle
              cx="14"
              cy="14"
              r="9"
              fill={isWoman ? "#c5ff33" : "#ffffff"}
              style={{
                transform: isWoman ? "translateX(24px)" : "translateX(0px)",
                transition: "transform 460ms cubic-bezier(0.22, 1, 0.36, 1), fill 300ms ease",
              }}
            />
            <circle
              cx="14"
              cy="14"
              r="6.2"
              fill={isWoman ? "#e8ff99" : "#c5ff33"}
              style={{
                transform: isWoman ? "translateX(24px) scale(0.85)" : "translateX(0px) scale(0.85)",
                transformOrigin: "14px 14px",
                transition: "transform 680ms cubic-bezier(0.22, 1, 0.36, 1), fill 300ms ease",
              }}
            />
          </g>
        </svg>
      </label>

      {/* Ícono Mujer */}
      <button
        type="button"
        onClick={() => onChange("woman")}
        aria-label="Modelo femenino"
        aria-pressed={isWoman}
        className={cn(
          "grid size-7 place-items-center rounded-full transition-colors",
          isWoman ? "bg-[#c5ff33] text-black shadow-[0_0_12px_rgba(197,255,51,0.45)]" : "text-white/55 hover:text-white",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="9" r="5" />
          <path d="M12 14v7" />
          <path d="M9 18h6" />
        </svg>
      </button>
    </div>
  );
}
