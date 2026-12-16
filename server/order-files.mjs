import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

const CHUNK=512*1024, MAX=25*1024*1024;
const devSecret=randomBytes(32);
const requests=new Map();
const localRoot=join(tmpdir(),"rangot4-order-preview");
const secret=()=>process.env.ORDER_FILES_SECRET || (process.env.NODE_ENV==="production" ? "" : devSecret);
function sign(value) {return createHmac("sha256",secret()).update(value).digest("base64url");}
function tokenFor(id,exp) {
  const payload=Buffer.alloc(20);
  Buffer.from(id.replace(/-/g,""),"hex").copy(payload);
  payload.writeUInt32BE(Math.floor(exp/1000),16);
  const mac=createHmac("sha256",secret()).update(payload).digest().subarray(0,16);
  return Buffer.concat([payload,mac]).toString("base64url");
}
function verify(token) {
  if(!secret() || typeof token!=="string" || token.length>500) throw Error("Token inválido.");
  if(/^[A-Za-z0-9_-]{48}$/.test(token)) {
    const raw=Buffer.from(token,"base64url"), payload=raw.subarray(0,20);
    const mac=createHmac("sha256",secret()).update(payload).digest().subarray(0,16);
    if(raw.length!==36 || !timingSafeEqual(raw.subarray(20),mac) || payload.readUInt32BE(16)<Date.now()/1000) throw Error("Token inválido.");
    const h=payload.subarray(0,16).toString("hex");
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  }
  // Compatibilidad con enlaces emitidos anteriormente.
  const [value,signature]=token.split(".");
  const expected=sign(value||"");
  if(!signature || signature.length!==expected.length || !timingSafeEqual(Buffer.from(signature),Buffer.from(expected))) throw Error("Token inválido.");
  const obj=JSON.parse(Buffer.from(value,"base64url").toString());
  if(!/^[a-f0-9-]{36}$/.test(obj.id)||!Number.isFinite(obj.exp)||obj.exp<Date.now()) throw Error("Enlace vencido.");
  return obj.id;
}
async function bodyOf(req) {
  if(req.body && typeof req.body==="object") return req.body;
  if(typeof req.body==="string") return JSON.parse(req.body);
  let size=0;const chunks=[];
  for await(const c of req) {size+=c.length;if(size>900000) throw Error("Solicitud demasiado grande.");chunks.push(c);}
  return JSON.parse(Buffer.concat(chunks).toString());
}
function validManifest(m) {
  return Array.isArray(m)&&(m.length===1 || m.length===2) && m.every((f,i)=>
    typeof f.name==="string" && f.name.length>0 && f.name.length<=120 &&
    (i===0?f.type==="application/pdf":["image/jpeg","image/png","image/webp"].includes(f.type)) &&
    Number.isInteger(f.size)&&f.size>0&&f.size<=MAX&&f.count===Math.ceil(f.size/CHUNK));
}
async function storage(action,id,extra,local) {
  if(local) {
    const dir=join(localRoot,id);await mkdir(dir,{recursive:true,mode:0o700});
    const filename=action==="finish"||action==="manifest" ? "manifest.json" : `${extra.part}-${extra.index}.json`;
    if(action==="chunk") {await writeFile(join(dir,filename),JSON.stringify({data:extra.data}),{mode:0o600});return {ok:true};}
    if(action==="finish") {
      for(let p=0;p<extra.files.length;p++) for(let i=0;i<extra.files[p].count;i++) await readFile(join(dir,`${p}-${i}.json`));
      await writeFile(join(dir,filename),JSON.stringify({files:extra.files}),{mode:0o600});return {ok:true};
    }
    return JSON.parse(await readFile(join(dir,filename),"utf8"));
  }
  const url=process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if(!url) throw Error("Almacenamiento de fichas sin configurar.");
  const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action:"orderFiles",operation:action,id,secret:process.env.ORDER_FILES_SECRET,...extra}),
    signal:AbortSignal.timeout(20000)});
  const result=await response.json();
  if(!response.ok||!result.ok) throw Error("No se pudo acceder al almacenamiento de fichas.");
  return result;
}
export async function orderFilesHandler(req,res,local=false) {
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("Content-Type","application/json");
  const send=(status,obj)=>{res.statusCode=status;res.end(JSON.stringify(obj));};
  try {
    if((!local && (process.env.ORDER_FILES_SECRET||"").length<32) || !secret()) return send(503,{error:"El envío de archivos aún no está configurado."});
    if(req.method==="POST") {
      const origin=req.headers.origin;
      if(origin && !local) {
        const host=new URL(origin).host;
        if(host!==req.headers.host && !["rangot4.com","www.rangot4.com"].includes(host)) return send(403,{error:"Origen no permitido."});
      }
      const b=await bodyOf(req);
      if(b.action==="init") {
        const ip=String(req.headers["x-forwarded-for"]||req.socket?.remoteAddress||"").split(",")[0];
        const now=Date.now(), entry=requests.get(ip);
        if(entry && entry.until>now && entry.count>=15) return send(429,{error:"Demasiados envíos. Intenta más tarde."});
        requests.set(ip,entry&&entry.until>now?{...entry,count:entry.count+1}:{count:1,until:now+3600000});
        return send(200,{token:tokenFor(randomUUID(),Date.now()+7*86400000),chunkSize:CHUNK});
      }
      const id=verify(b.token);
      if(b.action==="chunk") {
        if(![0,1].includes(b.part)||!Number.isInteger(b.index)||b.index<0||b.index>=MAX/CHUNK||
          typeof b.data!=="string"||b.data.length>Math.ceil(CHUNK/3)*4|| !/^[A-Za-z0-9+/]+={0,2}$/.test(b.data))
          return send(400,{error:"Archivo inválido."});
        await storage("chunk",id,{part:b.part,index:b.index,data:b.data},local);
        return send(200,{ok:true});
      }
      if(b.action==="finish" && validManifest(b.files)) {
        await storage("finish",id,{files:b.files},local);return send(200,{ok:true});
      }
      return send(400,{error:"Solicitud inválida."});
    }
    if(req.method==="GET") {
      const q=new URL(req.url,"http://localhost").searchParams;
      const id=verify(q.get("token"));
      if(q.has("part")) {
        const part=Number(q.get("part")),index=Number(q.get("index"));
        if(![0,1].includes(part)||!Number.isInteger(index)||index<0||index>=MAX/CHUNK) return send(400,{error:"Parte inválida."});
        return send(200,await storage("read",id,{part,index},local));
      }
      return send(200,await storage("manifest",id,{},local));
    }
    return send(405,{error:"Método no permitido."});
  } catch {
    return send(400,{error:"No se pudo completar el enlace de archivos. Revisa la configuración e inténtalo de nuevo."});
  }
}

// Solo para el servidor de envío empresarial. Los archivos permanecen privados.
export async function readOrderBundle(token) {
  if((process.env.ORDER_FILES_SECRET||"").length<32) throw Error("Almacenamiento sin configurar.");
  const id=verify(token);
  const manifest=await storage("manifest",id,{},false);
  if(!validManifest(manifest.files)) throw Error("Ficha inválida.");
  return {id,files:manifest.files,readPart:(part,index)=>storage("read",id,{part,index},false),
    claim:(folio)=>{
      if(typeof folio!=="string" || !/^R4-[A-Z0-9-]{6,40}$/.test(folio)) throw Error("Folio inválido.");
      const orderKey=createHmac("sha256",secret()).update("folio:"+folio).digest("hex");
      return storage("claim",id,{orderKey},false);
    }, update:(state)=>storage("delivery",id,{state},false)};
}
