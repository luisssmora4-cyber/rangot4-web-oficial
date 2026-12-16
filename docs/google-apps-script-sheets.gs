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

function productionDay(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(iso + "T12:00:00Z");
  if (isNaN(d.getTime()) || d.toISOString().slice(0,10) !== iso) return false;
  return d.getUTCDay() !== 0 && d.getUTCDay() !== 6 &&
    ["01-01","04-19","05-01","06-24","07-05","07-24","10-12","12-24","12-25","12-31"].indexOf(iso.slice(5)) < 0;
}
function nextDate(iso) {
  const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate()+1); return d.toISOString().slice(0,10);
}
function productionEnd(start) {
  let day=start, n=0;
  while(n<10) {day=nextDate(day); if(productionDay(day)) n++;}
  return day;
}
function orderReservations(sheet) {
  if (!sheet || sheet.getLastRow()<2) return [];
  return sheet.getRange(2,1,sheet.getLastRow()-1,13).getValues().filter(r=>!["cancelado","rechazado"].includes(String(r[12]||"").trim().toLowerCase())).map(r=>({
    folio:String(r[1]||""), start:normalizeIsoDate(r[9]), delivery:normalizeIsoDate(r[10])
  })).filter(r=>r.start && r.delivery);
}
function productionCapacity(start, rows) {
  const end=productionEnd(start); let day=start;
  while(day<end) {
    if(productionDay(day) && rows.filter(r=>r.start<=day && day<r.delivery).length>=3) return false;
    day=nextDate(day);
  }
  return true;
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
      reservations: orderReservations(ss.getSheetByName("PEDIDOS_FICHAS")).map(r=>({start:r.start,delivery:r.delivery})),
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

    if (action === "orderfiles") return handleOrderFiles(data);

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
      const lock=LockService.getScriptLock();
      if (!lock.tryLock(10000)) return jsonOut({ok:false,error:"BUSY"});
      try {
        const sheet=ss.getSheetByName("PEDIDOS_FICHAS");
        if(!sheet) return jsonOut({ok:false,error:"MISSING_ORDERS_SHEET"});
        const folio=String(data.folio||""), start=String(data.productionStart||""), delivery=String(data.requestedDelivery||"");
        const rows=orderReservations(sheet);
        if(rows.some(r=>r.folio===folio)) return jsonOut({ok:true,saved:"order"});
        const today=Utilities.formatDate(new Date(),TZ,"yyyy-MM-dd");
        if(!folio || !productionDay(start) || start<today || delivery!==productionEnd(start))
          return jsonOut({ok:false,error:"INVALID_DATES"});
        const calendar=ss.getSheetByName("CALENDARIO_OCUPADO");
        if(calendar && calendar.getLastRow()>=2) {
          const blocked=calendar.getRange(2,1,calendar.getLastRow()-1,4).getValues().some(r=>
            normalizeIsoDate(r[0])===start && String(r[1]||"").toLowerCase().indexOf("bloq")!==-1 &&
            ["SI","SÍ","TRUE"].includes(String(r[3]||"SI").trim().toUpperCase()));
          if(blocked) return jsonOut({ok:false,error:"DATE_BLOCKED"});
        }
        if(!productionCapacity(start,rows)) return jsonOut({ok:false,error:"CAPACITY_FULL"});
        sheet.appendRow([
          nowVE, folio, String(data.clientKind||"Personal"), String(data.customerName||""),
          String(data.companyName||"Particular"), String(data.phone||""), String(data.email||""),
          Number(data.totalQty||0), Number(data.estimatedTotal||0), start, delivery,
          String(data.summary||""), "Pendiente de confirmación de pago"
        ]);
        SpreadsheetApp.flush();
        return jsonOut({ok:true,saved:"order"});
      } finally {lock.releaseLock();}
    }

    return jsonOut({ ok: false, error: "UNKNOWN_ACTION" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

// Archivos privados de fichas. Configurar ORDER_FILES_SECRET y ORDER_FILES_FOLDER_ID
// en Propiedades del script. La carpeta debe permanecer privada.
function handleOrderFiles(data) {
  const props=PropertiesService.getScriptProperties();
  const secret=props.getProperty("ORDER_FILES_SECRET");
  const folderId=props.getProperty("ORDER_FILES_FOLDER_ID");
  if(!secret || !folderId || data.secret!==secret || !/^[a-f0-9-]{36}$/.test(String(data.id||"")))
    return jsonOut({ok:false});
  const folder=DriveApp.getFolderById(folderId);
  const prefix="r4_"+data.id+"_";
  const find=function(name){const it=folder.getFilesByName(prefix+name);return it.hasNext()?it.next():null;};
  const manifest=find("manifest.json");
  const op=data.operation;
  if(op==="chunk") {
    if(manifest || ![0,1].includes(data.part) || !Number.isInteger(data.index) || data.index<0 || data.index>=50 ||
       typeof data.data!=="string" || data.data.length>699052 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data.data)) return jsonOut({ok:false});
    const name=data.part+"-"+data.index+".json";
    if(find(name)) return jsonOut({ok:false});
    folder.createFile(prefix+name,JSON.stringify({data:data.data}),MimeType.PLAIN_TEXT);
    return jsonOut({ok:true});
  }
  if(op==="finish") {
    if(manifest || !Array.isArray(data.files) || data.files.length<1 || data.files.length>2) return jsonOut({ok:false});
    for(let p=0;p<data.files.length;p++){
      const count=data.files[p].count;
      if(!Number.isInteger(count)||count<1||count>50) return jsonOut({ok:false});
      for(let i=0;i<count;i++) if(!find(p+"-"+i+".json")) return jsonOut({ok:false});
    }
    folder.createFile(prefix+"manifest.json",JSON.stringify({ok:true,files:data.files}),MimeType.PLAIN_TEXT);
    return jsonOut({ok:true});
  }
  if(!manifest) return jsonOut({ok:false});
  if(op==="claim" || op==="delivery") {
    const lock=LockService.getScriptLock();
    if(!lock.tryLock(10000)) return jsonOut({ok:false});
    try {
      const meta=JSON.parse(manifest.getBlob().getDataAsString());
      if(op==="claim") {
        if(meta.deliveryState || !/^[a-f0-9]{64}$/.test(String(data.orderKey||""))) return jsonOut({ok:false});
        const keyName="r4_delivery_"+data.orderKey+".json";
        if(folder.getFilesByName(keyName).hasNext()) return jsonOut({ok:false});
        folder.createFile(keyName,JSON.stringify({id:data.id,created:Date.now()}),MimeType.PLAIN_TEXT);
        meta.deliveryState="sending";
      } else {
        if(meta.deliveryState!=="sending" || !["partial","sent","failed"].includes(data.state)) return jsonOut({ok:false});
        meta.deliveryState=data.state;
      }
      manifest.setContent(JSON.stringify(meta));
      return jsonOut({ok:true});
    } finally {lock.releaseLock();}
  }
  if(op==="manifest") return ContentService.createTextOutput(manifest.getBlob().getDataAsString()).setMimeType(ContentService.MimeType.JSON);
  if(op==="read" && [0,1].includes(data.part) && Number.isInteger(data.index) && data.index>=0 && data.index<50) {
    const meta=JSON.parse(manifest.getBlob().getDataAsString());
    if(data.index>=meta.files[data.part].count) return jsonOut({ok:false});
    const file=find(data.part+"-"+data.index+".json");
    if(!file) return jsonOut({ok:false});
    const part=JSON.parse(file.getBlob().getDataAsString());
    return jsonOut({ok:true,data:part.data});
  }
  return jsonOut({ok:false});
}
// Programar diariamente para eliminar archivos vencidos tras 8 días.
function cleanupOrderFiles() {
  const folderId=PropertiesService.getScriptProperties().getProperty("ORDER_FILES_FOLDER_ID");
  if(!folderId) return;
  const files=DriveApp.getFolderById(folderId).getFiles(), cutoff=Date.now()-8*86400000;
  while(files.hasNext()){
    const f=files.next();
    if(/^r4_[a-f0-9-]{36}_/.test(f.getName()) && f.getDateCreated().getTime()<cutoff) f.setTrashed(true);
    if(/^r4_delivery_[a-f0-9]{64}\.json$/.test(f.getName()) && f.getDateCreated().getTime()<Date.now()-30*86400000) f.setTrashed(true);
  }
}
