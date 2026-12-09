import { useEffect, useMemo, useRef, useState } from "react";
import { prefersReducedMotion } from "@/hooks/useInView";

export interface Seg {
  text: string;
  /** true = peso fuerte (negrita). false = peso ligero. undefined = hereda */
  bold?: boolean;
  className?: string;
}

interface Props {
  segments: Seg[];
  /** Empieza a escribir cuando es true */
  start?: boolean;
  /** milisegundos base por letra */
  speed?: number;
  className?: string;
  boldClass?: string;
  lightClass?: string;
  onDone?: () => void;
  /** Mantiene el cursor parpadeando al terminar */
  keepCaret?: boolean;
  as?: "p" | "h1" | "h2" | "h3" | "span" | "div";
}

/** Escritura estilo macOS: ritmo humano variable sincronizado al reloj real (nunca se atrasa en equipos lentos)
 *  y cursor parpadeante. Reserva el alto final (texto fantasma) para evitar saltos de diseño. */
export function Typed({
  segments,
  start = true,
  speed = 34,
  className,
  boldClass = "font-semibold",
  lightClass = "font-normal",
  onDone,
  keepCaret = false,
  as: Tag = "p",
}: Props) {
  const full = useMemo(() => segments.map((s) => s.text).join(""), [segments]);
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    setN(0);
    setDone(false);
  }, [full]);

  useEffect(() => {
    if (!start) return;
    if (prefersReducedMotion()) {
      setN(full.length);
      setDone(true);
      doneRef.current?.();
      return;
    }
    // Precalcula la línea de tiempo orgánica de cada letra (pausas en puntuación y ritmo natural)
    const times: number[] = [];
    let acc = 120;
    for (let k = 0; k < full.length; k++) {
      times.push(acc);
      const ch = full[k];
      let d = speed * (0.55 + Math.random() * 0.9);
      if (",;".includes(ch)) d += 160;
      else if (".!?".includes(ch)) d += 260;
      else if (ch === " " && Math.random() < 0.12) d += 80;
      acc += d;
    }

    const t0 = performance.now();
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const elapsed = performance.now() - t0;
      while (i < full.length && times[i] <= elapsed) i += 1;
      setN(i);
      if (i >= full.length) {
        setDone(true);
        doneRef.current?.();
        return;
      }
      timer = setTimeout(tick, Math.max(12, times[i] - elapsed));
    };
    timer = setTimeout(tick, 120);
    return () => clearTimeout(timer);
  }, [start, full, speed]);

  const render = (limit: number) => {
    let used = 0;
    return segments.map((s, i) => {
      const take = Math.max(0, Math.min(s.text.length, limit - used));
      used += s.text.length;
      if (take === 0) return null;
      const w = s.bold === undefined ? "" : s.bold ? boldClass : lightClass;
      return (
        <span key={i} className={`${w} ${s.className ?? ""}`}>
          {s.text.slice(0, take)}
        </span>
      );
    });
  };

  const showCaret = start && (!done || keepCaret);

  return (
    <Tag className={`relative ${className ?? ""}`} aria-label={full}>
      <span aria-hidden className="invisible block select-none">
        {segments.map((s, i) => (
          <span key={i} className={s.bold === undefined ? "" : s.bold ? boldClass : lightClass}>
            {s.text}
          </span>
        ))}
      </span>
      <span aria-hidden className="absolute inset-0 block">
        {render(n)}
        {showCaret && <span className="caret" />}
      </span>
    </Tag>
  );
}

/** Convierte "La **gloria** está..." en segmentos. */
export function mdSegs(src: string): Seg[] {
  return src
    .split("**")
    .map((t, i) => ({ text: t, bold: i % 2 === 1 }))
    .filter((s) => s.text.length);
}

/** Parte una frase en bloques de palabras alternando fuerte/ligero (estilo de la referencia). */
export function chunkPhrase(phrase: string, sizes = [2, 4, 5, 2, 3, 2]): Seg[] {
  const words = phrase.split(" ");
  const out: Seg[] = [];
  let i = 0;
  let k = 0;
  while (i < words.length) {
    const size = sizes[k % sizes.length];
    const slice = words.slice(i, i + size).join(" ");
    i += size;
    out.push({ text: slice + (i < words.length ? " " : ""), bold: k % 2 === 0 });
    k += 1;
  }
  if (out.length > 1 && !out[out.length - 1].bold) out[out.length - 1].bold = true;
  return out;
}
