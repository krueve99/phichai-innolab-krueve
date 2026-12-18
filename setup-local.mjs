import {existsSync,writeFileSync,copyFileSync,mkdirSync,readdirSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
function node(...args){
 const result=spawnSync(process.execPath,args,{stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1)
}
const config='dist/server/wrangler.json';
if(!existsSync(config)||process.argv.includes('--build'))node('scripts/run-framework.mjs','build');
const state='.wrangler/state';
mkdirSync(state,{recursive:true});
if(!existsSync('.dev.vars')){
 if(existsSync(state+'/init-0000_dry_stardust.sql'))throw Error('Restore .dev.vars from your local backup first.');
 const initial=randomBytes(15).toString('hex');
 writeFileSync('.dev.vars','INNOLAB_INITIAL='+initial+'\nSCHOOL_PEPPER='+randomBytes(32).toString('hex')+'\n',{mode:0o600,flag:'wx'});
 console.log('Local Admin initial password (save privately): '+initial);
}
copyFileSync('.dev.vars','dist/server/.dev.vars');
const wrangler=['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js'];
for(const file of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort()){
 const tag=state+'/init-'+file;
 if(!existsSync(tag)){
 node(...wrangler,'d1','execute','DB','--local','--config',config,'--persist-to',state,'--file','drizzle/'+file);
 writeFileSync(tag,'ok');
 }
}
if(!process.argv.includes('--setup-only'))node(...wrangler,'dev','--config',config,'--local','--persist-to',state,'--ip','127.0.0.1','--port','8787','--inspector-port','0');
