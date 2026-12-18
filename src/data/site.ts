// Datos de contacto y marca (editar aquí)
export const SITE = {
  whatsapp: "584241218813",
  whatsappLabel: "+58 424-1218813",
  // Número de Juan para pedidos grandes y cotizaciones corporativas (actualizar aquí si cambia)
  whatsappJuan: "584241218813",
  instagram: "@rangot4",
  payment: {
    bank: import.meta.env.VITE_PAYMENT_BANK || "Banesco",
    phone: import.meta.env.VITE_PAYMENT_PHONE || "04241218813",
    id: import.meta.env.VITE_PAYMENT_ID || "21376364",
  },
};

export const TEXTURES_PAGE_PATH = "/texturas-exclusivas";

export const waLink = (msg: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`;
export const waJuanLink = (msg:string) => `https://wa.me/${SITE.whatsappJuan}?text=${encodeURIComponent(msg)}`;
export function textureRequestLink(kind: "initial" | "extra" | "renew" = "initial") {
  const p = SITE.payment;
  const paymentDetails = p.bank && p.phone && p.id
    ? `Banco: ${p.bank}\nTeléfono: ${p.phone}\nCédula/RIF: ${p.id}`
    : "Escríbeme para enviarte los datos de pago móvil.";
  return `https://wa.me/${SITE.whatsappJuan}?text=${encodeURIComponent([
    kind === "renew"
      ? "Hola Juan. Soy cliente registrado y quiero renovar mi acceso VIP a Texturas Exclusivas."
      : "Hola Juan. Quiero solicitar mi código VIP para Texturas Exclusivas de RangoT4.",
    "",
    "*Para ti, cliente*",
    ...(kind === "renew"
      ? ["La renovación no tiene costo. Por favor, confírmame el acceso."]
      : [
          `Monto a pagar: ${kind === "extra" ? "10" : "13"} €.`,
          "Pago móvil RangoT4:",
          paymentDetails,
          "Cuando realice el pago, te enviaré el comprobante por aquí.",
        ]),
  ].join("\n"))}`;
}

export const waBigOrderLink = (extra?: string) =>
  `https://wa.me/${SITE.whatsappJuan}?text=${encodeURIComponent(
    extra
      ? `Hola Juan (RangoT4), quiero cotizar un pedido grande / corporativo. ${extra}`
      : "Hola Juan (RangoT4), quiero solicitar una cotización para un pedido grande / corporativo.",
  )}`;

/** Logos de clientes de prueba (carpeta 09_LOGOS_CLIENTES de Drive) */
export const CLIENTES: { file: string; name: string; h: number }[] = [
  { file: "logo_01_01_logo_mppd_ministerio_.webp", name: "Ministerio de Defensa", h: 44 },
  { file: "logo_11_23_logo_seniat_4k.webp", name: "SENIAT", h: 26 },
  { file: "logo_05_06_logo_gnb_guardia_naci.webp", name: "Guardia Nacional Bolivariana", h: 44 },
  { file: "logo_07_13_logo_dgcim_4k.webp", name: "DGCIM", h: 40 },
  { file: "logo_04_05_logo_aviacion_militar.webp", name: "Aviación Militar Bolivariana", h: 44 },
  { file: "logo_14_29_logo_mpps_ministerio_.webp", name: "Ministerio de Salud", h: 30 },
  { file: "logo_03_04_logo_armada_bolivaria.webp", name: "Armada Bolivariana", h: 44 },
  { file: "logo_09_15_logo_pnb_policia_naci.webp", name: "Policía Nacional Bolivariana", h: 44 },
  { file: "logo_02_02_logo_ceofanb_4k.webp", name: "CEOFANB", h: 44 },
  { file: "logo_13_26_logo_pdvsa_rojo_4k.webp", name: "PDVSA", h: 34 },
  { file: "logo_10_16_logo_cicpc_4k.webp", name: "CICPC", h: 44 },
  { file: "logo_06_11_logo_mpprijp_interior.webp", name: "Interior, Justicia y Paz", h: 44 },
  { file: "logo_15_30_logo_conas_4k.webp", name: "CONAS", h: 42 },
  { file: "logo_16_31_logo_conviasa_naranja.webp", name: "Conviasa", h: 22 },
  { file: "logo_08_14_logo_sebin_4k.webp", name: "SEBIN", h: 44 },
  { file: "logo_12_24_logo_4th_world_cadet_.webp", name: "World Cadet Games", h: 44 },
];
