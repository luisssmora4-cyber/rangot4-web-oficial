import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";
import { SITE } from "@/data/site";
import { chunkPhrase, type Seg } from "@/components/site/Typed";

const W = 1080;
const H = 1920;
const FONT = `-apple-system, "SF Pro Display", "Inter Variable", Inter, system-ui, "Helvetica Neue", Arial, sans-serif`;
const NEON = "#c5ff33";
const GREEN = "#39ff14";

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(a)));
  g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Genera la imagen vertical 1080×1920 (historias de WhatsApp / Instagram) con la frase. */
export async function renderRecap(phrase: string, customSegs?: Seg[], styleIndex = 0): Promise<Blob> {
  try {
    await Promise.all([
      document.fonts.load(`700 60px "Inter Variable"`),
      document.fonts.load(`400 60px "Inter Variable"`),
      document.fonts.ready,
    ]);
  } catch {
    /* la tipografía de respaldo basta */
  }
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  // fondo
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 160, 260, 760, "rgba(197,255,51,A)", 0.2);
  glow(ctx, 980, 1560, 900, "rgba(197,255,51,A)", 0.16);
  glow(ctx, 540, 960, 700, "rgba(57,255,20,A)", 0.05);

  // Nueve marcos gráficos en negro y verde neón para compartir una señal distinta cada vez.
  ctx.save();
  ctx.strokeStyle = styleIndex % 2 ? "rgba(57,255,20,0.42)" : "rgba(197,255,51,0.46)";
  ctx.fillStyle = "rgba(197,255,51,0.12)";
  ctx.lineWidth = 3;
  if (styleIndex % 9 === 0) {
    ctx.strokeRect(54, 58, W - 108, H - 116);
    ctx.fillRect(54, 58, 18, 188);
    ctx.fillRect(W - 72, H - 246, 18, 188);
  } else if (styleIndex % 9 === 1) {
    for (let x = 70; x < W; x += 74) for (let y = 70; y < H; y += 74) {
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeRect(76, 80, W - 152, H - 160);
  } else if (styleIndex % 9 === 2) {
    for (let i = -H; i < W; i += 110) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.stroke();
    }
  } else if (styleIndex % 9 === 3) {
    for (const r of [300, 410, 520, 630]) {
      ctx.beginPath(); ctx.arc(W / 2, H / 2, r, -Math.PI * 0.85, Math.PI * 0.85); ctx.stroke();
    }
  } else if (styleIndex % 9 === 4) {
    for (let x = 70; x < W - 70; x += 34) {
      ctx.fillRect(x, 58, 12, 12);
      ctx.fillRect(x, H - 70, 12, 12);
    }
  } else if (styleIndex % 9 === 5) {
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(76, 330); ctx.lineTo(76, 105); ctx.lineTo(270, 105); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 76, H - 330); ctx.lineTo(W - 76, H - 105); ctx.lineTo(W - 270, H - 105); ctx.stroke();
    ctx.fillRect(W - 220, 290, 12, 290);
  } else if (styleIndex % 9 === 6) {
    ctx.beginPath(); ctx.moveTo(54, 440); ctx.lineTo(54, 58); ctx.lineTo(W - 54, 58); ctx.lineTo(W - 54, 230); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(54, H - 440); ctx.lineTo(54, H - 58); ctx.lineTo(W - 54, H - 58); ctx.lineTo(W - 54, H - 230); ctx.stroke();
  } else if (styleIndex % 9 === 7) {
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.strokeRect(68, 68, W - 136, H - 136);
    ctx.fillStyle = "rgba(57,255,20,0.7)";
    for (let i = 0; i < 9; i++) ctx.fillRect(86 + i * 18, H - 102, 9, 3);
  } else {
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.ellipse(W / 2, H / 2, 330 + i * 64, 190 + i * 78, -0.5, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();

  // logo (arriba)
  const [vw, vh] = RANGOT4_LOGO_VIEWBOX;
  const lw = 620;
  const s = lw / vw;
  ctx.save();
  ctx.translate((W - lw) / 2, 150);
  ctx.scale(s, s);
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(RANGOT4_LOGO_PATH), "evenodd");
  ctx.restore();
  const logoBottom = 150 + vh * s;

  // etiqueta
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = NEON;
  ctx.font = `600 30px ${FONT}`;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = "6px";
  ctx.fillText("●  SEÑAL ENCONTRADA", W / 2 + 3, logoBottom + 150);
  (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = `500 27px ${FONT}`;
  ctx.fillText(new Date().toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" }), W / 2, logoBottom + 202);

  // frase: ajuste automático para ocupar la pantalla
  const segs = customSegs ?? chunkPhrase(phrase, [2, 3, 4, 2, 3, 2]);
  const tokens: { w: string; bold: boolean }[] = [];
  segs.forEach((sg) => sg.text.trim().split(/\s+/).forEach((w) => tokens.push({ w, bold: !!sg.bold })));
  const areaTop = logoBottom + 230;
  const areaBottom = H - 330;
  const maxW = W - 150;

  let size = 112;
  let lines: { w: string; bold: boolean; x: number }[][] = [];
  let lineH = 0;
  for (; size >= 48; size -= 2) {
    lineH = size * 1.14;
    const fontOf = (b: boolean) => `${b ? 700 : 400} ${size}px ${FONT}`;
    const space = (ctx.font = fontOf(false), ctx.measureText(" ").width);
    lines = [];
    let cur: { w: string; bold: boolean; x: number }[] = [];
    let x = 0;
    for (const t of tokens) {
      ctx.font = fontOf(t.bold);
      const tw = ctx.measureText(t.w).width;
      if (cur.length && x + space + tw > maxW) {
        lines.push(cur);
        cur = [];
        x = 0;
      }
      const px = cur.length ? x + space : 0;
      cur.push({ ...t, x: px });
      x = px + tw;
    }
    if (cur.length) lines.push(cur);
    if (lines.length * lineH <= areaBottom - areaTop) break;
  }

  const total = lines.length * lineH;
  let y = areaTop + (areaBottom - areaTop - total) / 2 + size * 0.86;
  ctx.textAlign = "left";
  for (const ln of lines) {
    const last = ln[ln.length - 1];
    ctx.font = `${last.bold ? 700 : 400} ${size}px ${FONT}`;
    const lw2 = last.x + ctx.measureText(last.w).width;
    const x0 = (W - lw2) / 2;
    for (const t of ln) {
      ctx.font = `${t.bold ? 700 : 400} ${size}px ${FONT}`;
      ctx.fillStyle = t.bold ? "#ffffff" : "rgba(255,255,255,0.62)";
      ctx.fillText(t.w, x0 + t.x, y);
    }
    y += lineH;
  }

  // pie: redes
  ctx.fillStyle = "rgba(197,255,51,0.55)";
  ctx.fillRect(W / 2 - 40, H - 290, 80, 3);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = `600 38px ${FONT}`;
  ctx.fillText(`WhatsApp  ${SITE.whatsappLabel}`, W / 2, H - 215);
  ctx.fillText(`Instagram  ${SITE.instagram}`, W / 2, H - 160);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = `500 26px ${FONT}`;
  ctx.fillText("Confección textil personalizada · 100% hecha en Venezuela", W / 2, H - 100);
  ctx.fillStyle = GREEN;

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("canvas"))), "image/png"));
}
