// V68: Teilweise fehlende Einzelangaben färben Balken und Symbole nicht mehr grau – reguläre Farblogik auf die bekannte Summe.
// Ganz unbekannte Werte bleiben „–“ (Balken leer). Flüssigkeit immer blau. Nur synthetische Werte.
require('./browser.cjs')('Farben einheitlich',async({p,go,ev,check,entry})=>{
 const d='2024-06-13', a=entry('a'), b=entry('b'), w=entry('w');
 a.n=[2000,null,null,80,70,null,null,null];         // viel Zucker bekannt, Eiweiß/Fett/Ballaststoffe/Salz/Wasser unbekannt
 b.n=[null,3,10,0,null,40,.1,80];                        // kcal unbekannt, Ballaststoffe über Ziel
 w.unit='ml'; w.g=300; w.n=[0,0,0,0,0,0,0,null];
 const r=await ev(({d,a,b,w})=>{
  view.log.alpha={[d]:[a,b,w]};
  const g=goalsOf(), s=dayVals(d), box=document.createElement('div');
  box.innerHTML=homeCard(d);
  const home=Object.fromEntries([...box.querySelectorAll('.hrow')].map((x,i)=>[HOME_ORDER[i],{bar:x.querySelector('.track > span').getAttribute('style'),icon:x.querySelector('.nic svg').getAttribute('class')}]));
  const homeTxt=box.textContent;
  box.innerHTML=vAnalyse(d);
  const ana=Object.fromEntries([...box.querySelectorAll('.arow')].map(x=>[x.dataset.id,{bar:x.querySelector('.track > span').getAttribute('style'),ab:x.querySelector('.ab').getAttribute('class')}]));
  const anaTxt=box.textContent;
  const exp=k=>barColor(k,s[k],g[k]);
  return {home,ana,homeTxt,anaTxt,missing:{...s.missing},known:{...s.known},
   exp:Object.fromEntries(HOME_ORDER.map(k=>[k,exp(k)])),txt:Object.fromEntries(HOME_ORDER.map(k=>[k,textColor(exp(k))])),
   width:Object.fromEntries(HOME_ORDER.map(k=>[k,pctW(s[k],g[k])]))};
 },{d,a,b,w});
 check('Werte bleiben intern teilweise fehlend',['kcal','sugar','p','fiber'].map(k=>[r.missing[k],r.known[k]]),[[true,true],[true,true],[true,true],[true,true]]);
 check('Zucker über Ziel trotz Lücke: Ampelfarbe statt grau',[r.exp.sugar!=='var(--muted)',['#E0675A','#9E2419'].includes(r.exp.sugar)],[true,true]);
 check('Ballaststoffe erreicht trotz Lücke: grün',r.exp.fiber,'#6FB26A');
 for(const k of ['kcal','f','c','sugar','fiber','p','salt']){
  check(`Übersicht ${k}: reguläre Farbe, Breite unverändert`,[r.home[k].bar,r.home[k].icon],[`width:${r.width[k]}%;background:${r.exp[k]}`,`nc nc-${k}`]);
  check(`Analyse ${k}: reguläre Farbe`,[r.ana[k].bar,r.ana[k].ab],[`width:${r.width[k]}%;background:${r.exp[k]}`,`ab nc nc-${k}`]);
 }
 check('Flüssigkeit weiterhin blau',[r.home.fluid.bar.endsWith('#75BCE8'),r.ana.fluid.bar.endsWith('#75BCE8')],[true,true]);
 check('Keine grauen Balken (V69: auch ganz Unbekanntes ohne Grau)',Object.values(r.home).some(x=>x.bar.includes('--muted'))||Object.values(r.ana).some(x=>x.bar.includes('--muted')),false);
 check('Kalorienwarnung bleibt, keine Sternchen/Hinweise',[r.homeTxt.includes('Kalorien unvollständig'),r.anaTxt.includes('Kalorien unvollständig'),r.homeTxt.includes('*'),r.anaTxt.includes('*'),r.homeTxt.includes('nur bekannte Anteile')],[true,true,false,false,false]);
 // Ganz unbekannt: „–“, leerer Balken, neutral
 const u=await ev(d=>{const e={id:'u',meal:'mittag',name:'Probe leer',unit:'g',g:100,n:[50,null,null,null,null,null,null,null]};view.log.alpha={[d]:[e]};const box=document.createElement('div');box.innerHTML=homeCard(d);
  const row=[...box.querySelectorAll('.hrow')][HOME_ORDER.indexOf('sugar')];return [row.getAttribute('aria-label').startsWith('davon Zucker – von'),row.querySelector('.track > span').getAttribute('style')]},d);
 check('Ganz unbekannt bleibt „–“ mit leerem Balken',u,[true,'width:0%;background:transparent']);
 // Monatsbericht: Farbpunkt bei teilweise fehlenden Werten
 const m=await ev(d=>{view.log.alpha={[d]:[{id:'a',meal:'mittag',name:'Probe',unit:'g',g:100,n:[2000,null,null,80,70,null,null,null]}]};const box=document.createElement('div');box.innerHTML=vReport(d.slice(0,7));
  const row=[...box.querySelectorAll('tr')].find(t=>t.querySelectorAll('.dot').length);return row?[...row.querySelectorAll('.dot')].map(x=>x.style.backgroundColor):null},d);
 check('Monatsbericht: Punkte bei bekannten/teilweisen Werten farbig, ganz unbekannt leer',m&&[0,2,3].every(i=>m[i]&&m[i]!=='transparent')&&m[1]==='transparent',true);
 // Hell und dunkel: Seite rendert, Balken farbig
 for(const scheme of ['light','dark']){
  await p.emulateMedia({colorScheme:scheme});
  await go('tag/'+d);
  await ev(({d,a})=>{view.log.alpha={[d]:[a]};render()},{d,a});
  const c=await p.evaluate(()=>[...document.querySelectorAll('.homecard .hrow')].map(x=>getComputedStyle(x.querySelector('.track > span')).backgroundColor));
  check(`${scheme}: Zuckerbalken rot`,['rgb(224, 103, 90)','rgb(158, 36, 25)'].includes(c[3]),true);
 }
 await p.emulateMedia({colorScheme:'light'});
}).catch(e=>{console.error(e);process.exitCode=1});
