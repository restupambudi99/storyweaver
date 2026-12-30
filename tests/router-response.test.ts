import {test} from 'node:test';import assert from 'node:assert/strict';import {proxyRouterResponse} from '../src/server/router-response.ts';
test('provider auth failure cannot challenge or invalidate browser site login',async()=>{
 for(const status of [401,403]){const result=proxyRouterResponse(new Response('private upstream details',{status,headers:{'WWW-Authenticate':'Bearer realm="provider"'}}));assert.equal(result.status,502);assert.equal(result.headers.get('WWW-Authenticate'),null);const text=await result.text();assert.ok(text.includes('Login Story Weaver'));assert.ok(!text.includes('private upstream'));}
});
test('successful image stream remains intact',async()=>{const result=proxyRouterResponse(new Response('data: fixture',{headers:{'Content-Type':'text/event-stream'}}));assert.equal(result.status,200);assert.equal(await result.text(),'data: fixture');});
