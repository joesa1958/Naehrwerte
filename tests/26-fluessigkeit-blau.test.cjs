// V67: Flüssigkeitsbalken und Tropfen immer blau – unabhängig von Zielerreichung und Vollständigkeit. Nur synthetische Werte.
require('./browser.cjs')('Flüssigkeit blau',async({p,go,ev,check,entry})=>{
 const d='2024-06-12', a=entry('a'), w=entry('w');
 a.n=[100,null,0,10,null,null,null,null];            // Wasser unbekannt
 w.unit='ml'; w.g=300; w.n=[0,0,0,0,0,0,0,null];     // Getränk mit unbekanntem Wasserwert
 const blue='#75BCE8';
 const r=await ev(({d,a,w,blue})=>{
  const box=document.createElement('div'), g=goalsOf();
  view.log.alpha={[d]:[a,w]};
  const s=dayVals(d);
  box.innerHTML=homeCard(d);
  const home=box.querySelector('.hrow:last-of-type');
  box.innerHTML=vAnalyse(d);
  const ana=[...box.querySelectorAll('.arow')].find(x=>x.dataset.id==='fluid');
  // Ziel überschritten: bleibt blau statt grün
  const big={...w,id:'big',g:g.fluid*1000*2,n:[0,0,0,0,0,0,0,100]};
  view.log.alpha={[d]:[big]};
  const s2=dayVals(d);
  box.innerHTML=homeCard(d);
  const homeFull=[...box.querySelectorAll('.hrow')].pop();
  return {
   missing:s.missing.fluid,
   homeBar:home.querySelector('.track > span').style.backgroundColor,
   homeIcon:home.querySelector('.nic').getAttribute('style'),
   homeSvg:home.querySelector('.nic svg').getAttribute('class'),
   anaBar:ana.querySelector('.track > span').style.backgroundColor,
   anaAb:ana.querySelector('.ab').getAttribute('style'),
   fullPct:s2.fluid>=g.fluid,
   fullBar:homeFull.querySelector('.track > span').style.backgroundColor,
   colors:[barColor('fluid',0,2),barColor('fluid',1,2),barColor('fluid',5,2),fillColor({missing:{fluid:true},fluid:1},'fluid',{fluid:2})],
   others:[fillColor({missing:{sugar:true},known:{},sugar:0},'sugar',{sugar:50}),barColor('fiber',31,30),barColor('fiber',20,30),barColor('kcal',110,100)],
   width:[Math.round(pctW(s.fluid,g.fluid)*1000),Math.round(parseFloat(home.querySelector('.track > span').style.width)*1000)]
  };
 },{d,a,w,blue});
 const rgb='rgb(117, 188, 232)';
 check('Fehlender Wasserwert bleibt intern fehlend',r.missing,true);
 check('Tagesübersicht: Balken blau trotz fehlender Werte',r.homeBar,rgb);
 check('Tagesübersicht: Tropfen blau (seit V69 Themenfarbe)',[r.homeIcon,r.homeSvg],[null,'nc nc-fluid']);
 check('Analyse: Balken blau, Kürzel in Themenfarbe',[r.anaBar,r.anaAb],[rgb,null]);
 check('Ziel erreicht: weiterhin blau',[r.fullPct,r.fullBar],[true,rgb]);
 check('barColor Flüssigkeit immer blau',r.colors,[blue,blue,blue,blue]);
 check('Andere Werte nach V70-Bewertung',r.others,['transparent','#6FB26A','#E4CB51','#E0675A']);
 check('Balkenbreite unverändert',r.width[1],r.width[0]);
 // Echte Darstellung hell und dunkel: Tropfen in Blau der Getränketasten
 for(const scheme of ['light','dark']){
  await p.emulateMedia({colorScheme:scheme});
  await go('tag/'+d);
  await ev(d=>{view.log.alpha={[d]:[{id:'w',meal:'mittag',name:'Wasser',unit:'ml',g:300,n:[0,0,0,0,0,0,0,null]}]};render()},d);
  const c=await p.evaluate(()=>{
   const row=[...document.querySelectorAll('.homecard .hrow')].pop(), btn=document.querySelector('.dsize');
   return {icon:getComputedStyle(row.querySelector('.nic svg')).color,bar:getComputedStyle(row.querySelector('.track > span')).backgroundColor,btn:btn&&getComputedStyle(btn).color};
  });
  check(`${scheme}: Tropfen blau (Themenfarbe)`,c.icon,scheme==='dark'?'rgb(117, 188, 232)':'rgb(79, 168, 222)');
  check(`${scheme}: Balken blau`,c.bar,rgb);
 }
 await p.emulateMedia({colorScheme:'light'});
}).catch(e=>{console.error(e);process.exitCode=1});
