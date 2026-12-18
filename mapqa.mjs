import {Miniflare} from 'miniflare'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
let pass=crypto.randomUUID()
const mf=new Miniflare({modules:['index.js',...readdirSync('dist/server',{recursive:true}).filter(x=>x.endsWith('.js')&&x!=='index.js')].map(x=>({type:'ESModule',path:'dist/server/'+x})),modulesRoot:'dist/server',compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],r2Buckets:['BUCKET'],bindings:{INNOLAB_INITIAL:pass,SCHOOL_PEPPER:crypto.randomUUID()}})
try{
 const db=await mf.getD1Database('DB')
 for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(let sql of readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint'))await db.prepare(sql.trim()).run()
 const req=(cookie='',data=null,path='/api')=>mf.dispatchFetch('https://test.local'+path,{headers:{cookie,'X-Innolab':'1','Content-Type':'application/json'},...(data?{method:'POST',body:JSON.stringify(data)}:{})})
 assert.equal((await req()).status,401)
 assert.equal((await req('',null,'/api?image=x')).status,401)
 const login=async(name,p)=>{let r=await req('',{name,pass:p,op:'login'});if(r.status!==200)throw Error((await r.text()).slice(0,250));return r.headers.get('set-cookie').split(';')[0]}
 let cookie=await login('Admin',pass)
 assert.equal((await(await req(cookie)).json()).boss,true)
 const d={op:'save',kind:'issue',title:'test',cat:1,credit:'',body:'field',status:'live',stage:'open',note:'',lat:17.2921,lng:100.1259}
 assert.equal((await req(cookie,d)).status,200)
 const rows=async()=> (await(await req(cookie)).json()).rows
 let row=(await rows())[0]
 assert.equal(row.lat,d.lat);assert.equal(row.lng,d.lng)
 assert.equal((await req(cookie,{...row,op:'save',lng:0})).status,400)
 assert.equal((await req(cookie,{...row,op:'save',lat:null,lng:null})).status,200)
 assert.equal((await rows())[0].lat,null)
 console.log('PASS')
}finally{await mf.dispose()}
