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
