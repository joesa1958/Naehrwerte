const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gutessen-interface-'));
 const b=await require('./engine.cjs')();let count=0;
 try{
 require('./device-integration.cjs')(dir);
 const p=await b.newPage(),host='https://test.invalid';
 const check=(name,v)=>{assert.ok(v,name);count++};
 const paths=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
 let doc=require('./data/naehrwerte.beispiel.json');
 await p.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.origin===host){
   const f=path.join(dir,u.pathname);
   return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
  }
  const headers={'Access-Control-Allow-Origin':host,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization,content-type,dropbox-api-arg','Access-Control-Expose-Headers':'Dropbox-API-Result'};
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
  if(u.hostname==='api.dropboxapi.com'&&u.pathname==='/oauth2/token')return r.fulfill({json:{refresh_token:'mock',access_token:'mock',account_id:'synthetic',expires_in:3600},headers});
  if(u.hostname!=='content.dropboxapi.com')return r.abort();
  const arg=JSON.parse(q.headers()['dropbox-api-arg']);paths.push(arg.path);
  if(!arg.path.endsWith('/naehrwerte.json'))return r.fulfill({status:409,json:{error_summary:'path/not_found/'},headers});
  if(u.pathname.endsWith('/upload')){doc=JSON.parse(q.postData());return r.fulfill({json:{rev:'r2'},headers})}
  return r.fulfill({json:doc,headers:{...headers,'Dropbox-API-Result':JSON.stringify({rev:'r1'})}});
 });
 await p.addInitScript(()=>{const original=window.fetch;window.fetch=async(u,o)=>{if(o?.body instanceof Blob)o.body=await o.body.text();return original(u,o)}});
 await p.goto(host+'/integration/index.html');
 await p.waitForFunction(()=>typeof prepared!=='undefined'&&prepared&&writer);
 check('PKCE ohne Produktiv-Redirect',await p.evaluate(()=>{let u=new URL(loginHref(false));return u.hostname==='www.dropbox.com'&&u.searchParams.get('code_challenge_method')==='S256'&&!u.searchParams.has('redirect_uri')&&rememberLogin(false)}));
 await p.fill('#code','synthetischer-code');await p.locator('[data-act=code] button').click();
 await p.waitForFunction(()=>store.status==='ok'&&!syncing);
 await p.locator('[data-act=who][data-id=alpha]').first().click();
 await p.evaluate(async()=>{commit({t:'add',p:who(),day:'2024-01-19',e:{id:'probe',name:'Test',g:null,meal:'abend',n:[100,2,3,4,null,0,.03,50]}});clearTimeout(syncTimer);await sync()});
 check('Gespeicherte Testbuchung',doc.log.alpha['2024-01-19']?.[0]?.id==='probe');
 check('Ausschließlich Testpfade',paths.length>1&&paths.every(k=>k.startsWith('/GutEssen-V58-Abnahme-20261218/')));
 check('Keine Skriptfehler',!errors.length);
 console.log('Dropbox-Testseite',count,'bestanden');
 }finally{await b.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
