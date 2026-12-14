const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const sample=()=>({v:2,people:[{id:'alpha',name:'Test A'}],log:{},foods:{}});
const entry=(id='test',kcal=100)=>({id,meal:'mittag',name:'Probe',unit:'g',g:100,n:[kcal,2,4,10,5,1,.04,70]});
const add=(id='test',p='alpha',day='2024-01-02')=>({t:'add',day,p,e:entry(id)});
async function run(title,test,initial={}){
 const b=await chromium.launch({executablePath:process.env.CHROMIUM || undefined}),ctx=await b.newContext({locale:'de-DE',timezoneId:'Europe/Berlin',viewport:{width:390,height:844}});
 let count=0;
 try{
 const errors=[],state={doc:sample(),rev:1,puts:[],health:{},...initial};
 const url='https://gutessen.invalid/';
 await ctx.route('**/*',async r=>{
  const request=r.request(),u=new URL(request.url()),a=JSON.parse(request.headers()['dropbox-api-arg']||'{}');
  const reply=(json,status=200,headers={})=>r.fulfill({json,status,headers});
  if(u.origin+'/'===url){
    const f=u.pathname==='/'?'index.html':u.pathname.slice(1);
    if(!/^[a-z0-9._-]+$/.test(f)||!fs.existsSync(path.join(__dirname,'..',f)))return r.abort();
    return r.fulfill({path:path.join(__dirname,'..',f)});
  }
  if(u.hostname==='api.dropboxapi.com')return reply({rev:'r'+state.rev,account_id:'test-account',access_token:'local',expires_in:3600});
  if(u.hostname!=='content.dropboxapi.com')return r.abort();
  const head={'Dropbox-API-Result':JSON.stringify({rev:'r'+state.rev,server_modified:new Date().toISOString()}),'Access-Control-Expose-Headers':'Dropbox-API-Result'};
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
 });
 await ctx.addInitScript(seed=>{
   if(!localStorage.getItem('seed')){
    localStorage.setItem('seed','1');
    for(const [k,v] of Object.entries(seed))localStorage.setItem('naehrwerte.'+k,JSON.stringify(v));
   }
   const real=window.fetch;window.fetch=async(u,o)=>{if(o?.body instanceof Blob)o.body=await o.body.text();return real(u,o)};
 },{refresh:'mock',who:'alpha',...initial.seed});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 const ev=(fn,v)=>p.evaluate(fn,v);
 const go=async h=>{await p.goto(url+'#/'+h);await p.waitForTimeout(70)};
 const ready=()=>p.waitForFunction(()=>!syncing&&['ok','err','offline'].includes(store.status));
 const check=(name,v,expected=true)=>{assert.deepStrictEqual(v,expected,name+' · '+JSON.stringify(v));count++;console.log('OK',name)};
 await p.goto(url);await ready().catch(async e=>{console.log(errors,(await p.innerText('body')).slice(0,200),await ev(()=>[store.status,store.error]));throw e});
 await test({p,ctx,state,check,go,ev,ready,entry,add,sample,url});
 check('Keine Skriptfehler',errors,[]);
 console.log(title,count,'bestanden');
 }finally{await b.close()}
};

run('Portionswerte und Tagebuch', async ({state,go,ev,check,p,ready})=>{
  const day='2024-01-03';
  const base={name:'Test', ingredients:['100 g Reis'],steps:[],serves:2};
  state.health['/rezepte.json']=JSON.stringify({recipes:{
    a:{...base,id:'a',nutrition:{port:{kcal:210,e:8,f:4,kh:33,b:5}}},
    b:{...base,id:'b',nutritionMethod:'filtrate'},
    c:{...base,id:'c',kind:'notiz'}
  }});
  await go('rezept/'+day+'/mittag/a');
  await p.locator('#rzPortions').fill('-1');
  await p.locator('[data-act=rzPortEnter]').click();
  check('Ungültige Menge bleibt ohne Eintrag',await ev(()=>store.pending.length),0);
  await p.locator('#rzPortions').fill('1,5');
  await ev(()=>render());
  check('Menge nach Aktualisierung',await p.locator('#rzPortions').inputValue(),'1,5');
  check('Kein seitlicher Überlauf',await ev(()=>document.documentElement.scrollWidth<=390));
  check('Anleitung ausgeschlossen',await ev(()=>rezepte.map(x=>x.id).sort()),['a','b']);
  await p.locator('[data-act=rzPortEnter]').click();
  await ev(()=>sync());
  const e=state.doc.log.alpha[day].at(-1);
  check('Zielmahlzeit',e.meal,'mittag');
  check('Portionswerte mit leeren Zusatzfeldern',e.n,[315,12,6,49.5,null,7.5,null,null]);
  await p.reload();await ready();
  check('Nach Neuladen genau einmal gespeichert',await ev(id=>Object.values(view.log.alpha).flat().filter(x=>x.id===id).length,e.id),1);
  await go('rezept/'+day+'/mittag/b');
  await p.getByText(/Abgesiebtes Gericht/).first().waitFor();
  check('Keine Berechnung aus abgesiebten Zutaten',await p.locator('[data-act=rzEnter],[data-act=rzPortEnter]').count(),0);
  await go('rezept/'+day+'/mittag/a');
  await p.locator('[data-act=rzIngredients]').click();
  check('Zutatenrechnung bleibt möglich',await p.locator('[data-act=rzEnter]').count(),1);
  check('Keine Schreibzugriffe auf Rezeptdaten',state.puts.every(x=>x.a.path!=='/rezepte.json'));
}).catch(e=>{console.error(e);process.exitCode=1});
