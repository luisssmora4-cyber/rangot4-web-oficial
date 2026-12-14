import { useEffect, useState } from "react";

const CACHE_KEY = "r4-bcv-usd-rate-v1";
const CACHE_MS = 3 * 60 * 60 * 1000;

export interface BcvRateState {
  value: number | null;
  updatedAt: string | null;
}

let pending: Promise<BcvRateState> | null = null;

function readCache(): BcvRateState | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as BcvRateState & { savedAt?: number };
    return cached.value && cached.savedAt && Date.now() - cached.savedAt < CACHE_MS
      ? { value: cached.value, updatedAt: cached.updatedAt }
      : null;
  } catch {
    return null;
  }
}

async function loadRate(): Promise<BcvRateState> {
  const cached = typeof localStorage !== "undefined" ? readCache() : null;
  if (cached) return cached;
  if (!pending) {
    pending = fetch("https://ve.dolarapi.com/v1/dolares/oficial", { headers: { Accept: "application/json" } })
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo consultar la tasa BCV");
        const data = (await response.json()) as { venta?: number; promedio?: number; fechaActualizacion?: string };
        const value = Number(data.venta ?? data.promedio);
        const result: BcvRateState = {
          value: Number.isFinite(value) && value > 0 ? value : null,
          updatedAt: data.fechaActualizacion ?? null,
        };
        if (result.value) {
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ ...result, savedAt: Date.now() }));
          } catch {
            // La tasa también puede mostrarse si el navegador bloquea el almacenamiento local.
          }
        }
        return result;
      })
      .catch(() => ({ value: null, updatedAt: null }))
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

export function useBcvRate() {
  const [state, setState] = useState<BcvRateState>(() =>
    typeof localStorage !== "undefined" ? readCache() ?? { value: null, updatedAt: null } : { value: null, updatedAt: null },
  );

  useEffect(() => {
    let active = true;
    void loadRate().then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
