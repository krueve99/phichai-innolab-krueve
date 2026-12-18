import {Miniflare} from 'miniflare'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
let pass=crypto.randomUUID()
const mf=new Miniflare({outboundService:fixture,modules:['index.js',...readdirSync('dist/server',{recursive:true}).filter(x=>x.endsWith('.js')&&x!=='index.js')].map(x=>({type:'ESModule',path:'dist/server/'+x})),modulesRoot:'dist/server',compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],r2Buckets:['BUCKET'],bindings:{INNOLAB_INITIAL:pass,SCHOOL_PEPPER:crypto.randomUUID()}})
try{
 const db=await mf.getD1Database('DB')
 for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(let sql of readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint'))await db.prepare(sql.trim()).run()
 const req=(cookie='',data=null,path='/api')=>mf.dispatchFetch('https://test.local'+path,{headers:{cookie,'X-Innolab':'1','Content-Type':'application/json'},...(data?{method:'POST',body:JSON.stringify(data)}:{})})
 assert.equal((await req()).status,401)
 assert.equal((await req('',null,'/api?image=x')).status,401)
 const login=async(name,p)=>{let r=await req('',{name,pass:p,op:'login'});if(r.status!==200)throw Error((await r.text()).slice(0,250));return r.headers.get('set-cookie').split(';')[0]}
 let cookie=await login('Admin',pass)
 assert.equal((await(await req(cookie)).json()).boss,true)
 assert.equal((await req('',null,'/news')).status,401)
 const result=await(await req(cookie,null,'/news')).json()
 console.log(result.sources, result.extra.map(x=>x.url))
 assert.equal(result.curated.length,8)
 assert.equal(result.extra.length,3)
 assert.equal(new Set(result.curated.map(x=>x.cat)).size,5)
 const next=await(await req(cookie,null,'/news')).json()
 assert.deepEqual(next,result)
 console.log('PASS')
}finally{await mf.dispose()}
function fixture(req){
 let url=new URL(req.url)
 console.log(url.host)
 let path=url.host==='news.mit.edu'?'/2026/test-news-1217':url.host==='nrct.go.th'?'/news/detail/11111':'/index.php/news-and-activities/11-section/11111-title.html'
 return new Response('<a href="'+path+'"><h3>นวัตกรรมพัฒนาสุขภาพนักเรียน</h3></a><a href="https://evil.example/news/detail/1234">นวัตกรรมพัฒนาผลไม้ไทย</a>',{headers:{'Content-Type':'text/html'}})
}
