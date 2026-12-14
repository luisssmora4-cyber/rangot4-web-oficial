import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";
import { SITE } from "@/data/site";
import { chunkPhrase, type Seg } from "@/components/site/Typed";

const W = 1080;
const H = 1920;
const FONT = `-apple-system, "SF Pro Display", "Inter Variable", Inter, system-ui, "Helvetica Neue", Arial, sans-serif`;
const NEON = "#c5ff33";
const NEON_LIGHT = "#e8ff99";

export interface RecapTemplateInfo {
  id: number;
  name: string;
}

export const RECAP_TEMPLATES: RecapTemplateInfo[] = [
  { id: 0, name: "Pulso Neón" },
  { id: 1, name: "Bloque Volt" },
  { id: 2, name: "Cuadrícula Táctica" },
  { id: 3, name: "Editorial Suizo" },
  { id: 4, name: "Marco Blindado" },
  { id: 5, name: "Radar Señal" },
  { id: 6, name: "Doble Contraste" },
  { id: 7, name: "Franja Comando" },
  { id: 8, name: "Minimal Negro" },
];

function formatDateVE(): string {
  const raw = new Date().toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  return raw.toUpperCase();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(a)));
  g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawLogo(ctx: CanvasRenderingContext2D, xCenter: number, yTop: number, width: number, fill: string) {
  const [vw, vh] = RANGOT4_LOGO_VIEWBOX;
  const s = width / vw;
  ctx.save();
  ctx.translate(xCenter - width / 2, yTop);
  ctx.scale(s, s);
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(RANGOT4_LOGO_PATH), "evenodd");
  ctx.restore();
  return vh * s;
}

function drawPhraseBlock(
  ctx: CanvasRenderingContext2D,
  phrase: string,
  customSegs: Seg[] | undefined,
  opts: {
    areaTop: number;
    areaBottom: number;
    maxW: number;
    align: "center" | "left";
    leftX?: number;
    boldColor: string;
    lightColor: string;
    maxSize?: number;
  },
) {
  const segs = customSegs ?? chunkPhrase(phrase, [2, 3, 4, 2, 3, 2]);
  const tokens: { w: string; bold: boolean }[] = [];
  segs.forEach((sg) => sg.text.trim().split(/\s+/).forEach((w) => w && tokens.push({ w, bold: !!sg.bold })));

  let size = opts.maxSize ?? 110;
  let lines: { w: string; bold: boolean; x: number }[][] = [];
  let lineH = 0;
  for (; size >= 46; size -= 2) {
    lineH = size * 1.13;
    const fontOf = (b: boolean) => `${b ? 800 : 400} ${size}px ${FONT}`;
    ctx.font = fontOf(false);
    const space = ctx.measureText(" ").width;
    lines = [];
    let cur: { w: string; bold: boolean; x: number }[] = [];
    let x = 0;
    for (const t of tokens) {
      ctx.font = fontOf(t.bold);
      const tw = ctx.measureText(t.w).width;
      if (cur.length && x + space + tw > opts.maxW) {
        lines.push(cur);
        cur = [];
        x = 0;
      }
      const px = cur.length ? x + space : 0;
      cur.push({ ...t, x: px });
      x = px + tw;
    }
    if (cur.length) lines.push(cur);
    if (lines.length * lineH <= opts.areaBottom - opts.areaTop) break;
  }

  const total = lines.length * lineH;
  let y = opts.areaTop + (opts.areaBottom - opts.areaTop - total) / 2 + size * 0.85;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  for (const ln of lines) {
    const last = ln[ln.length - 1];
    ctx.font = `${last.bold ? 800 : 400} ${size}px ${FONT}`;
    const lw = last.x + ctx.measureText(last.w).width;
    const x0 = opts.align === "center" ? (W - lw) / 2 : (opts.leftX ?? 96);
    for (const t of ln) {
      ctx.font = `${t.bold ? 800 : 400} ${size}px ${FONT}`;
      ctx.fillStyle = t.bold ? opts.boldColor : opts.lightColor;
      ctx.fillText(t.w, x0 + t.x, y);
    }
    y += lineH;
  }
}

