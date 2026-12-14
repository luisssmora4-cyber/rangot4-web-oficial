import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Sparkles } from "lucide-react";
import { fetchCalendarSchedule } from "@/lib/sheetsApi";

/** Fechas de respaldo cuando no hay conexión a Google Sheets */
const HIGH_DEMAND_OFFSETS_BUSINESS_DAYS = [2, 3, 7, 13, 14];

const FIXED_HOLIDAYS = new Set(["01-01", "04-19", "05-01", "06-24", "07-05", "07-24", "10-12", "12-24", "12-25", "12-31"]);
const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
const WEEKDAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isBusinessDayISO(iso: string): boolean {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  const wd = d.getDay();
  if (wd === 0 || wd === 6) return false;
  const md = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return !FIXED_HOLIDAYS.has(md);
}

export function addBusinessDaysISO(startIso: string, count: number): string {
  const d = new Date(`${startIso}T12:00:00`);
  let added = 0;
  while (added < count) {
    d.setDate(d.getDate() + 1);
    if (isBusinessDayISO(toISODate(d))) added += 1;
  }
  return toISODate(d);
}

export function nextBusinessDayISO(from = new Date()): string {
  const d = new Date(from);
  while (!isBusinessDayISO(toISODate(d))) d.setDate(d.getDate() + 1);
  return toISODate(d);
}

export function formatDateShortVE(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" });
}

interface Props {
  startDate: string;
  deliveryDate: string;
  orderQty: number;
  onChangeStart: (iso: string) => void;
  onChangeDelivery: (iso: string) => void;
}

/** Calendario visual interactivo estilo agenda de citas para elegir Fecha de Inicio y Fecha de Entrega:
 *  - Estándar: 10 días hábiles · Lotes grandes (100+ uds): 15 días hábiles.
 *  - Sincroniza en tiempo real las fechas de alta demanda y bloqueadas desde Google Sheets (CALENDARIO_OCUPADO). */
