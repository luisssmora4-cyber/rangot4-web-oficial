/** Cliente ligero para conectar Club RangoT4, Calendario de Producción y Pedidos Firmados con /api/sheets en Vercel. */

import { getApiUrl } from "@/lib/apiBase";

export function canUseVercelApi(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return (
    host === "rangot4.com" ||
    host === "www.rangot4.com" ||
    host.endsWith(".vercel.app") ||
    host === "luisssmora4-cyber.github.io"
  );
}

export interface CalendarSchedulePayload {
  source: "google-sheets" | "local-default";
  busyDates: string[];
  blockedDates: string[];
  reasons: Record<string, string>;
  reservations?: { start: string; delivery: string }[];
}

export async function fetchCalendarSchedule(): Promise<CalendarSchedulePayload | null> {
  if (!canUseVercelApi()) return null;
  try {
    const res = await fetch(getApiUrl("/api/sheets?action=calendar"), { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<CalendarSchedulePayload> & { ok?: boolean };
    if (!data.ok) return null;
    return {
      source: data.source === "google-sheets" ? "google-sheets" : "local-default",
      busyDates: Array.isArray(data.busyDates) ? data.busyDates : [],
      blockedDates: Array.isArray(data.blockedDates) ? data.blockedDates : [],
      reasons: data.reasons && typeof data.reasons === "object" ? data.reasons : {},
      reservations: Array.isArray(data.reservations) ? data.reservations : undefined,
    };
  } catch {
    return null;
  }
}

export async function saveClubLeadToSheets(payload: {
  phone: string | null;
  email: string | null;
  source: "mobile" | "desktop";
}): Promise<boolean> {
  if (!canUseVercelApi()) return false;
  try {
    const res = await fetch(getApiUrl("/api/sheets"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "club",
        phone: payload.phone ?? "",
        email: payload.email ?? "",
        source: payload.source,
      }),
    });
    const result = await res.json().catch(() => null);
    return res.ok && result?.ok === true && result?.saved === "club";
  } catch {
    return false;
  }
}

export async function saveSignedOrderToSheets(payload: {
  folio: string;
  clientKind: "Personal" | "Empresa";
  customerName: string;
  companyName: string;
  phone: string;
  email: string;
  totalQty: number;
  estimatedTotal: number;
  productionStart: string;
  requestedDelivery: string;
  summary: string;
}): Promise<boolean> {
  if (!canUseVercelApi()) return false;
  try {
    const res = await fetch(getApiUrl("/api/sheets"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "order",
        ...payload,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
