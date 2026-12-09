// Auto-generado: modelos de la campaña 2027 (fotos 4K de Drive) con el color dominante de cada foto
export interface Modelo { n: number; code: string; name: string; series: string; price: number; focalY: number; glow: string }
export const MODELOS: Modelo[] = [
  {
    "n": 1,
    "code": "R4-CHQ-009",
    "name": "SIERRA NEVADA",
    "series": "Cumbre",
    "price": 50,
    "focalY": 0.16,
    "glow": "#72b8ff"
  },
  {
    "n": 2,
    "code": "R4-CHQ-018",
    "name": "AMAZONAS ÉLITE",
    "series": "Selva",
    "price": 60,
    "focalY": 0.2,
    "glow": "#ffe465"
  },
  {
    "n": 3,
    "code": "R4-CHQ-031",
    "name": "ÁVILA NEBLINA",
    "series": "Alta Montaña",
    "price": 70,
    "focalY": 0.18,
    "glow": "#72ffe2"
  },
  {
    "n": 4,
    "code": "R4-CHQ-042",
    "name": "MUCUBAJÍ NOCTURNO",
    "series": "Páramo",
    "price": 70,
    "focalY": 0.24,
    "glow": "#6091ff"
  },
  {
    "n": 5,
    "code": "R4-CHQ-055",
    "name": "ARENA BLINDADA",
    "series": "Comando",
    "price": 60,
    "focalY": 0.1,
    "glow": "#ffae72"
  },
  {
    "n": 6,
    "code": "R4-CHQ-076",
    "name": "HELIPUERTO CARIBE",
    "series": "Costa",
    "price": 50,
    "focalY": 0.14,
    "glow": "#1863ff"
  },
  {
    "n": 7,
    "code": "R4-CHQ-077",
    "name": "COSTA NAVAL PRO",
    "series": "Caribe",
    "price": 70,
    "focalY": 0.18,
    "glow": "#006bff"
  },
  {
    "n": 8,
    "code": "R4-CHQ-071",
    "name": "COMANDO ÁVILA",
    "series": "Caracas",
    "price": 50,
    "focalY": 0.18,
    "glow": "#ff9e72"
  },
  {
    "n": 9,
    "code": "R4-CHQ-083",
    "name": "ESCOLTA SALTO ÁNGEL",
    "series": "Canaima",
    "price": 70,
    "focalY": 0.08,
    "glow": "#4c94ff"
  },
  {
    "n": 10,
    "code": "R4-CHQ-094",
    "name": "COBRE PÁRAMO",
    "series": "Altura",
    "price": 60,
    "focalY": 0.08,
    "glow": "#ff3b24"
  },
  {
    "n": 11,
    "code": "R4-CHQ-089",
    "name": "ESCUADRÓN ARENA",
    "series": "Despliegue",
    "price": 50,
    "focalY": 0.42,
    "glow": "#ffe872"
  },
  {
    "n": 12,
    "code": "R4-CHQ-098",
    "name": "STEALTH URBANO",
    "series": "Operaciones",
    "price": 70,
    "focalY": 0.16,
    "glow": "#98ff72"
  },
  {
    "n": 13,
    "code": "R4-CHQ-091",
    "name": "TEPUY NAVAL",
    "series": "Gran Sabana",
    "price": 60,
    "focalY": 0.16,
    "glow": "#3fffa8"
  },
  {
    "n": 14,
    "code": "R4-CHQ-064",
    "name": "SELVA PROFUNDA",
    "series": "Bosque",
    "price": 60,
    "focalY": 0.18,
    "glow": "#caff67"
  }
]
export const photo = (n: number, size: "card" | "full" = "card") =>
  `${import.meta.env.BASE_URL}assets/photos/nuevo_${String(n).padStart(2, "0")}_${size}.webp`