function drawFooterContacts(
  ctx: CanvasRenderingContext2D,
  opts: { yBase: number; mainColor: string; mutedColor: string; accentColor: string; align?: "center" | "left"; leftX?: number },
) {
  const align = opts.align ?? "center";
  const x = align === "center" ? W / 2 : (opts.leftX ?? 96);
  ctx.textAlign = align;
  ctx.fillStyle = opts.accentColor;
  if (align === "center") ctx.fillRect(W / 2 - 44, opts.yBase - 82, 88, 4);
  else ctx.fillRect(x, opts.yBase - 82, 88, 4);

  ctx.fillStyle = opts.mainColor;
  ctx.font = `700 36px ${FONT}`;
  ctx.fillText(`WhatsApp  ${SITE.whatsappLabel}`, x, opts.yBase - 14);
  ctx.font = `600 36px ${FONT}`;
  ctx.fillText(`Instagram  ${SITE.instagram}`, x, opts.yBase + 40);

  ctx.fillStyle = opts.mutedColor;
  ctx.font = `500 24px ${FONT}`;
  ctx.fillText("RANGOT4.COM  ·  HECHO EN VENEZUELA", x, opts.yBase + 98);
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Genera uno de los 9 diseños verticales 1080×1920 (WhatsApp / Instagram Stories)
 *  en negro + verde fluorescente (#c5ff33), con logo, fecha del día, frase, WhatsApp e Instagram. */
export async function renderRecap(phrase: string, customSegs?: Seg[], variant = 0): Promise<Blob> {
  try {
    await Promise.all([
      document.fonts.load(`800 60px "Inter Variable"`),
      document.fonts.load(`400 60px "Inter Variable"`),
      document.fonts.ready,
    ]);
  } catch {
    /* tipografía de respaldo */
  }

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const dateStr = formatDateVE();
  const v = ((variant % RECAP_TEMPLATES.length) + RECAP_TEMPLATES.length) % RECAP_TEMPLATES.length;

  if (v === 0) {
    // 1 · Pulso Neón (negro profundo + halos verde fluorescente + fecha en cápsula)
    ctx.fillStyle = "#050605";
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 180, 260, 760, "rgba(197,255,51,A)", 0.24);
    glow(ctx, 940, 1560, 880, "rgba(197,255,51,A)", 0.2);
    glow(ctx, 540, 960, 680, "rgba(232,255,153,A)", 0.06);
    const lh = drawLogo(ctx, W / 2, 136, 560, "#ffffff");
    // Cápsula fecha + señal
    roundedRect(ctx, W / 2 - 310, 136 + lh + 72, 620, 62, 31);
    ctx.fillStyle = "rgba(197,255,51,0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(197,255,51,0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = NEON;
    ctx.font = `700 25px ${FONT}`;
    ctx.fillText(`●  SEÑAL DEL DÍA  ·  ${dateStr}`, W / 2, 136 + lh + 112);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 136 + lh + 200,
      areaBottom: H - 350,
      maxW: W - 150,
      align: "center",
      boldColor: "#ffffff",
      lightColor: "rgba(255,255,255,0.68)",
    });
    drawFooterContacts(ctx, { yBase: H - 200, mainColor: "#ffffff", mutedColor: "rgba(255,255,255,0.52)", accentColor: NEON });
  } else if (v === 1) {
    // 2 · Bloque Volt (fondo verde fluorescente total + tipografía negra de impacto editorial)
    ctx.fillStyle = NEON;
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 540, 220, 820, "rgba(255,255,255,A)", 0.22);
    // Tarjeta negra superior para el logo
    roundedRect(ctx, 84, 96, W - 168, 220, 42);
    ctx.fillStyle = "#080908";
    ctx.fill();
    drawLogo(ctx, W / 2, 148, 500, NEON);

    ctx.textAlign = "center";
    ctx.fillStyle = "#080908";
    ctx.font = `800 28px ${FONT}`;
    ctx.fillText(`SEÑAL ENCONTRADA  ·  ${dateStr}`, W / 2, 396);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 460,
      areaBottom: H - 380,
      maxW: W - 160,
      align: "center",
      boldColor: "#060706",
      lightColor: "rgba(6,7,6,0.65)",
      maxSize: 106,
    });

    roundedRect(ctx, 84, H - 315, W - 168, 225, 38);
    ctx.fillStyle = "#080908";
    ctx.fill();
    drawFooterContacts(ctx, { yBase: H - 205, mainColor: "#ffffff", mutedColor: "rgba(197,255,51,0.78)", accentColor: NEON });
  } else if (v === 2) {
    // 3 · Cuadrícula Táctica (grid técnico verde neón + esquinas de mira + alineación izquierda)
    ctx.fillStyle = "#060706";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(197,255,51,0.09)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 90) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 90) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    glow(ctx, 900, 320, 620, "rgba(197,255,51,A)", 0.22);
    // Esquinas tácticas
    ctx.strokeStyle = NEON;
    ctx.lineWidth = 6;
    const m = 64, L = 70;
    [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(x + sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * L); ctx.stroke();
    });

    const lh = drawLogo(ctx, 96 + 240, 140, 480, "#ffffff");
    ctx.textAlign = "left";
    ctx.fillStyle = NEON;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`FECHA // ${dateStr}`, 96, 140 + lh + 96);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText("FRECUENCIA ACTIVA · SEÑAL RANGOT4", 96, 140 + lh + 138);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 140 + lh + 210,
      areaBottom: H - 370,
      maxW: W - 192,
      align: "left",
      leftX: 96,
      boldColor: NEON,
      lightColor: "#ffffff",
      maxSize: 102,
    });
    drawFooterContacts(ctx, { yBase: H - 205, mainColor: "#ffffff", mutedColor: "rgba(255,255,255,0.5)", accentColor: NEON, align: "left", leftX: 96 });
  } else if (v === 3) {
    // 4 · Editorial Suizo (encabezado en grilla + línea vertical neón + fecha destacada)
    ctx.fillStyle = "#0b0c0b";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = NEON;
    ctx.fillRect(72, 110, 10, H - 220);

    drawLogo(ctx, 136 + 225, 118, 450, "#ffffff");
    ctx.textAlign = "left";
    ctx.fillStyle = NEON;
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText(dateStr, 136, 305);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(136, 336, W - 216, 2);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 400,
      areaBottom: H - 380,
      maxW: W - 224,
      align: "left",
      leftX: 136,
      boldColor: "#ffffff",
      lightColor: "rgba(232,255,153,0.75)",
      maxSize: 104,
    });

    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(136, H - 320, W - 216, 2);
    drawFooterContacts(ctx, { yBase: H - 195, mainColor: "#ffffff", mutedColor: "rgba(255,255,255,0.52)", accentColor: NEON, align: "left", leftX: 136 });
  } else if (v === 4) {
    // 5 · Marco Blindado (doble borde neón con tarjeta central elevada)
    ctx.fillStyle = "#040504";
    ctx.fillRect(0, 0, W, H);
    glow(ctx, W / 2, H / 2, 920, "rgba(197,255,51,A)", 0.16);
    roundedRect(ctx, 56, 56, W - 112, H - 112, 54);
    ctx.strokeStyle = NEON;
    ctx.lineWidth = 4;
    ctx.stroke();
    roundedRect(ctx, 76, 76, W - 152, H - 152, 42);
    ctx.strokeStyle = "rgba(197,255,51,0.28)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const lh = drawLogo(ctx, W / 2, 152, 500, NEON);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(dateStr, W / 2, 152 + lh + 76);

    roundedRect(ctx, 114, 152 + lh + 135, W - 228, H - (152 + lh + 135) - 360, 36);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 152 + lh + 185,
      areaBottom: H - 405,
      maxW: W - 300,
      align: "center",
      boldColor: "#ffffff",
      lightColor: NEON_LIGHT,
      maxSize: 96,
    });
    drawFooterContacts(ctx, { yBase: H - 215, mainColor: "#ffffff", mutedColor: "rgba(197,255,51,0.65)", accentColor: NEON });
  } else if (v === 5) {
    // 6 · Radar Señal (anillos concéntricos luminosos en verde fluorescente detrás de la frase)
    ctx.fillStyle = "#040604";
    ctx.fillRect(0, 0, W, H);
    for (let r = 180; r <= 780; r += 120) {
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 - 40, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(197,255,51,${Math.max(0.05, 0.24 - r / 3600)})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    glow(ctx, W / 2, H / 2 - 40, 560, "rgba(197,255,51,A)", 0.22);

    const lh = drawLogo(ctx, W / 2, 134, 520, "#ffffff");
    ctx.textAlign = "center";
    ctx.fillStyle = NEON;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`SEÑAL CONFIRMADA  ·  ${dateStr}`, W / 2, 134 + lh + 90);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 134 + lh + 175,
      areaBottom: H - 355,
      maxW: W - 160,
      align: "center",
      boldColor: "#ffffff",
      lightColor: "rgba(255,255,255,0.72)",
      maxSize: 106,
    });
    drawFooterContacts(ctx, { yBase: H - 200, mainColor: "#ffffff", mutedColor: "rgba(255,255,255,0.55)", accentColor: NEON });
  } else if (v === 6) {
    // 7 · Doble Contraste (mitad superior negra + banda diagonal verde neón + tarjeta inferior oscura)
    ctx.fillStyle = "#070807";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.lineTo(W, 300);
    ctx.lineTo(W, H - 360);
    ctx.lineTo(0, H - 240);
    ctx.closePath();
    ctx.fillStyle = NEON;
    ctx.fill();
    ctx.restore();

    drawLogo(ctx, W / 2, 118, 520, "#ffffff");
    ctx.textAlign = "center";
    ctx.fillStyle = NEON;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(dateStr, W / 2, 295);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 480,
      areaBottom: H - 410,
      maxW: W - 150,
      align: "center",
      boldColor: "#060706",
      lightColor: "rgba(6,7,6,0.68)",
      maxSize: 100,
    });
    drawFooterContacts(ctx, { yBase: H - 175, mainColor: "#ffffff", mutedColor: "rgba(197,255,51,0.75)", accentColor: NEON });
  } else if (v === 7) {
    // 8 · Franja Comando (cabecera verde neón sólida + cuerpo negro mate + cita gigante)
    ctx.fillStyle = "#090a09";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = NEON;
    ctx.fillRect(0, 0, W, 330);
    drawLogo(ctx, W / 2, 92, 540, "#080908");
    ctx.textAlign = "center";
    ctx.fillStyle = "#080908";
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(`MENSAJE DEL DÍA  ·  ${dateStr}`, W / 2, 290);

    // Comillas decorativas
    ctx.fillStyle = "rgba(197,255,51,0.18)";
    ctx.font = `800 280px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("“", 76, 560);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 480,
      areaBottom: H - 360,
      maxW: W - 160,
      align: "center",
      boldColor: NEON,
      lightColor: "#ffffff",
      maxSize: 104,
    });
    drawFooterContacts(ctx, { yBase: H - 200, mainColor: "#ffffff", mutedColor: "rgba(255,255,255,0.5)", accentColor: NEON });
  } else {
    // 9 · Minimal Negro (ultra-limpio estilo Apple/Nike con firma neón sutil)
    ctx.fillStyle = "#030303";
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(197,255,51,0.12)");
    g.addColorStop(0.28, "rgba(0,0,0,0)");
    g.addColorStop(0.75, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(197,255,51,0.14)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const lh = drawLogo(ctx, W / 2, 160, 440, "#ffffff");
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.48)";
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText(dateStr, W / 2, 160 + lh + 76);

    drawPhraseBlock(ctx, phrase, customSegs, {
      areaTop: 160 + lh + 170,
      areaBottom: H - 380,
      maxW: W - 180,
      align: "center",
      boldColor: "#ffffff",
      lightColor: "rgba(197,255,51,0.85)",
      maxSize: 108,
    });
    drawFooterContacts(ctx, { yBase: H - 205, mainColor: "#ffffff", mutedColor: "rgba(255,255,255,0.45)", accentColor: NEON });
  }

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("canvas"))), "image/png"));
}
