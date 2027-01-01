const {webkit}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const sample=()=>JSON.parse(fs.readFileSync(path.join(__dirname,'data/naehrwerte.beispiel.json')));
const entry=(id='test',kcal=100)=>({id,meal:'mittag',name:'Probe',unit:'g',g:100,n:[kcal,2,4,10,5,1,.04,70]});
const add=(id='test',p='alpha',day='2024-01-02')=>({t:'add',day,p,e:entry(id)});
module.exports=async function run(title,test,{persistent=false,...initial}={}){
 // persistent: Profil auf der Platte wie bei der installierten App. WebKit verwirft im privaten Fenster den Cache-Speicher beim Neuladen.
 const look={locale:'de-DE',timezoneId:'Europe/Berlin',viewport:{width:390,height:844},deviceScaleFactor:process.env.SHOTS?2:1},profile=persistent&&fs.mkdtempSync(path.join(require('node:os').tmpdir(),'gutessen-profil-'));
 const b=profile?null:await require('./engine.cjs')(),ctx=profile?await require('./engine.cjs').persistent(profile,look):await b.newContext(look);
 let count=0;
 try{
 const errors=[],state={doc:sample(),rev:1,puts:[],health:{},...initial};
 const url='https://gutessen.invalid/';
 const handler=async r=>{
  const request=r.request(),u=new URL(request.url()),a=JSON.parse(request.headers()['dropbox-api-arg']||'{}');
  const cors={'Access-Control-Allow-Origin':url.slice(0,-1),'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization,content-type,dropbox-api-arg'};
  if(request.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  const reply=(json,status=200,headers={})=>r.fulfill({json,status,headers:{...cors,...headers}});
  if(u.origin+'/'===url){
    const f=u.pathname==='/'?'index.html':u.pathname.slice(1);
    if(!/^[a-z0-9._-]+$/.test(f)||!fs.existsSync(path.join(__dirname,'..',f)))return r.abort();
    return r.fulfill({path:path.join(__dirname,'..',f)});
  }
  if(u.hostname==='api.dropboxapi.com')return reply({rev:'r'+state.rev,account_id:'test-account',access_token:'local',expires_in:3600});
  if(u.hostname!=='content.dropboxapi.com')return r.abort();
  const head={...cors,'Dropbox-API-Result':JSON.stringify({rev:'r'+state.rev,server_modified:new Date().toISOString()}),'Access-Control-Expose-Headers':'Dropbox-API-Result'};
  if(u.pathname.endsWith('/download')){
    if(state.offline)return r.abort();
    if(a.path in state.health)return r.fulfill({body:state.health[a.path],headers:head});
    return a.path==='/naehrwerte.json'&&state.doc?reply(state.doc,200,head):reply({error_summary:'path/not_found/'},409);
  }
  if(!u.pathname.endsWith('/upload'))return r.abort();
  const doc=JSON.parse(request.postData());state.puts.push({a,doc});
  if(a.path==='/naehrwerte.json'){
    if(state.offline)return r.abort();
    if(state.conflict||!a.strict_conflict||(state.doc?a.mode.update!=='r'+state.rev:a.mode['.tag']!=='add'))return reply({},409);
    state.doc=doc;state.rev++;
    if(state.drop){state.drop=false;return r.abort();}
  }
  return reply({rev:'r'+state.rev});
 };
 const init=seed=>{
   if(!localStorage.getItem('seed')){
    localStorage.setItem('seed','1');
    for(const [k,v] of Object.entries(seed))localStorage.setItem('naehrwerte.'+k,JSON.stringify(v));
   }
   const real=window.fetch;window.fetch=async(u,o)=>{if(o?.body instanceof Blob)o.body=await o.body.text();return real(u,o)};
 };
 const seed={refresh:'mock',who:'alpha',...initial.seed};
 await ctx.route('**/*',handler);await ctx.addInitScript(init,seed);
 // Zweites Gerät: eigener Speicher, gleiche simulierte Dropbox. files ersetzt einzelne App-Dateien (z. B. ältere Version).
 const device=async({files={},...own}={})=>{
  const c=await b.newContext(look),net={offline:false};
  await c.route('**/*',r=>{const f=new URL(r.request().url()).pathname.slice(1);
   return net.offline&&!r.request().url().startsWith(url)?r.abort():files[f]?r.fulfill({contentType:'text/javascript',body:files[f]}):handler(r);});
  await c.addInitScript(init,{...seed,...own});
  const q=await c.newPage();q.on('pageerror',e=>errors.push(e.message));q.setDefaultTimeout(5000);
  await q.goto(url);await q.waitForFunction(()=>typeof writer!=='undefined'&&writer&&!syncing&&store.status==='ok');
  return {p:q,net,ev:(fn,v)=>q.evaluate(fn,v)};
 };
 // WebKit meldet eine absichtlich unterbrochene Verbindung zusätzlich als Seitenfehler; die App selbst fängt sie ab.
 const p=await ctx.newPage();p.on('pageerror',e=>{if(!/due to access control checks\.$/.test(e.message))errors.push(e.message)});p.setDefaultTimeout(5000);
 const ev=(fn,v)=>p.evaluate(fn,v);
 const go=async h=>{await p.goto(url+'#/'+h);await p.waitForTimeout(70)};
 const ready=()=>p.waitForFunction(()=>typeof writer!=='undefined'&&writer&&!syncing&&['ok','err','offline'].includes(store.status));
 const check=(name,v,expected=true)=>{assert.deepStrictEqual(v,expected,name+' · '+JSON.stringify(v));count++;console.log('OK',name)};
 await p.goto(url);await ready().catch(async e=>{console.log(errors,(await p.innerText('body')).slice(0,200),await ev(()=>[store.status,store.error]));throw e});
 await test({p,ctx,device,state,check,go,ev,ready,entry,add,sample,url});
 check('Keine Skriptfehler',errors,[]);
 console.log(title,count,'bestanden');
 }finally{await (b||ctx).close();if(profile)fs.rmSync(profile,{recursive:true,force:true})}
};
