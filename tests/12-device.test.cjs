const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'gutessen-')),dist=path.join(root,'dist');
 const b=await require('./engine.cjs')();let n=0;
 try{
 require('./device-build.cjs')(dist);
 const page=await b.newPage({viewport:{width:390,height:844},locale:'de-DE'});
 const errors=[],outside=[];
 const check=(name,value)=>{assert.ok(value,name);n++};
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file=u.pathname==='/'?'index.html':u.pathname.slice(1);
  if(u.origin!=='https://test.invalid'||r.request().method()!=='GET'||!/^([a-z0-9._-]+|lib\/zxing.min.js)$/.test(file)){outside.push(u.hostname);return r.abort()}
  const f=path.join(dist,file);return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
 });
 page.setDefaultTimeout(7500);
 const ready=()=>page.waitForFunction(()=>typeof writer!=='undefined'&&writer&&store.status==='ok'&&!syncing&&Object.hasOwn(healthWarning,'beta'));
 await page.goto('https://test.invalid/');await ready();
 check('Hinweis',await page.evaluate(()=>{const banner=document.querySelector('body > aside');return banner.offsetHeight>0&&banner.innerText.includes('V58 · TEST')}));
 await page.emulateMedia({media:'print'});
 check('Testbanner im Druck ausgeblendet',await page.evaluate(()=>getComputedStyle(document.querySelector('body > aside')).display==='none'));
 await page.emulateMedia({media:'screen'});
 check('Zwei Profile',await page.evaluate(()=>view.people.map(p=>p.name).join()==='Test A,Test B'&&who()==='alpha'));
 await page.locator('[data-act=whoNext]').first().click();
 check('Test B',await page.evaluate(()=>who()==='beta'&&dayVals(dkey()).kcal===250&&dayVals(dkey()).missing.sugar));
 check('Testfoto',await page.evaluate(async()=>(await askMeal('data:image/jpeg;base64,AAAA','')).komponenten[0].name==='Testreis'));
 check('Testcode',await page.evaluate(async()=>(await offProduct('4006381333931')).name==='Barcode-Testprodukt'));
 check('Sperre',await page.evaluate(async()=>{try{await window.testFetch('https://other.invalid');return false}catch{return true}}));
 await page.evaluate(async()=>{commit({t:'add',day:dkey(),p:who(),e:{id:'probe2',name:'Test',meal:'mittag',n:[50,null,null,null,null,null,null,null],g:null}});clearTimeout(syncTimer);await sync()});
 await page.reload();await ready();
 check('Test lokal',await page.evaluate(()=>who()==='beta'&&dayVals(dkey()).kcal===300&&!Object.keys(localStorage).some(k=>k.startsWith('naehrwerte.'))));
 await page.goto('https://test.invalid/#/einstellungen');
 check('Keine Kontoeingabe',await page.locator('#ckey,[data-act=login],[data-act=logout],a[href^="https:"]').count()===0);
 page.on('dialog',d=>d.accept());
 await Promise.all([page.waitForEvent('load'),page.locator('#restart').click()]);await ready();
 check('Reset',await page.evaluate(()=>who()==='alpha'&&dayEntries(dkey(),'beta').length===1));
 check('Nur lokale Dateien',outside.length===0);
 check('Keine Skriptfehler '+errors.join(),errors.length===0);
 console.log('Gerätetest',n,'bestanden');
 }finally{await b.close();fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
