import { fmtEUR } from "@/lib/formatMoney";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FileCheck2, Download, MessageCircle, Paperclip, Upload } from "lucide-react";
import { createOrderFileLink } from "@/lib/orderFileShare";
import { createOrderPdfWithReceipt, type OrderPdfData } from "@/lib/orderPdf";
import { PaymentSlide } from "@/components/site/PaymentSlide";
import { ThinkingOrb } from "@/components/ui/thinking-orbs";
import { SITE } from "@/data/site";

const CLIENT_ATTACHMENT_NOTE="Como cliente, anexa el PDF que descargaste en esta conversación.";

export function OrderPaymentPanel({data, whatsappHref, onPrepare}:{data:OrderPdfData;whatsappHref:string;onPrepare:()=>Promise<void>}) {
  const [confirmed,setConfirmed]=useState(false);
  const [receipt,setReceipt]=useState<File|null>(null);
  const [pdf,setPdf]=useState<{file:File;url:string}|null>(null);
  const [preparing,setPreparing]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [business,setBusiness]=useState(false);
  const [checking,setChecking]=useState(!import.meta.env.DEV);
  const [attempted,setAttempted]=useState(false);
  const [opened,setOpened]=useState(false);
  const sending=useRef(false);
  useEffect(()=>{
    if(import.meta.env.DEV) return;
    const controller=new AbortController();
    void fetch("/api/whatsapp-order",{signal:controller.signal}).then(r=>r.json())
      .then(v=>setBusiness(v.configured===true)).catch(()=>{}).finally(()=>setChecking(false));
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    if(!receipt){setPdf(null);return;}
    let active=true, url="";
    setPreparing(true);setPdf(null);setError("");
    // Da tiempo a que la pantalla de preparación se dibuje antes de crear el PDF.
    const timer=window.setTimeout(()=>{
      void createOrderPdfWithReceipt(data,receipt).then(blob=>{
        if(!active) return;
        const file=new File([blob],`Ficha_RangoT4_${data.folio}.pdf`,{type:"application/pdf"});
        url=URL.createObjectURL(file);setPdf({file,url});
      }).catch(e=>{if(active)setError(e instanceof Error?e.message:"No se pudo preparar el PDF.");})
        .finally(()=>{if(active)setPreparing(false);});
    },40);
    return ()=>{active=false;window.clearTimeout(timer);if(url)URL.revokeObjectURL(url);};
  },[receipt,data]);
  const send=async()=>{
    if(!pdf || sending.current || attempted || opened) return;
    sending.current=true;setBusy(true);setError("");
    try {
      if(!business) {
        await onPrepare();
        const chat=new URL(whatsappHref);
        chat.searchParams.set("text",(chat.searchParams.get("text")||"Hola Juan.")+"\n\n"+CLIENT_ATTACHMENT_NOTE);
        setOpened(true);window.location.assign(chat.toString());return;
      }
      const link=await createOrderFileLink([pdf.file]);
      const token=new URL(link).searchParams.get("orderFiles");
      await onPrepare();
      const items=data.items.length ? data.items.map(i=>`${i.qty} x ${i.name} (${i.size})`).join("; ") :
        `${data.manualQty} x ${data.manualModelName} (${data.selectedSizes.join(", ")})`;
      setAttempted(true);
      const res=await fetch("/api/whatsapp-order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        token,details:{folio:data.folio,customer:data.customerName,items,total:fmtEUR(data.estimatedTotal),
          email:data.email,phone:data.phone,dates:`${data.productionStart} a ${data.requestedDelivery}`,notes:data.notes}
      })});
      const result=await res.json();
      if(!res.ok) throw new Error(result.error||"No se pudo confirmar el envío.");
      window.location.assign(`https://wa.me/${SITE.whatsappJuan}`);
    } catch(e) {
      setError(e instanceof Error?e.message:"No se pudo confirmar el envío. Revisa WhatsApp antes de repetir.");
    } finally {sending.current=false;setBusy(false);}
  };
  return <div className="mx-auto mt-4 max-w-3xl rounded-2xl border border-white/15 bg-[#101218] p-4 sm:p-6">
    {(preparing||busy) && createPortal(
      <div role="status" aria-live="polite" className="fixed inset-0 z-[99999] grid place-items-center bg-[#08090c]/95 px-6 text-center text-white">
        <div>
          <div className="mx-auto grid size-36 place-items-center rounded-full border border-[#c5ff33]/30 bg-black shadow-[0_0_90px_rgba(197,255,51,0.22)]">
            <ThinkingOrb state="searching" size={64} theme="dark" color="#c5ff33"/>
          </div>
          <h3 className="mt-6 text-xl font-bold">{preparing?"Integrando comprobante al PDF…":"Preparando envío…"}</h3>
          <p className="mt-2 text-sm text-white/65">Un momento, por favor.</p>
        </div>
      </div>,document.body)}
    <div className="flex items-start gap-3">
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#c5ff33]/15 text-[#c5ff33]"><FileCheck2 className="size-5"/></div>
      <div><h3 className="font-bold text-white">Pago y envío de la ficha</h3>
        <p className="mt-1 text-xs text-white/65">Total estimado · {fmtEUR(data.estimatedTotal)}</p></div>
    </div>
    <div className="mt-4 rounded-xl border border-white/12 bg-black/35 p-3 text-sm text-white">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#c5ff33]">Pago móvil</p>
      {SITE.payment.bank && SITE.payment.phone && SITE.payment.id ?
        <p className="mt-2 text-xs leading-6">Banco {SITE.payment.bank} · Teléfono {SITE.payment.phone} · Cédula/RIF {SITE.payment.id}</p> :
        <p className="mt-2 text-xs text-white/70">Datos bancarios pendientes de configurar. Solicítalos a Juan antes de pagar.</p>}
    </div>
    {!confirmed && <PaymentSlide onComplete={()=>setConfirmed(true)}/>}
    {confirmed && <div className="mt-4 space-y-3">
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#c5ff33]/50 bg-[#c5ff33]/5 p-4 text-sm font-semibold text-[#c5ff33]">
        <Upload className="size-4"/> {receipt?"Cambiar comprobante":"Cargar comprobante"} · máx. 5 MB
        <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy||attempted||opened} onChange={e=>{
          const file=e.target.files?.[0]; if(!file)return;
          if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>5*1024*1024){
            setError("Selecciona una imagen JPG, PNG o WebP de hasta 5 MB.");e.target.value="";return;
          }
          setReceipt(file);setPdf(null);setPreparing(true);setError("");
        }}/>
      </label>
      {pdf && <div className="space-y-3 rounded-xl border border-white/15 bg-white/5 p-4">
        <p className="text-sm font-semibold text-white">Ficha lista con el comprobante incluido</p>
        <a href={pdf.url} download={pdf.file.name} className="inline-flex items-center gap-2 text-sm font-semibold text-[#c5ff33] underline">
          <Download className="size-4"/> Descargar PDF completo
        </a>
        <div>
          <button type="button" disabled={busy||checking||attempted||opened} onClick={()=>void send()} className="inline-flex items-center gap-2 rounded-full bg-[#c5ff33] px-5 py-3 text-sm font-bold text-black disabled:opacity-60">
            {business?<Paperclip className="size-4"/>:<MessageCircle className="size-4"/>}
            {opened?"Chat abierto":business?"Enviar PDF a Juan por WhatsApp":"Abrir chat de Juan"}
          </button>
        </div>
        <p className="text-xs text-white/65">{business
          ? "WhatsApp Business enviará el PDF con el comprobante y un mensaje de texto."
          : CLIENT_ATTACHMENT_NOTE}</p>
      </div>}
    </div>}
    {error && <p role="alert" className="mt-3 text-xs text-red-300">{error}</p>}
  </div>;
}
