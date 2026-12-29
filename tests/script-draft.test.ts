import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateScriptDraft} from '../services/scriptDraft.ts';
test('draft preserves exact script and rejects malformed or oversized data',()=>{
 const draft={values:{topic:'Topik'},prompt:'Prompt',result:'Halo.\nNaskah asli.',view:'result'};
 assert.deepEqual(validateScriptDraft(draft),draft);
 for(const input of [null,{}, {...draft,result:42},{...draft,values:[]},{...draft,result:'x'.repeat(150001)},{...draft,view:'invalid'}]) assert.throws(()=>validateScriptDraft(input));
});
