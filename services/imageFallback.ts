export function imageFallbackOrder(requested:string,available:string[]):string[]{
 const known=new Set(available);
 const primary=requested.startsWith('cx/gpt-')?requested:'cx/gpt-image-2';
 return [...new Set([primary,...available.filter(m=>m.startsWith('ag/')),...available.filter(m=>!m.startsWith('ag/'))])].filter((m,i)=>i===0||known.has(m));
}
export function retryableImageError(status:number,message:string):boolean{return [401,403,404,408,429,500,502,503,504].includes(status)||(status===400&&/unsupported|not supported|model.*not found/i.test(message));}
