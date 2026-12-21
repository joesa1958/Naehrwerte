// V69: Verbindliches Farbkonzept (FARBKONZEPT.md). Feste Themenfarben für Symbol und Kürzel, getrennte Bewertungsfarben der Balken.
// Grenzen genau bei 80 % und 100 %; vollständige, teilweise fehlende und ganz unbekannte Angaben; hell und dunkel. Nur synthetische Werte.
require('./browser.cjs')('Farbkonzept',async({p,go,ev,check,state})=>{
 const REF={kcal:'#EF914B',f:'#F5D98C',c:'#EAD64D',sugar:'#F5F5F5',fiber:'#AD7950',p:'#DB8984',salt:'#9CA3AF',fluid:'#75BCE8'};
 const LIGHT={kcal:'#E5803A',f:'#D9B44E',c:'#C4AE22',sugar:'#F5F5F5',fiber:'#AD7950',p:'#D27B76',salt:'#8C94A1',fluid:'#4FA8DE'};
 const G='#6FB26A',O='#F0A35E',R='#E0675A',B='#75BCE8';
 const rgb=h=>`rgb(${parseInt(h.slice(1,3),16)}, ${parseInt(h.slice(3,5),16)}, ${parseInt(h.slice(5,7),16)})`;
 check('Referenzfarben zentral hinterlegt',await ev(()=>NUT_COLOR),REF);
 // 1. Bewertungsgrenzen – Obergrenzen
 const b=await ev(()=>{const out={};const g=goalsOf();
  for(const k of ['kcal','f','c','sugar','salt']){const z=g[k];out[k]=[0,0.5,0.799,0.8,0.801,0.9,0.999,1,1.001,1.5].map(x=>barColor(k,z*x,z));}
  for(const k of ['p','fiber']){const z=g[k];out[k]=[0,0.5,0.799,0.8,0.801,0.999,1,1.001,2].map(x=>barColor(k,z*x,z));}
  out.fluid=[0,0.5,0.8,1,2].map(x=>barColor('fluid',g.fluid*x,g.fluid));
  out.exact=[barColor('kcal',80,100),barColor('kcal',100,100),barColor('sugar',40,50),barColor('sugar',50,50),barColor('salt',4.8,6),barColor('salt',6,6),barColor('f',53.6,67),barColor('f',67,67),barColor('c',174.4,218)];
  out.exactMin=[barColor('p',79.99,100),barColor('p',80,100),barColor('p',99.99,100),barColor('p',100,100),barColor('fiber',24,30),barColor('fiber',30,30)];
  return out;});
 for(const k of ['kcal','f','c','sugar','salt'])check(`${k}: ≤80 grün, ≤100 orange, >100 rot`,b[k],[G,G,G,G,O,O,O,O,R,R]);
 for(const k of ['p','fiber'])check(`${k}: <80 rot, <100 orange, ≥100 grün`,b[k],[R,R,R,O,O,O,G,G,G]);
 check('Flüssigkeit immer blau',b.fluid,[B,B,B,B,B]);
 check('Genau 80 % und 100 % bei Obergrenzen',b.exact,[G,O,G,O,G,O,G,O,G]);
 check('Genau 80 % und 100 % bei Mindestzielen',b.exactMin,[R,O,O,G,O,G]);
 // 2./3. Darstellung: vollständig, teilweise, ganz unbekannt
 const d='2024-06-15';
 const cases={
  voll:[{id:'v',meal:'mittag',name:'Probe',unit:'g',g:100,n:[1000,50,30,100,20,15,2,200]}],
  teil:[{id:'t1',meal:'mittag',name:'Probe',unit:'g',g:100,n:[2500,null,null,300,60,null,7,null]},{id:'t2',meal:'abend',name:'Probe 2',unit:'g',g:100,n:[null,200,80,null,null,40,null,100]}],
  leer:[{id:'l',meal:'mittag',name:'Probe leer',unit:'g',g:100,n:[50,null,null,null,null,null,null,null]}]
 };
 for(const [name,es] of Object.entries(cases)){
  const r=await ev(({d,es})=>{
   view.log.alpha={[d]:es};const g=goalsOf(),s=dayVals(d),box=document.createElement('div');
   box.innerHTML=homeCard(d);
   const home=[...box.querySelectorAll('.hrow')].map(x=>({svg:x.querySelector('.nic svg').getAttribute('class'),nic:x.querySelector('.nic').getAttribute('style'),bar:x.querySelector('.track > span').style.background,w:x.querySelector('.track > span').style.width,label:x.getAttribute('aria-label')}));
   const text=box.textContent;
   box.innerHTML=vAnalyse(d);
   const ana=[...box.querySelectorAll('.arow')].map(x=>({k:x.dataset.id,svg:x.querySelector('.nic svg').getAttribute('class'),ab:x.querySelector('.ab').getAttribute('class'),abStyle:x.querySelector('.ab').getAttribute('style'),bar:x.querySelector('.track > span').style.background,w:x.querySelector('.track > span').style.width,val:x.querySelector('.aval b').textContent}));
   const atext=box.textContent;
   return {home,ana,text,atext,order:HOME_ORDER,unk:Object.fromEntries(HOME_ORDER.map(k=>[k,unknownAll(s,k)])),
    exp:Object.fromEntries(HOME_ORDER.map(k=>[k,barColor(k,s[k],g[k])])),w:Object.fromEntries(HOME_ORDER.map(k=>{const x=document.createElement('span');x.style.width=pctW(s[k],g[k])+'%';return [k,x.style.width]}))};
  },{d,es});
  r.order.forEach((k,i)=>{
   const want=r.unk[k]&&k!=='fluid'?'transparent':r.exp[k];
   const wantRgb=want==='transparent'?'transparent':rgb(want);
   check(`${name} · ${k}: Symbol und Kürzel in Themenfarbe`,[r.home[i].svg,r.home[i].nic,r.ana[i].svg,r.ana[i].ab,r.ana[i].abStyle],[`nc nc-${k}`,null,`nc nc-${k}`,`ab nc nc-${k}`,null]);
   check(`${name} · ${k}: Balkenfarbe und Länge`,[r.home[i].bar,r.home[i].w,r.ana[i].bar,r.ana[i].w],[wantRgb,r.w[k],wantRgb,r.w[k]]);
   if(r.unk[k]&&k!=='fluid')check(`${name} · ${k}: ganz unbekannt „–“ und leerer Balken`,[r.ana[i].val,r.home[i].w,r.home[i].label.includes(' – von ')],['–','0%',true]);
  });
  check(`${name}: kein Grau, keine Sternchen`,[r.home.some(x=>x.bar.includes('muted')||x.bar===rgb('#A9B7B0')),r.text.includes('*'),r.atext.includes('*'),r.atext.includes('nur bekannte Anteile')],[false,false,false,false]);
  if(name==='teil'){
   check('teil: Bewertung der vorhandenen Mengen (Zucker rot, Ballaststoffe grün, Eiweiß grün)',[r.exp.sugar,r.exp.fiber,r.exp.p],[R,G,G]);
   check('teil: Warnung „Kalorien unvollständig“ bleibt',[r.text.includes('Kalorien unvollständig'),r.atext.includes('Kalorien unvollständig')],[true,true]);
  }
  if(name==='leer')check('leer: Zucker, Fett, KH, Eiweiß ganz unbekannt',['sugar','f','c','p'].map(k=>r.unk[k]),[true,true,true,true]);
 }
 // Monatsbericht: Bewertungsfarbe im Punkt
 const m=await ev(d=>{view.log.alpha={[d]:[{id:'v',meal:'mittag',name:'Probe',unit:'g',g:100,n:[1000,50,30,100,60,15,2,200]}]};const box=document.createElement('div');box.innerHTML=vReport(d.slice(0,7));
  const row=[...box.querySelectorAll('tr')].find(t=>t.querySelectorAll('.dot').length);return {dots:[...row.querySelectorAll('.dot')].map(x=>x.style.background),sugar:barColor('sugar',dayVals(d).sugar,goalsOf().sugar)}},d);
 check('Monatsbericht: Zuckerpunkt in Bewertungsfarbe',m.dots[3],rgb(m.sugar));
 check('Monatsbericht: Flüssigkeitspunkt blau',m.dots[7],rgb(B));
 // Tatsächliche Darstellung hell und dunkel: alle acht Zeilen
 await ev(d=>{view.log.alpha={[d]:[{id:'t1',meal:'mittag',name:'Probe',unit:'g',g:100,n:[2500,null,null,300,60,null,7,null]}]};},d);
 for(const scheme of ['light','dark']){
  await p.emulateMedia({colorScheme:scheme});
  const want=scheme==='dark'?REF:LIGHT;
  for(const view_ of ['tag','analyse']){
   await go(view_+'/'+d);
   await ev(d=>{view.log.alpha={[d]:[{id:'t1',meal:'mittag',name:'Probe',unit:'g',g:100,n:[2500,null,null,300,60,null,7,null]},{id:'t2',meal:'abend',name:'Probe 2',unit:'g',g:100,n:[null,200,80,null,null,null,null,100]}]};render()},d);
   const c=await p.evaluate(v=>{const rows=[...document.querySelectorAll(v==='tag'?'.homecard .hrow':'.arow')];return rows.map(x=>({icon:getComputedStyle(x.querySelector('.nic svg')).color,ab:x.querySelector('.ab')?getComputedStyle(x.querySelector('.ab')).color:null,abBg:x.querySelector('.ab')?getComputedStyle(x.querySelector('.ab')).backgroundColor:null,svgBg:getComputedStyle(x.querySelector('.nic svg')).backgroundColor,vis:x.getBoundingClientRect().height>0}))},view_);
   const keys=Object.keys(REF);
   check(`${scheme} · ${view_}: acht Zeilen sichtbar`,[c.length,c.every(x=>x.vis)],[8,true]);
   check(`${scheme} · ${view_}: Symbolfarben`,c.map(x=>x.icon),['kcal','f','c','sugar','fiber','p','salt','fluid'].map(k=>rgb(want[k])));
   if(view_==='analyse')check(`${scheme} · Analyse: Kürzel = Symbolfarbe`,c.map(x=>x.ab),c.map(x=>x.icon));
   const si=3, bg=c[si].svgBg;
   check(`${scheme} · ${view_}: Zucker weiß, im hellen Modus auf dunkler Fläche`,scheme==='light'?bg!=='rgba(0, 0, 0, 0)':bg==='rgba(0, 0, 0, 0)',true);
  }
  await p.screenshot({path:require('node:path').join(require('node:os').tmpdir(),`v69-farbkonzept-${scheme}.png`)});
 }
 await p.emulateMedia({colorScheme:'light'});
 // Einstellungen: feste Regel sichtbar, Speichern lässt gespeicherte Ampelwerte unberührt
 await ev(()=>{commit({t:'profile',p:person().id,profile:{amp:[70,85,100,120]},custom:{...(person().custom||{})}},true)});
 check('Vorher gespeicherte Ampelwerte vorhanden',await ev(()=>person().profile.amp),[70,85,100,120]);
 await go('bearbeiten');
 const txt=await p.locator('#profform').innerText();
 check('Einstellungen zeigen feste Balkenregel',[txt.includes('bis 80 % grün'),await p.locator('input[name=amp0]').count()],[true,0]);
 await p.locator('#profform button.primary').click();await p.waitForTimeout(150);
 check('Speichern klappt, alte Ampelwerte bleiben unverändert',await ev(()=>person().profile.amp),[70,85,100,120]);
}).catch(e=>{console.error(e);process.exitCode=1});
