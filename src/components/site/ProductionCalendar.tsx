import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import { canUseVercelApi, fetchCalendarSchedule } from "@/lib/sheetsApi";

const HOLIDAYS = new Set(["01-01","04-19","05-01","06-24","07-05","07-24","10-12","12-24","12-25","12-31"]);
export interface ProductionReservation { folio?: string; start: string; delivery: string }
export const PREVIEW_RESERVATIONS_KEY = "r4-preview-reservations-v1";
export const PRODUCTION_DAYS = 10;
export function toISODate(d: Date): string {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
export function isBusinessDayISO(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(iso+"T12:00:00");
  return !Number.isNaN(d.getTime()) && toISODate(d) === iso && d.getDay() !== 0 && d.getDay() !== 6 && !HOLIDAYS.has(iso.slice(5));
}
export function addBusinessDaysISO(start: string, count: number): string {
  const d = new Date(start+"T12:00:00");
  if (Number.isNaN(d.getTime())) return nextBusinessDayISO();
  let n=0;
  while (n<count) { d.setDate(d.getDate()+1); if(isBusinessDayISO(toISODate(d))) n++; }
  return toISODate(d);
}
export function nextBusinessDayISO(from = new Date()): string {
  const d = new Date(from);
  while (!isBusinessDayISO(toISODate(d))) d.setDate(d.getDate()+1);
  return toISODate(d);
}
export function formatDateShortVE(iso: string): string {
  const d = new Date(iso+"T12:00:00");
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("es-VE",{day:"2-digit",month:"short",year:"numeric"});
}
export function readPreviewReservations(): ProductionReservation[] {
  try { return JSON.parse(localStorage.getItem(PREVIEW_RESERVATIONS_KEY) || "[]") as ProductionReservation[]; }
  catch { return []; }
}
export function hasCapacity(start: string, reservations: ProductionReservation[]): boolean {
  if (!isBusinessDayISO(start)) return false;
  const end=addBusinessDaysISO(start,PRODUCTION_DAYS);
  let day=start;
  while(day<end) {
    if(isBusinessDayISO(day) && reservations.filter(r=>r.start<=day && day<r.delivery).length>=3) return false;
    const d=new Date(day+"T12:00:00"); d.setDate(d.getDate()+1); day=toISODate(d);
  }
  return true;
}
interface Props {
  startDate: string; deliveryDate: string; orderQty: number;
  onChangeStart: (iso:string)=>void; onChangeDelivery:(iso:string)=>void;
}
export function ProductionCalendar({startDate,deliveryDate,onChangeStart,onChangeDelivery}:Props) {
  const minStart=useMemo(()=>nextBusinessDayISO(),[]);
  const [reservations,setReservations]=useState<ProductionReservation[]>(()=>canUseVercelApi()?[]:readPreviewReservations());
  const [ready,setReady]=useState(!canUseVercelApi());
  const [blocked,setBlocked]=useState<string[]>([]);
  const [legacy,setLegacy]=useState(false);
  const [month,setMonth]=useState(()=>new Date(startDate+"T12:00:00"));
  useEffect(()=>{
    let active=true;
    const refresh=()=>{
      if(canUseVercelApi()) {
        void fetchCalendarSchedule().then(data=>{
          if(!active) return;
          setReservations(data?.reservations ?? []);
          const old=data?.source==="google-sheets" && !Array.isArray(data.reservations);
          setLegacy(old);
          setBlocked([...(data?.blockedDates ?? []),...(old ? data?.busyDates ?? [] : [])]);
          setReady(data?.source==="google-sheets");
        });
      } else setReservations(readPreviewReservations());
    };
    refresh();
    window.addEventListener("storage",refresh); window.addEventListener("r4:reservations",refresh);
    return ()=>{active=false;window.removeEventListener("storage",refresh);window.removeEventListener("r4:reservations",refresh);};
  },[]);
  const availableStart=(iso:string)=>iso>=minStart && !blocked.includes(iso) && hasCapacity(iso,reservations);
  useEffect(()=>{
    if(!ready || availableStart(startDate)) return;
    let candidate=minStart;
    for(let i=0;i<730;i++){
      if(availableStart(candidate)){
        onChangeStart(candidate);
        onChangeDelivery(addBusinessDaysISO(candidate,PRODUCTION_DAYS));
        setMonth(new Date(candidate+"T12:00:00"));
        return;
      }
      const next=new Date(candidate+"T12:00:00");next.setDate(next.getDate()+1);candidate=toISODate(next);
    }
  },[ready,startDate,minStart,reservations,blocked,onChangeStart,onChangeDelivery]);
  const cells=useMemo(()=>{
    const y=month.getFullYear(), m=month.getMonth();
    const first=new Date(y,m,1), n=new Date(y,m+1,0).getDate();
    return [...Array((first.getDay()+6)%7).fill(null),...Array.from({length:n},(_,i)=>toISODate(new Date(y,m,i+1))) ] as (string|null)[];
  },[month]);
  return <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-[#c5ff33]"><CalendarDays className="size-4"/> Agenda de producción</span>
      <span className="flex items-center gap-1 text-xs text-white/65"><Clock className="size-3"/> 10 días hábiles</span>
    </div>
    <div className="mb-3 grid grid-cols-2 gap-2">
      <div className="rounded-xl border border-[#c5ff33]/50 bg-[#c5ff33]/10 p-3"><span className="block text-[10px] uppercase text-white/60">Inicio</span><strong className="text-sm">{formatDateShortVE(startDate)}</strong></div>
      <div className="rounded-xl border border-white/12 bg-black/40 p-3"><span className="block text-[10px] uppercase text-white/60">Entrega estimada</span><strong className="text-sm text-[#c5ff33]">{formatDateShortVE(deliveryDate)}</strong></div>
    </div>
    <div className="rounded-xl border border-white/10 bg-black/50 p-3">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Mes anterior" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))} className="rounded-full border border-white/20 px-3 py-1">‹</button>
        <strong className="text-xs capitalize">{month.toLocaleDateString("es-VE",{month:"long",year:"numeric"})}</strong>
        <button type="button" aria-label="Mes siguiente" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))} className="rounded-full border border-white/20 px-3 py-1">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-white/50">{["Lu","Ma","Mi","Ju","Vi","Sá","Do"].map(d=><span key={d}>{d}</span>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((iso,i)=>{
          if(!iso) return <span key={i}/>;
          const available=ready && availableStart(iso);
          const selected=iso===startDate, end=iso===deliveryDate;
          return <button key={iso} type="button" disabled={!available} title={available?"Disponible":"No disponible"} onClick={()=>{onChangeStart(iso);onChangeDelivery(addBusinessDaysISO(iso,PRODUCTION_DAYS));}}
            className={"h-8 rounded-lg text-xs font-semibold "+(!available?"cursor-not-allowed bg-red-500/10 text-red-300/65":selected?"bg-[#c5ff33] text-black":end?"border border-[#c5ff33] text-[#c5ff33]":"bg-white/5 text-white hover:bg-white/15")}>{Number(iso.slice(-2))}</button>;
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-white/65"><span><i className="mr-1 inline-block size-2 rounded-full bg-[#c5ff33]"/>Seleccionada</span><span><i className="mr-1 inline-block size-2 rounded-full bg-red-400"/>No disponible</span></div>
    </div>
    <p className="mt-2 text-xs text-white/60">Hasta 3 pedidos simultáneos por bloque de 10 días hábiles. La entrega se calcula al elegir el inicio.</p>
    {legacy && <p className="mt-2 text-xs text-amber-200">La disponibilidad de la agenda anterior requiere confirmación del equipo.</p>}
    {!ready && <p className="mt-2 text-xs text-amber-200">La agenda compartida aún no está conectada. Intenta de nuevo más tarde.</p>}
  </div>;
}
