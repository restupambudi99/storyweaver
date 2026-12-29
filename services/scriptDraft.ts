export interface ScriptDraft { values: Record<string,string>; prompt:string; result:string; view:'prompt'|'result'; }
export function validateScriptDraft(value:unknown):ScriptDraft {
 const d=value as ScriptDraft;
 if(!d||typeof d!=='object'||!d.values||typeof d.values!=='object'||Array.isArray(d.values)||Object.keys(d.values).length>100||Object.entries(d.values).some(([k,v])=>k.length>100||typeof v!=='string'||v.length>20000)||typeof d.prompt!=='string'||d.prompt.length>40000||typeof d.result!=='string'||d.result.length>150000||!['prompt','result'].includes(d.view)) throw new Error('Draft tidak valid atau terlalu besar.');
 return {values:d.values,prompt:d.prompt,result:d.result,view:d.view};
}
