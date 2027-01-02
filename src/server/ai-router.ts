import {imageFallbackOrder,retryableImageError} from '../../services/imageFallback.ts';
export async function callAiRouter(base:string,key:string,path:string,init:RequestInit):Promise<Response>{
 const deadline=Date.now()+180000;
 const send=(body=init.body)=>fetch(base.replace(/\/$/,'')+path,{...init,body,headers:{...init.headers,Authorization:`Bearer ${key}`},redirect:'error',signal:AbortSignal.timeout(Math.max(1,deadline-Date.now()))});
 if(path==='/chat/completions'&&typeof init.body==='string'){
  const payload=JSON.parse(init.body);
  if(typeof payload.model==='string'&&payload.model.startsWith('cx/gpt-'))payload.model='xevo/gpt-6.1-sol';
  const response=await send(JSON.stringify(payload));
  if(payload.stream===true)return response;
  const raw=(await response.text()).replace(/data:\s*\[DONE\]\s*$/, '').trim();
  return new Response(raw,{status:response.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 }
 if(path!=='/images/generations'||typeof init.body!=='string')return send();
 const original=JSON.parse(init.body);if(typeof original.model!=='string')return send();
 const primary=original.model.startsWith('cx/gpt-')?original.model:'cx/gpt-image-2';
 let response=await send(JSON.stringify({...original,model:primary}));
 let raw=await response.text();
 const failed=()=>!response.ok||(/event:\s*error|"error"\s*:/.test(raw)&&!raw.includes('"b64_json"'));
 const status=()=>response.ok?502:response.status;
 const referenceImages=Array.isArray(original.images)?original.images:[];
 const hasIdentityReference=referenceImages.some((ref:unknown)=>typeof ref==='string'&&ref.startsWith('data:image/')&&!ref.startsWith('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJ'));
 if(!hasIdentityReference&&failed()&&retryableImageError(status(),raw)){
  let available:string[]=[];
  try{const res=await fetch(base.replace(/\/$/,'')+'/models/image',{headers:{Authorization:`Bearer ${key}`},redirect:'error',signal:AbortSignal.timeout(Math.max(1,Math.min(10000,deadline-Date.now())))});if(res.ok){const json=await res.json() as any;available=(json.data||[]).map((m:any)=>m.id).filter((m:unknown)=>typeof m==='string');}}catch{}
  const order=imageFallbackOrder(primary,available).slice(1,3);
  for(const model of order){
   if(Date.now()>=deadline)break;
   const payload={...original,model};if(!model.startsWith('cx/')){delete payload.image_detail;delete payload.quality;delete payload.size;}
   response=await send(JSON.stringify(payload));raw=await response.text();
   if(!failed()||!retryableImageError(status(),raw))break;
  }
 }
 return new Response(raw,{status:response.status,headers:{'Content-Type':response.headers.get('Content-Type')||'application/json','Cache-Control':'no-store'}});
}
