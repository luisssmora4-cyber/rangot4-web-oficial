const CHUNK=512*1024;
interface FileMeta {name:string;type:string;size:number;count:number}
async function request(body?:unknown,query="") {
  const res=await fetch("/api/order-files"+query,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:undefined);
  const result=await res.json();
  if(!res.ok) throw new Error(result.error||"No se pudo acceder a los archivos.");
  return result;
}
function encode(bytes:Uint8Array) {
  let binary="";
  for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}
export async function createOrderFileLink(files:[File] | [File,File]):Promise<string> {
  if(files.some(f=>f.size>25*1024*1024 || !f.size)) throw new Error("Cada archivo debe pesar hasta 25 MB.");
  const {token}=await request({action:"init"});
  const meta:FileMeta[]=files.map(f=>({name:f.name.slice(0,120),type:f.type,size:f.size,count:Math.ceil(f.size/CHUNK)}));
  for(let part=0;part<files.length;part++) {
    for(let index=0;index<meta[part].count;index++) {
      const bytes=new Uint8Array(await files[part].slice(index*CHUNK,(index+1)*CHUNK).arrayBuffer());
      await request({action:"chunk",token,part,index,data:encode(bytes)});
    }
  }
  await request({action:"finish",token,files:meta});
  const url=new URL("/",window.location.origin);
  url.searchParams.set("orderFiles",token);
  return url.toString();
}
export async function getOrderFileMetadata(token:string):Promise<FileMeta[]> {
  const data=await request(undefined,"?token="+encodeURIComponent(token));
  return data.files;
}
export async function downloadOrderFile(token:string,part:number,meta:FileMeta) {
  const chunks:Uint8Array<ArrayBuffer>[]=[];
  for(let index=0;index<meta.count;index++) {
    const {data}=await request(undefined,`?token=${encodeURIComponent(token)}&part=${part}&index=${index}`);
    const raw=atob(data), bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    chunks.push(bytes);
  }
  const url=URL.createObjectURL(new Blob(chunks,{type:meta.type}));
  const a=document.createElement("a");a.href=url;a.download=meta.name;a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),30000);
}
