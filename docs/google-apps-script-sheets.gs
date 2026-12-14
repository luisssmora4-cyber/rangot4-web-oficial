/**
 * RANGOT4 · Puente oficial Google Sheets ↔ rangot4.com (Vercel /api/sheets)
 *
 * Cómo activarlo (1 sola vez, 100% gratis):
 * 1. Abre tu hoja "RANGOT4 · Control Web (Club, Calendario y Pedidos)" en Google Sheets.
 * 2. Arriba entra en: Extensiones → Apps Script.
 * 3. Borra todo lo que salga y pega este código completo.
 * 4. Guarda (Ctrl+S / Cmd+S).
 * 5. Arriba a la derecha pulsa: Implementar → Nueva implementación.
 *    - Tipo: Aplicación web
 *    - Ejecutar como: Yo (tu cuenta)
 *    - Quién tiene acceso: Cualquier usuario
 * 6. Pulsa Implementar → Autorizar acceso → copia la "URL de la aplicación web" (termina en /exec).
 * 7. Pega esa URL en Vercel → Environment Variables como: GOOGLE_SHEETS_WEBHOOK_URL
 */

const TZ = "America/Caracas";

function formatNowVE() {
  return Utilities.formatDate(new Date(), TZ, "dd/MM/yyyy hh:mm a");
}

function normalizeIsoDate(raw) {
  if (!raw) return "";
  if (raw instanceof Date) {
    return Utilities.formatDate(raw, TZ, "yyyy-MM-dd");
  }
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    return iso[1] + "-" + ("0" + iso[2]).slice(-2) + "-" + ("0" + iso[3]).slice(-2);
  }
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    return dmy[3] + "-" + ("0" + dmy[2]).slice(-2) + "-" + ("0" + dmy[1]).slice(-2);
  }
  return "";
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName("CALENDARIO_OCUPADO");
    const busyDates = [];
    const blockedDates = [];
    const reasons = {};

    if (sheet && sheet.getLastRow() >= 2) {
      const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
      for (let i = 0; i < rows.length; i++) {
        const iso = normalizeIsoDate(rows[i][0]);
        const tipo = String(rows[i][1] || "Alta Demanda").toLowerCase();
        const motivo = String(rows[i][2] || "").trim();
        const activa = String(rows[i][3] || "SI").trim().toUpperCase();
        if (!iso || (activa !== "SI" && activa !== "SÍ" && activa !== "TRUE")) continue;

        if (tipo.indexOf("bloq") !== -1) {
          blockedDates.push(iso);
        } else {
          busyDates.push(iso);
        }
        if (motivo) reasons[iso] = motivo;
      }
    }

    return jsonOut({
      ok: true,
      busyDates: busyDates,
      blockedDates: blockedDates,
      reasons: reasons,
      updatedAt: formatNowVE(),
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const data = JSON.parse(raw);
    const action = String(data.action || "").toLowerCase();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const nowVE = formatNowVE();

    if (action === "club") {
      const sheet = ss.getSheetByName("CLUB_RANGOT4");
      if (!sheet) return jsonOut({ ok: false, error: "MISSING_CLUB_SHEET" });
      sheet.appendRow([
        nowVE,
        String(data.phone || "—"),
        String(data.email || "—"),
        String(data.source || "web"),
        String(data.origin || "rangot4.com"),
        "Nuevo",
      ]);
      return jsonOut({ ok: true, saved: "club" });
    }

    if (action === "order") {
      const sheet = ss.getSheetByName("PEDIDOS_FICHAS");
      if (!sheet) return jsonOut({ ok: false, error: "MISSING_ORDERS_SHEET" });
      sheet.appendRow([
        nowVE,
        String(data.folio || ""),
        String(data.clientKind || "Personal"),
        String(data.customerName || ""),
        String(data.companyName || "Particular"),
        String(data.phone || ""),
        String(data.email || ""),
        Number(data.totalQty || 1),
        Number(data.estimatedTotal || 0),
        String(data.productionStart || ""),
        String(data.requestedDelivery || ""),
        String(data.summary || ""),
      ]);
      return jsonOut({ ok: true, saved: "order" });
    }

    return jsonOut({ ok: false, error: "UNKNOWN_ACTION" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
