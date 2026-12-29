import {env} from 'cloudflare:workers';
import {validateScriptDraft} from '../../services/scriptDraft';
import {createPrompt,defaultValues,generators} from '../components/script-generator/config';
import {generateScriptText,type NineRouterSettings} from '../../services/nineRouterService';
const mode={type:'integer',minimum:0,maximum:5};
const schema=(properties:any,required:string[])=>({type:'object',properties,required,additionalProperties:false});
export const scriptTools=[
 {name:'storyweaver_script_generator_get',description:'Read one Script Studio generator definition, field IDs, required fields, choices and defaults before generating. Modes 0 script, 1 ideas, 2 hooks, 3 caption, 4 carousel, 5 calendar.',inputSchema:schema({mode},['mode'])},
 {name:'storyweaver_script_generate',description:'Create Script Studio content using its six original generator modes: 0 script, 1 ideas, 2 hooks, 3 captions, 4 carousel, 5 calendar. Uses server AI quota. Returns a draft, not saved yet. Read existing draft before saving; never invent a revision.',inputSchema:schema({mode,values:{type:'object',additionalProperties:{type:'string'}}},['mode','values'])},
 {name:'storyweaver_script_draft_get',description:'Read the authenticated token owner account draft and revision for this mode. No owner/email input is accepted.',inputSchema:schema({mode},['mode'])},
 {name:'storyweaver_script_draft_save',description:'Save draft to the authenticated token owner account using exact revision from draft_get; revision 0 creates only if no draft exists. Conflict never overwrites. Draft fields: values object, prompt string, result string, view prompt/result.',inputSchema:schema({mode,revision:{type:'integer',minimum:0},draft:{type:'object',properties:{values:{type:'object',additionalProperties:{type:'string'}},prompt:{type:'string'},result:{type:'string'},view:{type:'string',enum:['prompt','result']}},required:['values','prompt','result','view'],additionalProperties:false}},['mode','revision','draft'])},
 {name:'storyweaver_script_send_to_weaver',description:'Create an account-bound handoff URL from a saved draft result at the exact revision. Opening the URL while logged into that same account fills the Story Weaver VO. Does not generate images/videos or open a browser. Link expires after 24 hours.',inputSchema:schema({mode,revision:{type:'integer',minimum:1}},['mode','revision'])}
];
export class ScriptToolError extends Error{}
async function store(){const db=(env as any).DB;await db.prepare('CREATE TABLE IF NOT EXISTS storyweaver_script_drafts (owner TEXT NOT NULL, mode INTEGER NOT NULL, payload TEXT NOT NULL, revision INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(owner,mode))').run();return db;}
export async function runScriptTool(name:string,args:any,owner:string,settings?:NineRouterSettings){
 if(typeof owner!=='string'||!owner)throw new ScriptToolError('Authenticated account email unavailable.');
 if(!args||typeof args!=='object'||!Number.isInteger(args.mode)||args.mode<0||args.mode>5)throw new ScriptToolError('mode must be an integer from 0 to 5.');
 if(name==='storyweaver_script_generator_get') return {mode:args.mode,generator:generators[args.mode],defaults:defaultValues(generators[args.mode])};
 if(name==='storyweaver_script_generate'){
  const values={...defaultValues(generators[args.mode]),...args.values};
  validateScriptDraft({values,prompt:'',result:'',view:'prompt'});
  const fields=generators[args.mode].sections.flatMap(s=>s.fields);
  const missing=fields.filter(f=>f.required&&!values[f.id]?.trim());
  if(missing.length)throw new ScriptToolError('Required fields: '+missing.map(f=>f.id).join(', '));
  if(args.mode===5&&values.cal_pilar.split(',').filter((s:string)=>s.trim()).length<3)throw new ScriptToolError('cal_pilar requires at least three comma-separated pillars.');
  const prompt=createPrompt(generators[args.mode],values);
  if(!settings)throw new Error('AI settings unavailable');
  const result=await generateScriptText(settings,prompt);
  return {mode:args.mode,generator:generators[args.mode].name,draft:{values,prompt,result,view:'result'},saved:false};
 }
 const db=await store();
 const row=await db.prepare('SELECT payload,revision,updated_at FROM storyweaver_script_drafts WHERE owner=? AND mode=?').bind(owner,args.mode).first();
 if(name==='storyweaver_script_draft_get')return row?{mode:args.mode,draft:JSON.parse(row.payload),revision:row.revision,updatedAt:row.updated_at}:{mode:args.mode,draft:null,revision:0};
 if(!Number.isInteger(args.revision)||args.revision<0)throw new ScriptToolError('A non-negative revision from draft_get is required.');
 if(name==='storyweaver_script_draft_save'){
  const draft=validateScriptDraft(args.draft);const now=new Date().toISOString();
  const updated=args.revision===0?await db.prepare('INSERT INTO storyweaver_script_drafts(owner,mode,payload,revision,updated_at) VALUES (?,?,?,1,?) ON CONFLICT(owner,mode) DO NOTHING RETURNING revision').bind(owner,args.mode,JSON.stringify(draft),now).first():await db.prepare('UPDATE storyweaver_script_drafts SET payload=?,revision=revision+1,updated_at=? WHERE owner=? AND mode=? AND revision=? RETURNING revision').bind(JSON.stringify(draft),now,owner,args.mode,args.revision).first();
  if(!updated)throw new ScriptToolError('Draft conflict. Read draft_get again and review changes before saving; do not blindly retry.');
  return {saved:true,mode:args.mode,revision:updated.revision,updatedAt:now};
 }
 if(name!=='storyweaver_script_send_to_weaver')throw new ScriptToolError('Unknown script tool.');
 if(!row||row.revision!==args.revision)throw new ScriptToolError('Draft missing or revision changed. Read draft_get first.');
 const script=validateScriptDraft(JSON.parse(row.payload)).result;
 if(!script.trim())throw new ScriptToolError('Saved draft has no result to send.');
 await db.prepare('CREATE TABLE IF NOT EXISTS storyweaver_script_handoffs (id TEXT PRIMARY KEY, owner TEXT NOT NULL, script TEXT NOT NULL, created_at INTEGER NOT NULL)').run();
 const id=crypto.randomUUID();await db.prepare('INSERT INTO storyweaver_script_handoffs(id,owner,script,created_at) VALUES (?,?,?,?)').bind(id,owner,script,Date.now()).run();
 return {url:'https://storyweaver.arenka.biz.id/?scriptHandoff='+id,expiresInSeconds:86400,revision:row.revision,mode:args.mode,nextStep:'Open this URL while logged in as the same token owner account. This is a prepared handoff, not a generated video.'};
}
