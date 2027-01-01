import {scriptTools,runScriptTool,ScriptToolError} from './script-mcp';
import { creativeScopeAllowed } from './mcp-policy';
import { DEFAULT_SETTINGS, generateScenePrompts, regenerateSingleImage } from '../../services/nineRouterService';
import { flowPrompt, type SpeechPattern } from '../../services/storyboard';
import { getRouterKey } from './settings';
import { env } from 'cloudflare:workers';

const object = (properties: any, required: string[]) => ({ type: 'object', properties, required, additionalProperties: false });
const text = { type: 'string', minLength: 1, maxLength: 20000 };
export const creativeTools = [
 ...scriptTools,
 { name: 'storyweaver_storyboard', description: 'Create ordered storyboard and exact Indonesian narration timeline. Uses server 9Router key; may consume provider quota. Return the result to the next agent for handoff.', inputSchema: object({ script: text, characterNames: { type: 'array', minItems: 1, maxItems: 5, items: { type: 'string' } }, sceneCount: { type: 'integer', minimum: 1, maximum: 20 }, speechPattern: { type: 'string', enum: ['hook-cta','hook-middle-cta','voiceover'] } }, ['script','characterNames','sceneCount']) },
 { name: 'storyweaver_generate_image', description: 'Generate ONE reference-based keyframe. Consumes provider quota. Returns image data URL for saving via media tools. For character shots supply original reference bytes, not a remote URL. For object B-roll set shotType object and references [] to avoid introducing people. No video generation.', inputSchema: object({ sceneDescription: text, storySetting: text, shotType:{type:'string',enum:['character','object']}, references: { type: 'array', minItems: 0, maxItems: 5, items: object({ name: { type:'string' }, base64Data: { type:'string', maxLength: 8000000 }, mimeType: { type:'string', enum:['image/jpeg','image/png','image/webp'] } }, ['name','base64Data','mimeType']) } }, ['sceneDescription','storySetting','references']) },
 { name: 'storyweaver_flow_prompt', description: 'Return English Flow prompt with exact Indonesian script, identity and motion rules, and selected audio mode. Does not call Google Flow or generate a video.', inputSchema: object({ sceneDescription:text, scenePrompt:text, voiceOver:text, sceneNumber:{type:'integer',minimum:1}, startSeconds:{type:'integer',minimum:0}, endSeconds:{type:'integer',minimum:1}, shotType:{type:'string',enum:['character','object']}, audioMode:{type:'string',enum:['onscreen','voiceover']} }, ['sceneDescription','scenePrompt','voiceOver','sceneNumber','startSeconds','endSeconds','audioMode']) }
];
function string(value: unknown, max=20000): string { if(typeof value !== 'string' || !value.trim() || value.length>max) throw new Error('Invalid string input'); return value; }
export async function runCreativeTool(name: string, args: any, owner?:string) {
 if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Arguments must be an object');
 if(name.startsWith('storyweaver_script_') && name!=='storyweaver_script_generate') return runScriptTool(name,args,owner||'');
 if(name === 'storyweaver_flow_prompt') {
  for(const key of ['sceneDescription','scenePrompt','voiceOver']) string(args[key]);
  if(!Number.isInteger(args.sceneNumber)||args.sceneNumber<1||!Number.isInteger(args.startSeconds)||args.startSeconds<0||!Number.isInteger(args.endSeconds)||args.endSeconds<=args.startSeconds||!['onscreen','voiceover'].includes(args.audioMode)) throw new Error('Invalid timeline or audio mode');
  return { prompt:flowPrompt(args,args.sceneNumber-1), generatesVideo:false };
 }
 if(name === 'storyweaver_script_generate') {
  if(!owner)throw new ScriptToolError('Authenticated account required.');
 } else if(name === 'storyweaver_storyboard') {
  string(args.script);
  if(!Number.isInteger(args.sceneCount)||args.sceneCount<1||args.sceneCount>20||!Array.isArray(args.characterNames)||args.characterNames.length<1||args.characterNames.length>5) throw new Error('Invalid scene count or character names');
  args.characterNames.forEach((n:unknown)=>string(n,100));
  if(args.speechPattern && !['hook-cta','hook-middle-cta','voiceover'].includes(args.speechPattern)) throw new Error('Invalid speech pattern');
 } else if(name === 'storyweaver_generate_image') {
  string(args.sceneDescription); string(args.storySetting);
  if(args.shotType && !['character','object'].includes(args.shotType)) throw new Error('Invalid shot type');
  if(!Array.isArray(args.references)||(args.shotType!=='object'&&!args.references.length)||args.references.length>5) throw new Error('1–5 references required');
  for(const ref of args.references) { string(ref.name,100); string(ref.base64Data,8000000); if(!['image/jpeg','image/png','image/webp'].includes(ref.mimeType)||! /^[A-Za-z0-9+/]+={0,2}$/.test(ref.base64Data)) throw new Error('Invalid reference image'); }
 } else throw new Error('Unknown creative tool');
 const key=await getRouterKey(); if(!key) throw new Error('Configure the server 9Router key in Story Weaver first');
 const base=new URL((env as any).NINEROUTER_BASE_URL||'https://9routers.vpsarenka.site/v1');
 if(base.protocol!=='https:') throw new Error('HTTPS provider required');
 const settings={...DEFAULT_SETTINGS,baseUrl:base.href.replace(/\/$/,''),transport:((url:any,init:any)=>fetch(url,{...init,headers:{...init?.headers,Authorization:`Bearer ${key}`},redirect:'error',signal:AbortSignal.timeout(180000)})) as typeof fetch};
 if(name==='storyweaver_script_generate') return runScriptTool(name,args,owner||'',settings);
 if(name==='storyweaver_storyboard') return generateScenePrompts(settings,args.script,true,args.sceneCount,args.characterNames,true,'indonesian',(args.speechPattern||'hook-cta') as SpeechPattern);
 const imageUrl=await regenerateSingleImage(settings,{sceneDescription:args.sceneDescription,storySetting:args.storySetting,characters:args.references,shotType:args.shotType,characterOutfits:[],useReferenceOutfit:true});
 return {imageUrl,mimeType:imageUrl.match(/^data:([^;]+)/)?.[1],persisted:false,nextStep:'Save this image using a media upload tool and retain the returned asset ID for handoff.'};
}

