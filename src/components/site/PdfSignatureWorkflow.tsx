import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, Eraser, FileText, ImagePlus, MessageCircle, PenLine, Type, X } from "lucide-react";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { StarButton } from "@/components/ui/star-button";
import { groupCartItems } from "@/context/CartContext";
import { getProductColorConfig } from "@/data/catalog";
import { getMilitaryRank } from "@/data/militaryRanks";
import {
  createOrderPdfBlobUrl,
  downloadOrderPdf,
  type OrderPdfData,
  type SignaturePayload,
} from "@/lib/orderPdf";

export type PdfWorkflowStage = "closed" | "generating" | "preview" | "signing";

interface Props {
  stage: PdfWorkflowStage;
  data: OrderPdfData | null;
  whatsappHref: string;
  onStageChange: (stage: PdfWorkflowStage) => void;
  onSigned: (sig: SignaturePayload) => void;
  onClose: () => void;
}

/** Convierte texto mecanografiado en una firma caligráfica limpia en PNG DataURL */
function renderTypedSignatureToPng(text: string): string {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 180;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#0e1015";
  ctx.font = 'italic 600 54px "Snell Roundhand", "Brush Script MT", "Segoe Script", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.trim(), c.width / 2, c.height / 2 - 4);

  // Rúbrica sutil inferior
  ctx.strokeStyle = "rgba(14,16,21,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140, 132);
  ctx.quadraticCurveTo(320, 122, 500, 130);
  ctx.stroke();

  return c.toDataURL("image/png");
}

