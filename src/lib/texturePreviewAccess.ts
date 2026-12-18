/** Simulación local de acceso. La autorización real requiere identidad y pagos verificados en servidor. */
const KEY="r4-texture-preview-access-v1";
const PREVIEW_CODE="402718";
export type TextureAccessKind="initial"|"extra"|"renew";
export interface TextureAccess {
  email:string;
  expiresAt:number;
  credits:number;
  purchased:string[];
  issued?:{code:string;kind:TextureAccessKind;expiresAt:number};
}
export function readTextureAccess():TextureAccess {
  try {
    const raw=JSON.parse(localStorage.getItem(KEY)||"null");
    if(raw && typeof raw.email==="string" && Array.isArray(raw.purchased) && Number.isFinite(raw.credits)) return raw;
  } catch {}
  return {email:"",expiresAt:0,credits:0,purchased:[]};
}
export function writeTextureAccess(value:TextureAccess) {
  localStorage.setItem(KEY,JSON.stringify(value));
  window.dispatchEvent(new Event("r4:texture-access"));
}
export function issuePreviewCode(email:string,kind:TextureAccessKind):string {
  if(!import.meta.env.DEV) throw new Error("La emisión de códigos requiere el servicio de acceso.");
  const current=readTextureAccess();
  const normalized=email.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error("Introduce un correo válido.");
  if(kind!=="initial" && current.email!==normalized) throw new Error("Usa el correo registrado en esta vista previa.");
  if(kind==="initial" && current.email===normalized && current.expiresAt) throw new Error("Solicita renovación o una textura adicional.");
  if(kind==="renew" && !current.expiresAt) throw new Error("Primero activa el acceso inicial.");
  if(kind==="extra" && (current.expiresAt<=Date.now() || current.credits>0)) throw new Error("Activa el acceso o utiliza tu selección disponible.");
  const bytes=new Uint32Array(1);crypto.getRandomValues(bytes);
  const code=String(100000+bytes[0]%900000);
  const base=kind==="initial"?{email:normalized,expiresAt:0,credits:0,purchased:[]}:current;
  writeTextureAccess({...base,issued:{code,kind,expiresAt:Date.now()+30*60*1000}});
  return code;
}
export function isPreviewCodeValid(code:string):boolean {
  const current=readTextureAccess();
  // Compatibilidad con el código que ya usaba la bóveda pública.
  if(!import.meta.env.DEV) return code===PREVIEW_CODE;
  if(code===PREVIEW_CODE && current.expiresAt<=Date.now()) return true;
  if(current.issued && current.issued.code===code && current.issued.expiresAt>Date.now()) return true;
  return !!import.meta.env.VITE_TEXTURE_PREVIEW_CODE && code===import.meta.env.VITE_TEXTURE_PREVIEW_CODE && !current.expiresAt;
}
export function redeemPreviewCode(code:string):boolean {
  const current=readTextureAccess(), issued=current.issued;
  if(!import.meta.env.DEV) {
    if(code!==PREVIEW_CODE) return false;
    const expired=current.expiresAt<=Date.now();
    writeTextureAccess({...current,email:current.email||"cliente",
      expiresAt:expired?Date.now()+24*60*60*1000:current.expiresAt,
      credits:expired && current.purchased.length>0 ? current.credits : Math.max(1,current.credits)});
    return true;
  }
  if(code===PREVIEW_CODE && current.expiresAt<=Date.now()) {
    writeTextureAccess({...current,email:current.email||"preview@rangot4.local",expiresAt:Date.now()+24*60*60*1000,credits:Math.max(1,current.credits),purchased:current.purchased||[]});
    return true;
  }
  if(!isPreviewCodeValid(code)) return false;
  if(code===import.meta.env.VITE_TEXTURE_PREVIEW_CODE && !current.expiresAt) {
    writeTextureAccess({email:current.email||"preview@rangot4.local",expiresAt:Date.now()+24*60*60*1000,credits:1,purchased:[]});
    return true;
  }
  if(!issued || issued.code!==code) return false;
  writeTextureAccess({...current,issued:undefined,
    expiresAt:issued.kind==="extra"?current.expiresAt:Date.now()+24*60*60*1000,
    credits:current.credits+(issued.kind==="renew"?0:1)});
  return true;
}
export function spendTextureCredit(code:string):boolean {
  const current=readTextureAccess();
  if(current.expiresAt<=Date.now()) return false;
  if(current.purchased.includes(code)) return true;
  if(current.credits<1) return false;
  writeTextureAccess({...current,credits:current.credits-1,purchased:[...current.purchased,code]});
  return true;
}
