import {test} from 'node:test';
import assert from 'node:assert/strict';
import {creativeScopeAllowed as allowed} from '../src/server/mcp-policy.ts';
test('creative MCP honors per-tool scopes and denies unknown tools',()=>{
 assert.equal(allowed('storyweaver_generate_image',['content:read']),false);
 assert.equal(allowed('storyweaver_storyboard',['content:read']),false);
 assert.equal(allowed('storyweaver_flow_prompt',['content:read']),true);
 assert.equal(allowed('storyweaver_generate_image',['media:write']),true);
 assert.equal(allowed('storyweaver_storyboard',['content:*']),true);
 assert.equal(allowed('storyweaver_flow_prompt',[]),false);
 assert.equal(allowed('unknown',['admin']),false);
});

test('Script Studio MCP requires account content scopes for generating, saving and handing off',()=>{
 for(const name of ['storyweaver_script_generator_get','storyweaver_script_draft_get']){assert.equal(allowed(name,['content:read']),true);assert.equal(allowed(name,[]),false);}
 for(const name of ['storyweaver_script_generate','storyweaver_script_draft_save','storyweaver_script_send_to_weaver']){assert.equal(allowed(name,['content:read']),false);assert.equal(allowed(name,['content:write']),true);}
});
