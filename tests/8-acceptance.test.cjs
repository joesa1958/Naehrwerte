const run=require('./browser.cjs'),fs=require('node:fs');
run('Sicherungsdatei und Bildschirmbreiten',async({p,go,ev,check,ready,state,add})=>{
 await p.waitForFunction(()=>Object.hasOwn(healthWarning,'beta'));
 await go('einstellungen');
 const secret='synthetische Pruefung';
 async function password(n,value=secret){
  const fields=p.locator('dialog[open] input');
  await fields.nth(n-1).waitFor();
  for(let i=0;i<n;i++)await fields.nth(i).fill(value);
  await p.locator('dialog[open] button[value=ok]').click();
  await p.waitForFunction(count=>document.querySelectorAll('dialog[open] input').length!==count,n);
 }
 const original=await ev(()=>JSON.stringify(view));
 const first=p.waitForEvent('download',{timeout:15000});
 await p.locator('[data-act=backup]').click();
 await password(2);
 const path=await (await first).path(),body=fs.readFileSync(path,'utf8');
 check('Download verschlüsselt',JSON.parse(body).gutessen===1&&!body.includes('alpha'));
 await ev(async a=>{commit(a);clearTimeout(syncTimer);await sync()},add('zwischenstand'));
 const modified=await ev(()=>JSON.stringify(view)),before=state.rev;
 check('Geänderter Stand',modified!==original);
 const alerts=[];
 p.on('dialog',async d=>{if(d.type()==='alert')alerts.push(d.message());await d.accept()});
 const invalid=JSON.parse(body);
 invalid.data=(invalid.data[0]==='A'?'B':'A')+invalid.data.slice(1);
 for(const [json,pw] of [[body,'anderes Testpasswort'],[JSON.stringify(invalid),secret]]){
  const alert=p.waitForEvent('dialog',d=>d.type()==='alert');
  await p.locator('#restoreInput').setInputFiles({name:'Test.json',mimeType:'application/json',buffer:Buffer.from(json)});
  await password(1,pw);
  await alert;
  check('Fehlversuch ohne Schreibzugriff',state.rev===before&&await ev(()=>JSON.stringify(view))===modified);
 }
 alerts.length=0;
 const second=p.waitForEvent('download',{timeout:15000});
 await p.locator('#restoreInput').setInputFiles({name:'Test.json',mimeType:'application/json',buffer:Buffer.from(body)});
 await password(1);await password(2);
 const safety=JSON.parse(fs.readFileSync(await (await second).path(),'utf8'));
 check('Gegensicherung',await ev(async ([file,pw])=>JSON.stringify(await Journal.open(file,pw,store.owner)),[safety,secret]),modified);
 await p.waitForFunction(rev=>store.rev!==rev&&!syncing&&!store.pending.length,'r'+before);
 check('Wiederherstellung',JSON.stringify(state.doc),original);
 check('Keine Warnung',alerts,[]);
 await p.reload();await ready();
 check('Nach Neustart',await ev(()=>JSON.stringify(view)),original);
 for(const width of [390,820,1440]){
  await p.setViewportSize({width,height:900});
  for(const [h,v] of Object.entries({tag:'day',analyse:'analyse',neu:'add',schnell:'quick',lebensmittel:'foods',verlauf:'history',schaetzen:'estimate',kurzbefehle:'shortcuts',einstellungen:'settings'})){
   await go(h==='lebensmittel'?h:h+'/2024-01-02/mittag');
   check(width+' '+h,await ev(v=>route().v===v&&!!document.querySelector('main')&&document.documentElement.scrollWidth<=innerWidth+1,v));
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
