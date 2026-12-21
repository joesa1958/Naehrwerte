// V64: Tagesübersicht ohne Unvollständig-Hinweis und ohne Sternchen. Rechnung, Farben und Detailansichten unverändert. Nur synthetische Werte.
require('./browser.cjs')('Tagesübersicht kompakt',async({p,go,ev,check,entry,state})=>{
 const d='2024-06-11', a=entry('a'), b=entry('b'), w=entry('w');
 a.n=[100,null,0,10,null,null,null,null];            // Eiweiß, Zucker, Ballaststoffe, Salz, Wasser unbekannt
 b.n=[100,3,0,12,4,0,.1,80];
 w.unit='ml'; w.g=300; w.n=[0,0,0,0,0,0,0,null];     // Getränk mit unbekanntem Wasserwert
 const r=await ev(({d,a,b,w})=>{
  view.log.alpha={[d]:[a,b,w]};
  const s=dayVals(d), h=homeCard(d);
  const box=document.createElement('div'); box.innerHTML=h; const txt=box.textContent;
  const water=box.querySelector('.hwater').textContent;
  const colors=[...box.querySelectorAll('.hrow .track > span')].map(x=>x.getAttribute('style'));
  const expectColors=HOME_ORDER.map(k=>{const c=s.missing[k]&&!s.known[k]&&k!=='fluid'?'var(--muted)':barColor(k,s[k],goalsOf()[k]);return `width:${pctW(s[k],goalsOf()[k])}%;background:${c}`});
  return {txt,water,colors,expectColors,missing:{...s.missing},known:{...s.known},sugar:s.sugar,fluidRaw:s.fluid,
   analyse:vAnalyse(d).includes('Unvollständig'),star:nutrientText(s,'sugar',fmtK),
   aria:[...box.querySelectorAll('.hrow')].map(x=>x.getAttribute('aria-label'))};
 },{d,a,b,w});
 check('Kein Hinweis „Unvollständig“',[r.txt.includes('Unvollständig'),r.txt.includes('nur bekannte Anteile'),r.txt.includes('– unbekannt')],[false,false,false]);
 check('Keine Sternchen in der Übersicht',[r.txt.includes('*'),r.aria.some(x=>x.includes('*'))],[false,false]);
 check('Flüssigkeitsbilanz ohne Sternchen, bekannte Anteile als Zahl',r.water,'0,3 l getrunken + 0,08 l aus Essen = 0,38 / '+r.water.split(' / ')[1]);
 check('Fehlende Werte bleiben intern fehlend',[r.missing.sugar,r.known.sugar,r.missing.fluid,r.known.fluid],[true,true,true,true]);
 check('Balkenfarben wie bisher (seit V68 nur ganz unbekannt neutral, Flüssigkeit immer blau)',r.colors,r.expectColors);
 check('V65: auch Analyse ohne Hinweis und Sternchen',[r.analyse,r.star],[false,'4']);
 // Ganz unbekannt: „–“, nie 0
 const u=await ev(d=>{const e={id:'u',meal:'mittag',name:'Probe leer',unit:'g',g:100,n:[50,null,null,null,null,null,null,null]};view.log.alpha={[d]:[e]};const box=document.createElement('div');box.innerHTML=homeCard(d);return [box.querySelector('.hwater').textContent.includes('+ – l aus Essen = –'),[...box.querySelectorAll('.hrow')].find(x=>x.getAttribute('aria-label').startsWith('davon Zucker')).getAttribute('aria-label').startsWith('davon Zucker – von')]},d);
 check('Ganz unbekannt bleibt „–“',u,[true,true]);
 // Platz: Karte wird kleiner
 await go('tag/'+d);
 await ev(d=>{view.log.alpha={[d]:[{id:'a',meal:'mittag',name:'Probe',unit:'g',g:100,n:[100,null,0,10,null,null,null,null]}]};render()},d);
 const hNow=await p.locator('.homecard').evaluate(x=>x.getBoundingClientRect().height);
 const hOld=await p.locator('.homecard').evaluate(x=>{x.querySelector('.hwater').insertAdjacentHTML('beforebegin','<span class="incomplete">Unvollständig · Eiweiß, Zucker, Ballaststoffe, Salz, Flüssigkeit<br>– unbekannt · * nur bekannte Anteile</span>');return x.getBoundingClientRect().height});
 check('Übersicht kompakter',hNow<hOld-10,true);
}).catch(e=>{console.error(e);process.exitCode=1});