// EmDash authenticates and populates locals before we expose or execute custom tools.
export async function creativeMcp(context:any,next:()=>Promise<Response>) {
 if(context.request.method!=='POST') return next();
 const reader=context.request.clone().body?.getReader(); let size=0; const chunks:Uint8Array[]=[];
 if(reader) { while(true) { const {done,value}=await reader.read(); if(done) break; size+=value.length; if(size>12000000) {void reader.cancel(); return new Response('Request too large',{status:413});} chunks.push(value); } }
 let input:any; try { const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}input=JSON.parse(new TextDecoder().decode(bytes)); } catch {return next();}
 const selected=creativeTools.find(t=>t.name===input?.params?.name);
 const relevant=input.id !== undefined && (input.method==='tools/list'||(input.method==='tools/call'&&selected));
 const response=await next();
 if(!relevant||!context.locals.user||!response.ok) return response;
 const scopes=context.locals.tokenScopes;
 const allowed=(toolName:string)=>creativeScopeAllowed(toolName,scopes);
 if(input.method==='tools/list') {
  const raw=await response.text();let payload:any;
  try {payload=JSON.parse(raw);} catch {try {payload=raw.split(/\r?\n/).filter((l:string)=>l.startsWith('data:')).map((l:string)=>JSON.parse(l.slice(5))).find((p:any)=>p.id===input.id);} catch {return new Response(raw,{status:response.status,headers:response.headers});}}
  if(!payload?.result?.tools) return new Response(raw,{status:response.status,headers:response.headers});
  payload.result.tools.push(...creativeTools.filter(t=>allowed(t.name)));
  return Response.json(payload,{headers:{'Cache-Control':'private, no-store'}});
 }
 await response.body?.cancel();
 let result:any;
 if(!allowed(selected!.name)) result={isError:true,content:[{type:'text',text:'Token scope does not permit this tool'}]};
 else try { const value=await runCreativeTool(selected!.name,input.params.arguments,context.locals.user.email);result={content:[{type:'text',text:JSON.stringify(value)}]}; } catch(error) { result={isError:true,content:[{type:'text',text:error instanceof ScriptToolError?error.message:'Creative tool failed. Check input, provider quota and server key; no successful output was confirmed.'}]}; }
 return Response.json({jsonrpc:'2.0',id:input.id,result},{headers:{'Cache-Control':'private, no-store'}});
}
