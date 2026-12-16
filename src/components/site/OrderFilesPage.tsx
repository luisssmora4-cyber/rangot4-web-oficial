import { useEffect, useState } from "react";
import { downloadOrderFile, getOrderFileMetadata } from "@/lib/orderFileShare";

export function OrderFilesPage({token}:{token:string}) {
  const [files,setFiles]=useState<Awaited<ReturnType<typeof getOrderFileMetadata>>>([]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState<number|null>(null);
  useEffect(()=>{void getOrderFileMetadata(token).then(setFiles).catch(()=>setError("Este enlace venció o no está disponible."));},[token]);
  return <main className="min-h-screen bg-neutral-950 px-5 py-16 text-white">
    <div className="mx-auto max-w-lg rounded-2xl border border-white/15 p-6">
      <p className="text-xs font-bold tracking-widest text-[#c5ff33]">RANGOT4</p>
      <h1 className="mt-2 text-2xl font-bold">Archivos de la ficha</h1>
      <p className="mt-2 text-sm text-white/70">Descarga la ficha firmada y el comprobante de pago.</p>
      <div className="mt-5 space-y-3">{files.map((f,i)=><button key={i} type="button" disabled={busy!==null} onClick={()=>{
        setBusy(i);setError("");
        void downloadOrderFile(token,i,f).catch(()=>setError("No se pudo descargar el archivo.")).finally(()=>setBusy(null));
      }} className="block w-full rounded-xl border border-white/20 p-3 text-left text-sm">
        {busy===i?"Descargando…":i===0?"Descargar ficha PDF":"Descargar comprobante"}
        <span className="mt-1 block break-all text-xs text-white/55">{f.name}</span>
      </button>)}</div>
      {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
    </div>
  </main>;
}