export function ProductionCalendar({ startDate, deliveryDate, orderQty, onChangeStart, onChangeDelivery }: Props) {
  const todayIso = useMemo(() => toISODate(new Date()), []);
  const minStartIso = useMemo(() => nextBusinessDayISO(new Date()), []);
  const isLargeOrder = orderQty >= 100;
  const requiredDays = isLargeOrder ? 15 : 10;
  const minDeliveryIso = useMemo(() => addBusinessDaysISO(startDate, requiredDays), [startDate, requiredDays]);

  const [sheetSchedule, setSheetSchedule] = useState<{
    fromSheets: boolean;
    busy: Set<string>;
    blocked: Set<string>;
    reasons: Record<string, string>;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchCalendarSchedule().then((data) => {
      if (!alive || !data || data.source !== "google-sheets") return;
      setSheetSchedule({
        fromSheets: true,
        busy: new Set(data.busyDates),
        blocked: new Set(data.blockedDates),
        reasons: data.reasons,
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  const busyDates = useMemo(() => {
    if (sheetSchedule?.fromSheets) return sheetSchedule.busy;
    const set = new Set<string>();
    for (const off of HIGH_DEMAND_OFFSETS_BUSINESS_DAYS) {
      set.add(addBusinessDaysISO(minStartIso, off));
    }
    return set;
  }, [minStartIso, sheetSchedule]);

  const blockedDates = useMemo(() => sheetSchedule?.blocked ?? new Set<string>(), [sheetSchedule]);

  const [picking, setPicking] = useState<"start" | "delivery">("start");
  const initialDate = new Date(`${startDate}T12:00:00`);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [advisory, setAdvisory] = useState<string | null>(null);

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Lunes = 0 ... Domingo = 6
    const offset = (first.getDay() + 6) % 7;
    const list: (string | null)[] = Array(offset).fill(null);
    for (let day = 1; day <= totalDays; day += 1) {
      list.push(toISODate(new Date(viewYear, viewMonth, day)));
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleSelectDay = (iso: string) => {
    if (!isBusinessDayISO(iso) || blockedDates.has(iso)) return;
    const isBusy = busyDates.has(iso);
    const customReason = sheetSchedule?.reasons[iso];

    if (picking === "start") {
      if (iso < minStartIso) return;
      onChangeStart(iso);
      const nextMinDel = addBusinessDaysISO(iso, requiredDays);
      if (deliveryDate < nextMinDel) onChangeDelivery(nextMinDel);
      if (isBusy) {
        setAdvisory(
          `${customReason ? `${customReason}. ` : ""}Esta fecha tiene alta demanda de producción. Si resulta posible realizar tu pedido en esta fecha seleccionada te lo confirmaremos de inmediato; por los momentos te recomendamos elegir otra fecha disponible para agilizar tu entrega.`,
        );
      } else {
        setAdvisory(null);
        setPicking("delivery");
      }
    } else {
      if (iso < minDeliveryIso) {
        setAdvisory(
          `Tu entrega ideal comienza desde el ${formatDateShortVE(minDeliveryIso)} (${requiredDays} días hábiles desde el inicio elegido).`,
        );
        return;
      }
      onChangeDelivery(iso);
      if (isBusy) {
        setAdvisory(
          `${customReason ? `${customReason}. ` : ""}Esta fecha cuenta con alta demanda en taller. Si es posible entregar en esta fecha seleccionada te avisaremos enseguida; mientras tanto te recomendamos elegir otra fecha disponible.`,
        );
      } else {
        setAdvisory(null);
      }
    }
  };

  const startBusy = busyDates.has(startDate);
  const deliveryBusy = busyDates.has(deliveryDate);

  return (
    <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-[#c5ff33]" />
          <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#c5ff33]">
            Agenda de inicio y entrega
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-white/75">
          <Clock className="size-3 text-[#c5ff33]" />
          {requiredDays} días hábiles estimados
        </span>
      </div>

      {/* Selector paso 1 (Inicio) y paso 2 (Entrega) */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setPicking("start")}
          className={`rounded-xl border px-3 py-2 text-left transition ${
            picking === "start"
              ? "border-[#c5ff33] bg-[#c5ff33]/12"
              : "border-white/12 bg-black/45 hover:border-white/30"
          }`}
        >
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/55">
            1. Fecha de inicio
          </span>
          <span className="mt-0.5 block text-xs font-bold text-white">{formatDateShortVE(startDate)}</span>
        </button>

        <button
          type="button"
          onClick={() => setPicking("delivery")}
          className={`rounded-xl border px-3 py-2 text-left transition ${
            picking === "delivery"
              ? "border-[#c5ff33] bg-[#c5ff33]/12"
              : "border-white/12 bg-black/45 hover:border-white/30"
          }`}
        >
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/55">
            2. Fecha de entrega
          </span>
          <span className="mt-0.5 block text-xs font-bold text-[#c5ff33]">{formatDateShortVE(deliveryDate)}</span>
        </button>
      </div>

      {/* Navegación de mes */}
      <div className="rounded-xl border border-white/10 bg-black/55 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Mes anterior"
            className="grid size-7 place-items-center rounded-full border border-white/12 text-white/70 transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-xs font-bold tracking-wide text-white">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Mes siguiente"
            className="grid size-7 place-items-center rounded-full border border-white/12 text-white/70 transition hover:border-[#c5ff33] hover:text-[#c5ff33]"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {/* Cabecera de días */}
        <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-white/45">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        {/* Grilla de días */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((iso, idx) => {
            if (!iso) return <div key={`empty-${idx}`} className="h-8" />;
            const dayNum = Number(iso.slice(-2));
            const biz = isBusinessDayISO(iso);
            const isBlocked = blockedDates.has(iso);
            const past = iso < (picking === "start" ? minStartIso : minDeliveryIso);
            const disabled = !biz || isBlocked || (picking === "start" && iso < minStartIso);
            const isStart = iso === startDate;
            const isDelivery = iso === deliveryDate;
            const inSpan = iso > startDate && iso < deliveryDate;
            const isBusy = biz && !isBlocked && busyDates.has(iso);
            const isToday = iso === todayIso;
            const reason = sheetSchedule?.reasons[iso];

            return (
              <button
                key={iso}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectDay(iso)}
                title={
                  isBlocked
                    ? reason || "Agenda completa en taller · elige otra fecha disponible"
                    : !biz
                      ? "Fin de semana o feriado"
                      : isBusy
                        ? reason
                          ? `${reason} · alta demanda`
                          : "Alta demanda · sujeto a confirmación rápida"
                        : `Disponible · ${formatDateShortVE(iso)}`
                }
                className={`relative flex h-8 flex-col items-center justify-center rounded-lg text-[11.5px] font-semibold tabular-nums transition ${
                  isStart || isDelivery
                    ? "bg-[#c5ff33] font-extrabold text-black shadow-[0_0_12px_rgba(197,255,51,0.45)]"
                    : inSpan
                      ? "bg-[#c5ff33]/18 text-[#e8ff99]"
                      : disabled
                        ? "cursor-default text-white/20"
                        : past && picking === "delivery"
                          ? "text-white/35 hover:bg-white/5"
                          : isBusy
                            ? "border border-amber-400/45 bg-amber-400/12 text-amber-200 hover:border-amber-300"
                            : "bg-white/[0.04] text-white/85 hover:border-[#c5ff33]/60 hover:bg-white/12"
                } ${isToday && !isStart && !isDelivery ? "ring-1 ring-white/35" : ""}`}
              >
                <span>{dayNum}</span>
                {isBusy && !isStart && !isDelivery && (
                  <span className="absolute bottom-0.5 size-1 rounded-full bg-amber-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Leyenda clara */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-white/8 pt-2 text-[10px] text-white/55">
          <span className="inline-flex items-center gap-1">
            <i className="size-2 rounded-full bg-[#c5ff33]" /> Tu rango ({requiredDays} d. hábiles)
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="size-2 rounded-full bg-amber-400" /> Alta demanda (en revisión)
          </span>
        </div>
      </div>

      {/* Aviso positivo si se elige fecha en alta demanda o pedido grande */}
      {(advisory || startBusy || deliveryBusy) && (
        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-[11px] leading-relaxed text-amber-100">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
          <p>
            {advisory ??
              "Tu fecha elegida presenta alta demanda de taller. Si es posible hacer el trabajo en esa fecha te lo avisaremos de inmediato; mientras tanto te recomendamos seleccionar otra fecha disponible."}
          </p>
        </div>
      )}

      {isLargeOrder && (
        <p className="mt-2 rounded-xl border border-[#c5ff33]/35 bg-[#c5ff33]/[0.07] px-3 py-2 text-[11px] leading-relaxed text-[#d9ff9d]">
          Pedido corporativo de {orderQty.toLocaleString("es-VE")} prendas: reservamos {requiredDays} días hábiles para
          asegurar calidad 4K y confirmamos fecha exacta contigo vía WhatsApp.
        </p>
      )}
    </div>
  );
}
