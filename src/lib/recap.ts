import { RANGOT4_LOGO_PATH, RANGOT4_LOGO_VIEWBOX } from "@/data/rangot4LogoPath";
import { SITE } from "@/data/site";
import { chunkPhrase, type Seg } from "@/components/site/Typed";

const W = 1080;
const H = 1920;
const FONT = `-apple-system, "SF Pro Display", "Inter Variable", Inter, system-ui, "Helvetica Neue", Arial, sans-serif`;
const NEON = "#c5ff33";

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(a)));
  g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Genera la imagen vertical 1080×1920 (historias de WhatsApp / Instagram) con la frase. */
export async function renderRecap(phrase: string, customSegs?: Seg[]): Promise<Blob> {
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

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("canvas"))), "image/png"));
}
