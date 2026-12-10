import { useEffect, useRef } from "react";

const TAU = Math.PI * 2;
const RINGS = 16;

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DOT_LIST = (() => {
  const rand = mulberry32(7);
  const out: { x: number; y: number; z: number; u: number; seed: number }[] = [];
  for (let k = 0; k < RINGS; k++) {
    const y = 1 - ((k + 0.5) / RINGS) * 2;
    const r = Math.sqrt(1 - y * y);
    const m = Math.max(4, Math.round(30 * r));
    for (let j = 0; j < m; j++) {
      const a = (j / m) * TAU + k * 0.35;
      out.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, u: (1 - y) / 2, seed: rand() * 6.283 });
    }
  }
  return out;
})();

const N = DOT_LIST.length;
const DX = Float32Array.from(DOT_LIST, (d) => d.x);
const DY = Float32Array.from(DOT_LIST, (d) => d.y);
const DZ = Float32Array.from(DOT_LIST, (d) => d.z);
const DS = Float32Array.from(DOT_LIST, (d) => d.seed);

// Paleta estrictamente monocromática (grises y blancos puros — cero verde para mantener el foco en el formulario)
const A_STEPS = 48;
const MONO_BRIGHT: string[] = [];
const MONO_MID: string[] = [];
for (let ai = 0; ai <= A_STEPS; ai++) {
  const a = (ai / A_STEPS).toFixed(3);
  MONO_BRIGHT.push(`rgba(255,255,255,${a})`);
  MONO_MID.push(`rgba(182,186,194,${a})`);
}

interface Props {
  /** Diámetro en píxeles CSS */
  size?: number;
  /** Cuando piensa acelera el barrido de puntos tipo mapa/esfera pensando */
  thinking?: boolean;
  /** Pausa el bucle rAF cuando está fuera de pantalla */
  paused?: boolean;
  className?: string;
}

/** Esfera de puntos 3D inspirada en anark17r/ai-thiking-orb-and-input en tonos monocromáticos negro/gris/blanco. */
export function CleoDotOrb({ size = 124, thinking = false, paused = false, className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ thinking, paused });
  stateRef.current = { thinking, paused };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const lit = new Float32Array(N);
    const SX = new Float32Array(N);
    const SY = new Float32Array(N);
    const SR = new Float32Array(N);
    const SD = new Float32Array(N);
    const SB = new Uint8Array(N);
    const SA = new Int16Array(N);

    const R = size * 0.36;
    const C0 = size / 2;
    const CP = Math.cos(0.35);
    const SP = Math.sin(0.35);
    const dotScale = size / 132;

    let time = 0;
    let rot = 0;
    let prog = 0;
    let last = performance.now();
    let raf = 0;
    let dead = false;

    const draw = (dt: number) => {
      const isThinking = stateRef.current.thinking;
      ctx.clearRect(0, 0, size, size);
      time += dt * (isThinking ? 1.45 : 0.72);
      rot += dt * (isThinking ? 1.05 : 0.38);
      prog = Math.floor(time / 1.4) % 4;

      const cyw = Math.cos(rot);
      const syw = Math.sin(rot);
      const decay = Math.exp(-dt / 0.45);
      const h0 = (time * 280) % N;
      const a1 = time * 0.9;
      const b1 = Math.sin(time * 0.55) * 0.9;
      const f1x = Math.cos(b1) * Math.cos(a1);
      const f1y = Math.sin(b1);
      const f1z = Math.cos(b1) * Math.sin(a1);
      const lat = Math.sin(time * 2.3);

      for (let n = 0; n < N; n++) {
        const dx = DX[n];
        const dy = DY[n];
        const dz = DZ[n];

        let pulse = 0;
        if (isThinking) {
          if (prog === 0 || prog === 3) {
            let dd = Math.abs(n - h0);
            if (dd > N - dd) dd = N - dd;
            const v = Math.max(0, 1 - dd / 20);
            pulse = v * v;
          } else if (prog === 1) {
            const v = Math.max(0, (dx * f1x + dy * f1y + dz * f1z - 0.68) / 0.32);
            pulse = v * v;
          } else {
            const e = dy - lat;
            const v = Math.max(0, 1 - (e * e) / 0.025);
            pulse = v * v;
          }
        } else {
          const e = dy - Math.sin(time * 0.8);
          pulse = Math.max(0, 1 - (e * e) / 0.08) * 0.38;
        }

        const l = Math.max(lit[n] * decay, pulse);
        lit[n] = l;

        const x1 = dx * cyw + dz * syw;
        const z1 = -dx * syw + dz * cyw;
        const y2 = dy * CP - z1 * SP;
        const z2 = dy * SP + z1 * CP;
        const f = 2.8 / (2.8 - z2);
        const depth = (z2 + 1) / 2;

        let alpha = 0.14 + 0.04 * Math.sin(DS[n] + time * 1.5) + 0.34 * depth * depth + 0.72 * l;
        if (alpha > 1) alpha = 1;

        SX[n] = C0 + x1 * R * f;
        SY[n] = C0 - y2 * R * f;
        SD[n] = depth;
        SR[n] = Math.max(0.65, (1.15 * (0.45 + 0.75 * depth) * f + 0.95 * l) * dotScale);
        SB[n] = l > 0.25 ? 1 : 0;
        SA[n] = Math.round(alpha * A_STEPS);
      }

      for (let pass = 0; pass < 2; pass++) {
        for (let n = 0; n < N; n++) {
          const ai = SA[n];
          if (ai <= 0) continue;
          if ((SD[n] >= 0.5) !== (pass === 1)) continue;
          ctx.fillStyle = SB[n] ? MONO_BRIGHT[ai] : MONO_MID[ai];
          ctx.beginPath();
          ctx.arc(SX[n], SY[n], SR[n], 0, TAU);
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      if (dead) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!stateRef.current.paused) {
        draw(dt);
      }
      raf = requestAnimationFrame(tick);
    };

    draw(0.016);
    raf = requestAnimationFrame(tick);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
