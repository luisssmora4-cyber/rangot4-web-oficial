import * as React from "react";

export type SurfaceTheme = "auto" | "dark" | "light";

/** Resuelve "auto" mirando la clase .dark/.light de <html> y, si no hay, la preferencia del sistema. */
export function useSurfaceTheme(theme: SurfaceTheme = "auto"): "dark" | "light" {
  const read = React.useCallback((): "dark" | "light" => {
    if (theme !== "auto") return theme;
    if (typeof document === "undefined") return "dark";
    const cl = document.documentElement.classList;
    if (cl.contains("dark")) return "dark";
    if (cl.contains("light")) return "light";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }, [theme]);

  const [resolved, setResolved] = React.useState<"dark" | "light">(read);
  React.useEffect(() => setResolved(read()), [read]);
  return resolved;
}
