/** Resuelve la URL base de las funciones serverless (/api/cleo y /api/sheets).
 *  En rangot4.com y despliegues de Vercel usa rutas relativas (mismo origen);
 *  en la vista previa / simulador de GitHub Pages conecta directo a https://rangot4.com. */
export function getApiUrl(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (typeof window === "undefined") return clean;
  const host = window.location.hostname;
  if (host === "rangot4.com" || host === "www.rangot4.com" || host.endsWith(".vercel.app")) {
    return clean;
  }
  return `https://rangot4.com${clean}`;
}
