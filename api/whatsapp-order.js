import { readOrderBundle } from "../server/order-files.mjs";

const limits=new Map();
function configured() {
  return /^v\d+\.\d+$/.test(process.env.WHATSAPP_GRAPH_VERSION||"") &&
    /^\d+$/.test(process.env.WHATSAPP_PHONE_NUMBER_ID||"") &&
    /^\d{8,15}$/.test(process.env.WHATSAPP_ORDER_TO||"") &&
    !!(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_DOCUMENT_TEMPLATE &&
       process.env.WHATSAPP_TEXT_TEMPLATE &&
       process.env.GOOGLE_SHEETS_WEBHOOK_URL && (process.env.ORDER_FILES_SECRET||"").length>=32);
}
function clean(value,max=200) {return String(value||"").replace(/[\r\n\t]+/g," ").replace(/\s+/g," ").trim().slice(0,max)||"—";}
async function graph(path,body,headers={}) {
  const res=await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION}/${path}`,{
    method:"POST",headers:{Authorization:`Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,...headers},
    body,signal:AbortSignal.timeout(20000)
  });
  const result=await res.json();
  if(!res.ok || result.error) throw Error("WhatsApp rechazó la solicitud.");
  return result;
}
async function media(bundle,part) {
  const meta=bundle.files[part], chunks=[];
  for(let start=0;start<meta.count;start+=4) {
    const results=await Promise.all(Array.from({length:Math.min(4,meta.count-start)},(_,i)=>bundle.readPart(part,start+i)));
    chunks.push(...results.map(r=>Buffer.from(r.data,"base64")));
  }
  const form=new FormData();
  form.append("messaging_product","whatsapp");
  form.append("type",meta.type);
  form.append("file",new Blob(chunks,{type:meta.type}),part===0?"Ficha.pdf":"Comprobante."+ (meta.type==="image/png"?"png":"jpg"));
  const result=await graph(process.env.WHATSAPP_PHONE_NUMBER_ID+"/media",form);
  if(!result.id) throw Error("No se pudo cargar el archivo a WhatsApp.");
  return result.id;
}
async function sendTemplate(name,header,parameters) {
  const result=await graph(process.env.WHATSAPP_PHONE_NUMBER_ID+"/messages",JSON.stringify({
    messaging_product:"whatsapp",to:process.env.WHATSAPP_ORDER_TO,type:"template",
    template:{name,language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE||"es"},
      components:[header,{type:"body",parameters:parameters.map(text=>({type:"text",text}))}]}
  }),{"Content-Type":"application/json"});
  if(!result.messages?.[0]?.id) throw Error("WhatsApp no confirmó la recepción de la solicitud.");
}
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method==="GET") return res.status(200).json({configured:configured()});
  if(req.method!=="POST") return res.status(405).json({error:"Método no permitido."});
  if(!configured()) return res.status(503).json({error:"WhatsApp Business no está configurado."});
  let bundle,claimed=false,accepted=0;
  try {
    if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host)
      return res.status(403).json({error:"Origen no permitido."});
    const ip=String(req.headers["x-forwarded-for"]||req.socket?.remoteAddress||"").split(",")[0];
    const now=Date.now(), entry=limits.get(ip);
    if(entry && entry.until>now && entry.count>=5) return res.status(429).json({error:"Demasiados envíos. Intenta más tarde."});
    limits.set(ip,entry&&entry.until>now?{...entry,count:entry.count+1}:{count:1,until:now+3600000});
    const b=typeof req.body==="string"?JSON.parse(req.body):req.body;
    if(!b || typeof b.token!=="string") return res.status(400).json({error:"Ficha inválida."});
    const folio=String(b.details?.folio||"");
    if(!/^R4-[A-Z0-9-]{6,40}$/.test(folio)) return res.status(400).json({error:"Folio inválido."});
    bundle=await readOrderBundle(b.token);
    await bundle.claim(folio);claimed=true;
    const pdfId=await media(bundle,0);
    const d=b.details||{};
    await sendTemplate(process.env.WHATSAPP_DOCUMENT_TEMPLATE,
      {type:"header",parameters:[{type:"document",document:{id:pdfId,filename:"Ficha.pdf"}}]},[clean(d.folio,40)]);
    accepted=1;
    const result=await graph(process.env.WHATSAPP_PHONE_NUMBER_ID+"/messages",JSON.stringify({
      messaging_product:"whatsapp",to:process.env.WHATSAPP_ORDER_TO,type:"template",
      template:{name:process.env.WHATSAPP_TEXT_TEMPLATE,language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE||"es"},
        components:[{type:"body",parameters:[
          clean(d.folio,40),clean(d.customer,80),clean(d.items,180),clean(d.total,40),
          clean(d.email,100),clean(d.phone,40),clean(d.dates,100),clean(d.notes,120)
        ].map(text=>({type:"text",text}))}]}
    }),{"Content-Type":"application/json"});
    if(!result.messages?.[0]?.id) throw Error("No se pudo confirmar el mensaje.");
    accepted=2;
    await bundle.update("sent");
    return res.status(200).json({ok:true});
  } catch {
    if(claimed) {try {await bundle.update(accepted?"partial":"failed");} catch {}}
    return res.status(502).json({error:accepted===2
      ?"WhatsApp aceptó la ficha y el mensaje. Revisa el chat antes de repetir."
      :accepted===1?"WhatsApp aceptó la ficha PDF. Revisa el chat antes de enviar el texto."
      :"No se pudo confirmar el envío. Revisa el chat antes de repetir."});
  }
}
