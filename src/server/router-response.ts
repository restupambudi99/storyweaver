export function proxyRouterResponse(response: Response): Response {
 if(response.status===401||response.status===403){
  void response.body?.cancel();
  return Response.json({error:{code:'UPSTREAM_AUTH_FAILED',message:'Akun atau kredensial provider model di 9Router ditolak. Login Story Weaver Anda tetap berlaku. Hubungkan ulang akun provider pada 9Router atau pilih model dari akun provider yang aktif.'}},{status:502,headers:{'Cache-Control':'no-store'}});
 }
 return new Response(response.body,{status:response.status,headers:{'Content-Type':response.headers.get('Content-Type')||'application/json','Cache-Control':'no-store'}});
}