/** Flujo completo de generación PDF + ThinkingOrb a pantalla completa + Visor en página + Pad de firma obligatorio antes de descargar */
export function PdfSignatureWorkflow({ stage, data, whatsappHref, onStageChange, onSigned, onClose }: Props) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [sigTab, setSigTab] = useState<"draw" | "type" | "upload">("draw");
  const [typedName, setTypedName] = useState("");
  const [uploadedSig, setUploadedSig] = useState<{ kind: "image" | "pdf"; dataUrl?: string; fileName: string } | null>(
    null,
  );
  const [hasStroke, setHasStroke] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  // Compila el Blob URL del PDF cada vez que entran datos nuevos o se agrega firma
  useEffect(() => {
    if (!data || stage === "closed") {
      setBlobUrl(null);
      return;
    }
    const url = createOrderPdfBlobUrl(data);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [data, stage]);

  // Inicializa el canvas de firma libre (estilo reui-signature-pad-5)
  useEffect(() => {
    if (stage !== "signing" || sigTab !== "draw") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, Math.round(rect.width * dpr));
    canvas.height = Math.max(150, Math.round(rect.height * dpr));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#111318";
    setHasStroke(false);
  }, [stage, sigTab]);

  if (stage === "closed" || !data) return null;

  const isSigned = Boolean(data.signature);
  const grouped = groupCartItems(data.items);
  const rank = getMilitaryRank(data.customization.rightChest.rankId);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasStroke(true);
  };

  const onPointerUp = () => {
    drawingRef.current = false;
  };

  const handleConfirmSignature = () => {
    const nowStr = new Date().toLocaleString("es-VE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    if (sigTab === "draw") {
      if (!hasStroke || !canvasRef.current) return;
      onSigned({
        kind: "draw",
        imageDataUrl: canvasRef.current.toDataURL("image/png"),
        label: "Firma manuscrita digital",
        signedAt: nowStr,
      });
      onStageChange("preview");
      return;
    }

    if (sigTab === "type") {
      if (!typedName.trim()) return;
      onSigned({
        kind: "type",
        imageDataUrl: renderTypedSignatureToPng(typedName),
        label: `Firma tipográfica (${typedName.trim()})`,
        signedAt: nowStr,
      });
      onStageChange("preview");
      return;
    }

    if (sigTab === "upload" && uploadedSig) {
      onSigned({
        kind: uploadedSig.kind,
        imageDataUrl: uploadedSig.kind === "image" ? uploadedSig.dataUrl : undefined,
        label:
          uploadedSig.kind === "image"
            ? `Firma en imagen (${uploadedSig.fileName})`
            : `Firma adjunta PDF (${uploadedSig.fileName})`,
        signedAt: nowStr,
      });
      onStageChange("preview");
    }
  };

  const canConfirmSig =
    (sigTab === "draw" && hasStroke) ||
    (sigTab === "type" && typedName.trim().length >= 2) ||
    (sigTab === "upload" && uploadedSig !== null);

  return createPortal(
    <AnimatePresence>
      <motion.div
        key={stage}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[95] flex items-center justify-center bg-black/88 p-3 backdrop-blur-xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Generación y firma de ficha PDF"
      >
        {/* === ETAPA 1: ANIMACIÓN THINKING-ORBS A PANTALLA COMPLETA MIENTRAS COMPILA EL PDF === */}
        {stage === "generating" && (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center text-center"
          >
            <div className="relative grid size-36 place-items-center rounded-full border border-[#c5ff33]/30 bg-black/80 shadow-[0_0_90px_rgba(197,255,51,0.22)]">
              <ThinkingOrb state="searching" size={64} theme="dark" color="#c5ff33" />
            </div>
            <h3 className="mt-7 text-xl font-bold tracking-tight text-white sm:text-2xl">
              Armando tu Ficha Oficial en PDF…
            </h3>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-white/60 sm:text-sm">
              Integrando tus prendas, paletas de sublimación, medidas en centímetros y zonas personalizadas.
            </p>
          </motion.div>
        )}

        {/* === ETAPA 2: LECTURA DEL PDF EN LA WEB + DESBLOQUEO DE DESCARGA TRAS FIRMA === */}
        {stage === "preview" && (
          <motion.div
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-[26px] border border-white/15 bg-[#0e1014] text-white shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-full bg-[#c5ff33]/15 text-[#c5ff33]">
                  <FileText className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white sm:text-base">
                    Ficha de Pedido {data.folio}
                  </h3>
                  <p className="text-[11px] text-white/55">
                    {isSigned
                      ? "✓ Documento firmado correctamente · Listo para descargar"
                      : "Revisa tu ficha completa y fírmala para habilitar la descarga."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar vista previa"
                className="grid size-9 place-items-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Cuerpo de lectura: Hoja Editorial 1:1 completa visible en PC y móvil (nunca en blanco) */}
            <div className="r4-scroll flex-1 overflow-y-auto bg-[#16181f] p-3 sm:p-6">
              <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl bg-white text-neutral-900 shadow-2xl">
                {/* Banda superior idéntica al PDF oficial */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-4 border-[#c5ff33] bg-[#0a0a0c] px-5 py-4 text-white sm:px-7">
                  <div>
                    <span className="block text-xl font-black tracking-wider">RANGOT4</span>
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#c5ff33]">
                      Ficha Técnica y Facturación de Pedido · Hecho en Venezuela
                    </span>
                  </div>
                  <div className="text-right text-[11px] text-white/75">
                    <div className="font-bold text-white">FOLIO: {data.folio}</div>
                    <div>rangot4.com · +58 424-1218813</div>
                  </div>
                </div>

                <div className="space-y-5 p-5 text-xs sm:p-7">
                  {/* 1. Datos del cliente */}
                  <div>
                    <h4 className="mb-2 border-b border-neutral-200 pb-1 text-[11px] font-bold uppercase tracking-wider text-neutral-900">
                      1. Datos del Cliente y Facturación
                    </h4>
                    <div className="grid grid-cols-1 gap-2 rounded-xl bg-neutral-50 p-3 sm:grid-cols-3">
                      <div>
                        <span className="block text-[10px] text-neutral-500">Modalidad</span>
                        <strong className="text-neutral-950">{data.clientKind}</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-neutral-500">Cliente</span>
                        <strong className="text-neutral-950">{data.customerName}</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-neutral-500">WhatsApp / Tel.</span>
                        <strong className="text-neutral-950">{data.phone}</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-neutral-500">Correo</span>
                        <strong className="text-neutral-950 break-all">{data.email}</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-neutral-500">Inicio de producción</span>
                        <strong className="text-neutral-950">
                          {new Date(`${data.productionStart}T12:00:00`).toLocaleDateString("es-VE")}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-neutral-500">Entrega estimada</span>
                        <strong className="text-neutral-950">
                          {new Date(`${data.requestedDelivery}T12:00:00`).toLocaleDateString("es-VE")}
                        </strong>
                      </div>
                      {data.clientKind === "Empresa" && (
                        <div className="sm:col-span-3">
                          <span className="block text-[10px] text-neutral-500">Empresa / Unidad</span>
                          <strong className="text-neutral-950">{data.companyName || "Por confirmar"}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2. Prendas, Tallas y Paletas de Sublimación */}
                  <div>
                    <h4 className="mb-2 border-b border-neutral-200 pb-1 text-[11px] font-bold uppercase tracking-wider text-neutral-900">
                      2. Prendas, Tallas y Paleta de Sublimación
                    </h4>
                    <div className="space-y-2.5">
                      {grouped.length > 0 ? (
                        grouped.map((g) => {
                          const cfg = getProductColorConfig(g.code);
                          const ov = data.colorOverrides[g.code];
                          const swatches = ov ? ov.swatches : cfg.basePalette;
                          return (
                            <div key={g.code} className="rounded-xl border border-neutral-200 p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  {g.image ? (
                                    <img
                                      src={g.image}
                                      alt={g.name}
                                      className={`h-14 w-11 rounded-lg border border-neutral-200 bg-white ${
                                        g.isTexture ? "object-cover" : "object-contain p-0.5"
                                      }`}
                                    />
                                  ) : (
                                    <div className="grid h-14 w-11 place-items-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 text-[8px] font-bold text-neutral-400">
                                      {g.code}
                                    </div>
                                  )}
                                  <div>
                                    <p className="text-[13px] font-bold text-neutral-950">
                                      {g.name} <span className="font-normal text-neutral-500">({g.code})</span>
                                    </p>
                                    <p className="text-[11px] text-neutral-600">
                                      {g.entries.map((e) => `Talla ${e.size}: ${e.qty} ud(s)`).join(" · ")}
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <span className="block text-sm font-bold tabular-nums text-neutral-950">
                                    ${g.subtotal.toFixed(2).replace(".", ",")} BCV
                                  </span>
                                  <span className="text-[10.5px] text-neutral-500">{g.totalQty} uds</span>
                                </div>
                              </div>
                              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-2">
                                <span className="text-[10px] font-semibold text-neutral-500">
                                  {ov ? `Tono ajustado (${ov.label}):` : `Paleta base (${cfg.colorFamily}):`}
                                </span>
                                {swatches.map((s) => (
                                  <span
                                    key={s.name}
                                    className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px]"
                                  >
                                    <i className="size-2.5 rounded-full border border-black/15" style={{ background: s.hex }} />
                                    {s.name}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 text-xs">
                          {data.manualModelImage && (
                            <img
                              src={data.manualModelImage}
                              alt={data.manualModelName}
                              className="h-14 w-11 rounded-lg border border-neutral-200 bg-white object-contain p-0.5"
                            />
                          )}
                          <div>
                            <strong className="block text-neutral-950">
                              {data.manualQty}× {data.manualModelName} ({data.manualModelCode})
                            </strong>
                            <span className="text-neutral-600">Tallas: {data.selectedSizes.join(", ")}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-950 px-4 py-2.5 text-white">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                        Total Facturación Estimada
                      </span>
                      <div className="text-right">
                        <span className="block text-base font-bold tabular-nums text-[#c5ff33]">
                          ${data.estimatedTotal.toFixed(2).replace(".", ",")} BCV
                        </span>
                        {data.bcvRate && (
                          <span className="block text-[10px] text-white/65">
                            Equivalencia referencial: Bs.{" "}
                            {(data.estimatedTotal * data.bcvRate).toLocaleString("es-VE", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 3. Personalización 5 Zonas */}
                  <div>
                    <h4 className="mb-2 border-b border-neutral-200 pb-1 text-[11px] font-bold uppercase tracking-wider text-neutral-900">
                      3. Personalización de Logos, Nombres y Medidas (5 Zonas)
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 p-2.5">
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-neutral-500">Frente Izquierdo</span>
                          <span className="text-[11.5px] text-neutral-800">
                            {data.customization.leftChest.logoUrl
                              ? `Logo cargado · ${data.customization.leftChest.sizeCm} cm`
                              : `Espacio reservado (${data.customization.leftChest.sizeCm} cm)`}
                          </span>
                        </div>
                        {data.customization.leftChest.logoUrl && (
                          <img src={data.customization.leftChest.logoUrl} alt="" className="size-10 object-contain" />
                        )}
                      </div>

                      <div className="rounded-xl border border-neutral-200 p-2.5">
                        <span className="block text-[10px] font-bold uppercase text-neutral-500">Frente Derecho</span>
                        <span className="block text-[11.5px] font-semibold text-neutral-900">
                          {data.customization.rightChest.nameText.trim()
                            ? `"${data.customization.rightChest.nameText.trim().toUpperCase()}" (1,3 cm)`
                            : "Espacio opcional para nombre (1,3 cm)"}
                        </span>
                        {rank.id !== "none" && (
                          <span className="block text-[10.5px] text-amber-700">Grado FANB: {rank.label}</span>
                        )}
                      </div>

                      <div className="rounded-xl border border-neutral-200 p-2.5">
                        <span className="block text-[10px] font-bold uppercase text-neutral-500">Espalda + Inferior</span>
                        <span className="block text-[11.5px] text-neutral-800">
                          {data.customization.back.logoUrl || data.customization.back.text.trim()
                            ? `Principal: ${data.customization.back.sizeCm} cm ${data.customization.back.text ? `· "${data.customization.back.text}"` : ""}`
                            : "Espalda limpia estándar"}
                          {data.customization.back.lowerLogoUrl || data.customization.back.lowerText.trim()
                            ? ` · Inf. ${data.customization.back.lowerSizeCm} cm`
                            : ""}
                        </span>
                      </div>

                      <div className="rounded-xl border border-neutral-200 p-2.5">
                        <span className="block text-[10px] font-bold uppercase text-neutral-500">Mangas Izq. / Der.</span>
                        <span className="block text-[11px] text-neutral-800">
                          Izq.:{" "}
                          {[
                            data.customization.leftSleeve.logoUrl
                              ? `Escudo (${data.customization.leftSleeve.logoSizeCm} cm)`
                              : "",
                            data.customization.leftSleeve.text.trim()
                              ? `"${data.customization.leftSleeve.text.trim().toUpperCase()}" (${data.customization.leftSleeve.textSizeCm} cm)`
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" + ") || "Limpia"}
                        </span>
                        <span className="block text-[11px] text-neutral-800">
                          Der.:{" "}
                          {[
                            data.customization.rightSleeve.logoUrl
                              ? `Escudo (${data.customization.rightSleeve.logoSizeCm} cm)`
                              : "",
                            data.customization.rightSleeve.text.trim()
                              ? `"${data.customization.rightSleeve.text.trim().toUpperCase()}" (${data.customization.rightSleeve.textSizeCm} cm)`
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" + ") || "Limpia"}
                        </span>
                      </div>
                    </div>

                    {/* Montajes de la chaqueta blanca por ángulo incluidos en el PDF */}
                    {data.modelMontages && Object.keys(data.modelMontages).length > 0 && (
                      <div className="mt-3">
                        <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          Maqueta blanca por ángulo incluida en tu PDF
                        </span>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {(["front", "back", "left", "right"] as const).map((k) => {
                            const url = data.modelMontages?.[k];
                            if (!url) return null;
                            return (
                              <div
                                key={k}
                                className="overflow-hidden rounded-xl border border-neutral-200 bg-[#777777]"
                              >
                                <img
                                  src={url}
                                  alt={`Montaje vista ${k}`}
                                  className="aspect-square w-full object-cover"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {data.notes.trim() && (
                    <div className="rounded-xl bg-neutral-50 p-3">
                      <span className="block text-[10px] font-bold uppercase text-neutral-500">Comentarios adicionales</span>
                      <p className="mt-1 text-xs text-neutral-800">{data.notes.trim()}</p>
                    </div>
                  )}

                  {/* 4. Caja de Firma de Aprobación */}
                  <div className="rounded-xl border border-neutral-300 bg-neutral-50 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-600">
                        Aprobación y Conformidad del Cliente
                      </span>
                      {blobUrl && (
                        <a
                          href={blobUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10.5px] font-semibold text-neutral-500 underline hover:text-neutral-900"
                        >
                          Abrir borrador PDF en nueva pestaña
                        </a>
                      )}
                    </div>
                    {data.signature ? (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                        {data.signature.imageDataUrl ? (
                          <img
                            src={data.signature.imageDataUrl}
                            alt="Firma del cliente"
                            className="h-14 max-w-[220px] object-contain"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-neutral-800">{data.signature.label}</span>
                        )}
                        <div className="text-right text-[11px] text-neutral-600">
                          <div className="font-bold text-emerald-700">✓ Documento firmado digitalmente</div>
                          <div>{data.signature.label}</div>
                          <div>{data.signature.signedAt}</div>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs italic text-neutral-400">
                        Pendiente de firma. Presiona &ldquo;Firmar y habilitar descarga&rdquo; abajo para estampar tu firma.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Barra de acciones inferior */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 bg-[#0b0c10] px-4 py-3.5 sm:px-6">
              {!isSigned ? (
                <>
                  <p className="text-xs text-white/60">
                    Para descargar el PDF debes estampar tu firma de conformidad.
                  </p>
                  <StarButton
                    onClick={() => onStageChange("signing")}
                    glowAura
                    lightColor="#c5ff33"
                    duration={2.2}
                    className="h-11 px-6 text-sm font-bold"
                  >
                    <PenLine className="size-4 text-[#c5ff33]" />
                    <span>Firmar y habilitar descarga</span>
                  </StarButton>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onStageChange("signing")}
                    className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white/75 transition hover:border-white/35 hover:text-white"
                  >
                    Cambiar firma
                  </button>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-4 text-xs font-semibold text-white transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
                    >
                      <MessageCircle className="size-4" />
                      <span>Enviar por WhatsApp</span>
                    </a>
                    <StarButton
                      onClick={() => downloadOrderPdf(data)}
                      glowAura
                      lightColor="#c5ff33"
                      duration={2.2}
                      className="h-11 px-6 text-sm font-bold"
                    >
                      <Download className="size-4 text-[#c5ff33]" />
                      <span>Descargar PDF Firmado</span>
                    </StarButton>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}

        {/* === ETAPA 3: MODAL DE FIRMA (ESTILO REUI-SIGNATURE-PAD-5: DIBUJAR / ESCRIBIR / FOTO O PDF) === */}
        {stage === "signing" && (
          <motion.div
            initial={{ scale: 0.95, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            className="w-full max-w-lg overflow-hidden rounded-[26px] border border-white/15 bg-[#101217] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#c5ff33]">
                  Aprobación del documento
                </span>
                <h3 className="text-base font-bold text-white">Firma tu Ficha de Pedido</h3>
              </div>
              <button
                type="button"
                onClick={() => onStageChange("preview")}
                aria-label="Volver al PDF"
                className="grid size-8 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5">
              {/* 3 modalidades de firma: Dibujar, Escribir, Subir foto o PDF */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-black/45 p-1">
                <button
                  type="button"
                  onClick={() => setSigTab("draw")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    sigTab === "draw" ? "bg-[#c5ff33] text-black shadow" : "bg-transparent text-white/65 hover:text-white"
                  }`}
                >
                  <PenLine className="size-3.5" /> Dibujar
                </button>
                <button
                  type="button"
                  onClick={() => setSigTab("type")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    sigTab === "type" ? "bg-[#c5ff33] text-black shadow" : "bg-transparent text-white/65 hover:text-white"
                  }`}
                >
                  <Type className="size-3.5" /> Escribir
                </button>
                <button
                  type="button"
                  onClick={() => setSigTab("upload")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    sigTab === "upload" ? "bg-[#c5ff33] text-black shadow" : "bg-transparent text-white/65 hover:text-white"
                  }`}
                >
                  <ImagePlus className="size-3.5" /> Foto / PDF
                </button>
              </div>

              {/* TAB 1: PAD DE FIRMA (estilo reui-signature-pad-5) */}
              {sigTab === "draw" && (
                <div className="mt-4">
                  <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-white">
                    <canvas
                      ref={canvasRef}
                      onPointerDown={onPointerDown}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={onPointerUp}
                      className="h-[190px] w-full touch-none cursor-crosshair"
                    />
                    {/* Línea guía estilo ReUI Signature Pad */}
                    <div className="pointer-events-none absolute inset-x-6 bottom-8 flex items-end gap-2 border-b border-dashed border-neutral-300 pb-1">
                      <span className="text-xs font-bold text-neutral-400">×</span>
                      <span className="text-[10px] text-neutral-400">Firma aquí con el cursor o tu dedo</span>
                    </div>
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-black/10 bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-200"
                    >
                      <Eraser className="size-3" /> Limpiar
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: ESCRIBIR FIRMA */}
              {sigTab === "type" && (
                <div className="mt-4 space-y-3">
                  <input
                    type="text"
                    value={typedName}
                    onChange={(e) => setTypedName(e.target.value)}
                    placeholder="Escribe tu nombre completo para generar tu firma…"
                    className="h-11 w-full rounded-xl border border-white/18 bg-white/[0.06] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#c5ff33] focus:outline-none"
                  />
                  <div className="flex h-[135px] flex-col items-center justify-center rounded-2xl border border-white/15 bg-white px-4 text-center text-neutral-900">
                    {typedName.trim() ? (
                      <span
                        className="truncate max-w-full text-4xl italic text-neutral-900"
                        style={{ fontFamily: '"Snell Roundhand", "Brush Script MT", Georgia, serif' }}
                      >
                        {typedName}
                      </span>
                    ) : (
                      <span className="text-xs text-neutral-400">Aquí verás tu firma generada</span>
                    )}
                    <div className="mt-2 w-4/5 border-b border-dashed border-neutral-300" />
                  </div>
                </div>
              )}

              {/* TAB 3: SUBIR IMAGEN O PDF DE FIRMA */}
              {sigTab === "upload" && (
                <div className="mt-4">
                  <input
                    ref={uploadRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
                        setUploadedSig({ kind: "pdf", fileName: file.name });
                      } else {
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            setUploadedSig({ kind: "image", dataUrl: reader.result, fileName: file.name });
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => uploadRef.current?.click()}
                    className="flex h-[170px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 bg-white/[0.04] p-4 text-center transition hover:border-[#c5ff33]/70 hover:bg-white/[0.07]"
                  >
                    {uploadedSig ? (
                      uploadedSig.kind === "image" && uploadedSig.dataUrl ? (
                        <>
                          <img
                            src={uploadedSig.dataUrl}
                            alt="Firma cargada"
                            className="max-h-24 rounded-lg bg-white p-2 object-contain"
                          />
                          <span className="text-xs font-semibold text-[#c5ff33]">{uploadedSig.fileName}</span>
                        </>
                      ) : (
                        <>
                          <FileText className="size-10 text-[#c5ff33]" />
                          <span className="text-xs font-semibold text-white">{uploadedSig.fileName}</span>
                          <span className="text-[11px] text-white/55">Documento PDF de firma cargado</span>
                        </>
                      )
                    ) : (
                      <>
                        <ImagePlus className="size-8 text-white/55" />
                        <span className="text-xs font-semibold text-white">
                          Cargar foto de tu firma (PNG / JPG) o archivo PDF
                        </span>
                        <span className="text-[11px] text-white/45">
                          Se integrará directamente en tu Ficha Oficial antes de descargar.
                        </span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onStageChange("preview")}
                  className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-medium text-white/70 hover:text-white"
                >
                  Volver al documento
                </button>
                <button
                  type="button"
                  disabled={!canConfirmSig}
                  onClick={handleConfirmSignature}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#c5ff33] px-5 text-xs font-bold text-black shadow-lg transition hover:brightness-95 disabled:opacity-35"
                >
                  <Check className="size-4" strokeWidth={2.8} />
                  <span>Estampar firma en el PDF</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
}
