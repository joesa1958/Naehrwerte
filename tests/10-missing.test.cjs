require('./browser.cjs')('Fehlende Werte',async({ev,check,entry})=>{
 const d='2024-06-11', a=entry('a'),b=entry('b');
 check('Leere Woche',await ev(()=>vHistory('2021-01-03').includes('Diese Woche noch nichts')));
 check('Foto ohne Angaben',await ev(()=>fotoRows({komponenten:[{name:'Probe unbekannt',gramm:100,kcal:150}]})[0].cn),[150,null,null,null,null,null,null,null]);
 a.n=[100,null,0,10,null,null,null,null];
 b.n=[100,3,0,12,4,0,.1,80];
 const data=await ev(({d,a,b})=>{
  view.log.alpha={[d]:[a]};
  const blank=sumVals([a]),result=[nutrientText(blank,'p',fmtG),nutrientText(blank,'f',fmtG),inGoal(d),nOf(a)[1],kcalCalc({p:'2',f:'',c:'3',fiber:'1'})];
  view.log.alpha[d].push(b);
  const mixed=dayVals(d);
  return [...result,nutrientText(mixed,'sugar',fmtK), ...[homeCard(d),vAnalyse(d),vHistory(d),vReport('2024-06'),vProtocol(d,d),previewRowsVals(d,entryVals(a)),fullNutGrid(mixed)].map(h=>h.includes('Unvollständig')&&h.includes('Zucker')),vProtocol(d,d).includes('<td>–</td>'),vReport('2024-06').includes('4*'),nutrientSourceHtml([a],d,'sugar',0,50).includes('>–</b>')];
 },{d,a,b});
 const expected=['–','0',false,null,null,'4*',false,...Array(9).fill(true)]; // V64: Tagesübersicht (Start) ohne Hinweis
 ['Unbekannt','Echte Null','Kein Erfolg bei unbekanntem Zucker','Bearbeitung','Keine stille kcal-Schätzung','Teilwert','Start','Analyse','Woche','Monat','Protokoll','Vorschau','Gruppe','Druck Einzelwert','Druck Schnitt','Quellen'].forEach((label,i)=>check(label,data[i],expected[i]));
}).catch(e=>{console.error(e);process.exitCode=1});
