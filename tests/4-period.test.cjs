require('./browser.cjs')('Zeiträume und Health',async({ev,state,check,add,entry})=>{
 check('K8 Sprung auf Pausentag',await ev(a=>{
   const d='2024-02-29',p=who();
   applyOp(view,a);applyOp(view,{t:'pause',p,day:d,on:true});
   applyOp(view,{t:'set',p,day:a.day,id:a.e.id,patch:{g:400},moveTo:d});
   return [counts(d),isPause(d),dayVals(d).kcal,vReport('2024-02').includes('400</td>'),vProtocol(d,d).includes('Schnitt je Tag (1 Tag)')];
 },add('pause','alpha','2024-02-28')),[true,false,400,true,true]);
 check('W3 Tages-, Wochen- und Monatsmittel',await ev(a=>{
   const txt=html=>new DOMParser().parseFromString(html,'text/html').body.textContent.replace(/\s+/g,' ');
   for(const [i,kcal] of [200,500,800].entries()){
     const e={...a.e,id:'id'+i,n:[kcal,10,i?10:8,i?40:20,6,3,.4,50]};
     applyOp(view,{...a,e,day:dadd(a.day,i)});
   }
   person().custom.kcal=2000;
   const week=txt(vHistory('2024-01-07'));
   return [!week.includes('NaN'),week.includes('4.500'),week.includes('500kcal9,3Fett g33,3KH g'),txt(vReport('2024-01')).includes('Schnitt500933'),txt(vProtocol('2024-01-01','2024-01-07')).includes('5009,333,3')];
 },add()),[true,true,true,true,true]);
 for(const days of [399,400,401,730]){
  check('K9 Zeitraum '+days,await ev(({days,a})=>{
    const d=dadd(a.day,days-1),e={...a.e,id:'id'+days,name:'Endprobe'+days};
    applyOp(view,{...a,day:d,e});
    return vProtocol(a.day,d).includes(e.name);
  },{days,a:add('period','alpha','2020-01-01')}));
 }
 check('K9 klare Grenze',await ev(()=>vProtocol('2000-01-01','2020-01-01').includes('3.660')));
 check('Kalender',await ev(()=>[dadd('2024-02-29',1),dadd('2026-03-29',1),dadd('2026-10-25',1),isDay('2026-02-29')]),['2024-03-01','2026-03-30','2026-10-26',false]);
 await ev(()=>{view=computeView()});
 check('W7 unklare Messungen abgewiesen',await ev(()=>['Energie: 418 kJ','Energie: 75 kcal Gewicht: 145 lb','Energie: 12:30 75','Energie: 1.234 kcal','Energie:',''].every(s=>{try{healthFromText(s,new Date());return false}catch{return true}})));
 check('W7 Mitternacht Berlin',await ev(()=>healthFromText('Energie: 11 kcal 12 kcal\nGewicht: 70,2 kg',new Date('2024-02-28T23:01:00Z')).date),'2024-02-29');
 check('W7 JSON falsche Person',await ev(()=>{try{healthJson({date:dkey(),activeKcal:200,profileId:'beta'},'alpha');return false}catch{return true}}));
 const path='/naehrwerte-health-alpha.txt';
 state.health[path]='Energie: 120\n85\n210.5\nGewicht: 84.7';
 await ev(async()=>{await loadHealth();await loadHealth()});
 check('W7 Wiederholung ohne Verdopplung',await ev(()=>[health.alpha.activeKcal,health.alpha.weightKg,!health.beta]),[416,84.7,true]);
 state.health[path]='';await ev(()=>loadHealth());
 check('W7 unterbrochene Datei behält Wert',await ev(()=>health.alpha.activeKcal===416&&!!healthWarning.alpha));
 state.health[path]='Energie: 125';await ev(()=>loadHealth());
 check('W7 fehlendes Gewicht',await ev(()=>[health.alpha.activeKcal,health.alpha.weightKg]),[125,84.7]);
 check('W7 manuelles Gewicht am gleichen Tag',await ev(()=>{applyOp(view,{t:'weight',p:'alpha',day:dkey(),kg:72});return currentKg(person())}),72);
 await ev(async()=>{view=computeView();clearTimeout(statusT);statusLast.clear();await sendStatuses()});
 const puts=()=>state.puts.filter(x=>x.a.path.includes('-status-'));
 check('W8 getrennte Statusdateien',new Set(puts().map(x=>x.a.path)).size,2);
 check('W8 nur bestätigter Stand',puts().every(x=>x.a.strict_conflict&&x.doc.sourceRev==='r1'));
 const before=puts().length;await ev(()=>sendStatuses());check('W8 keine Wiederholung',puts().length,before);
 check('W8 Fehler und Wiederanlauf',await ev(async()=>{
   const save=dbxPutJson;statusLast.clear();dbxPutJson=async()=>{throw Error('offline')};
   await sendStatuses();const failed=statusErrors.size;
   dbxPutJson=save;await sendStatuses();return [failed,statusErrors.size];
 }),[2,0]);
 state.rev++;const n=puts().length;await ev(async()=>{statusLast.clear();await sendStatuses()});check('W8 überholte Revision blockiert',puts().length,n);
}).catch(e=>{console.error(e);process.exitCode=1});
