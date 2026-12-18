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
 const name='test@phichai.ac.th',id='00123',form={op:'register',name,pass:id}
 for(let n of ['example@gmail.com',name+'.com','t@x.phichai.ac.th','t@@phichai.ac.th','admin'])assert.equal((await req('',{...form,name:n})).status,400)
 assert.equal((await req('',{...form,pass:'12a'})).status,400)
 assert.equal((await req('',{...form,name:name.toUpperCase()})).status,200)
 assert.equal((await req('',{...form,pass:'54321'})).status,200)
 assert.equal((await req('',{...form,op:'login'})).status,403)
 const users=(await(await req(cookie)).json()).users
 assert.equal(users.length,1)
 const uid=users[0].uid
 assert.equal((await req(cookie,{...form,op:'approve',uid,pass:'123'})).status,400)
 assert.equal((await req(cookie,{...form,op:'approve',uid})).status,200)
 let user=await login(name,id)
 let student=await(await req(user)).json()
 assert.equal(student.boss,false)
 assert.equal(student.users.length,0)
 assert.equal((await req(user,{op:'toggle',name,uid})).status,403)
 assert.equal((await req(user,{op:'password',old:id,pass})).status,200)
 assert.equal((await req(user)).status,401)
 user=await login(name,pass)
 assert.equal((await req(cookie,{op:'toggle',name,uid})).status,200)
 assert.equal((await req(user)).status,401)
 assert.equal((await req('',{op:'login',name,pass})).status,401)
 assert.equal((await req(cookie,{op:'toggle',name,uid})).status,200)
 user=await login(name,pass)
 const second={...form,name:'rejected@phichai.ac.th'}
 await req('',second)
 const pending=(await(await req(cookie)).json()).users[0]
 assert.equal((await req(cookie,{...pending,op:'reject'})).status,200)
 assert.equal((await req('',second)).status,200)
 console.log('PASS')
}finally{await mf.dispose()}
