export function creativeScopeAllowed(name: string, scopes: string[] | undefined): boolean {
 const required: Record<string,string> = { storyweaver_script_generator_get:'content:read', storyweaver_script_generate:'content:write', storyweaver_script_draft_get:'content:read', storyweaver_script_draft_save:'content:write', storyweaver_script_send_to_weaver:'content:write', storyweaver_generate_image:'media:write', storyweaver_storyboard:'content:write', storyweaver_flow_prompt:'content:read' };
 const scope=required[name]; if(!scope) return false;
 return scopes === undefined || scopes.includes('admin') || scopes.includes('*') || scopes.includes(scope) || scopes.includes(scope.split(':')[0]+':*');
}
