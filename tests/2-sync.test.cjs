const run=require('./browser.cjs');
run('Abgleich',async({state,check,ev,p,go,add,entry})=>{
 const d='2024-01-02';
 const save=a=>ev(async a=>{commit(a);clearTimeout(syncTimer);await sync()},a);
 const rows=()=>state.doc.log.alpha[d];
 state.doc.log.alpha[d]=[entry('remote')];state.rev++;
 await save(add('local'));
 check('K3 unabhängige Ergänzungen',rows().map(x=>x.id),['remote','local']);
 state.drop=true;await save(add('reply'));
 check('W10 fehlende Antwort lässt Auftrag offen',await ev(()=>store.pending.length),1);
 await ev(()=>sync());
 check('W10 verlorene Antwort ohne Duplikat',rows().filter(x=>x.id==='reply').length,1);
 check('W10 keine doppelten Zähler',await ev(a=>{
   a.e.food='f1';a.copy={id:'f1',name:'Probe',n:a.e.n};const x=emptyDoc();
   applyOp(x,a);applyOp(x,a);return x.foods.f1.used;
 },add()),1);
 const prev=await ev(()=>store.lastSync);state.conflict=true;
 await save(add('retry'));
 check('W10 vier Konflikte ohne Erfolgsmeldung',await ev(()=>[store.status,store.pending.length,store.lastSync]),['err',1,prev]);
 state.conflict=false;await ev(()=>sync());check('W10 erneuter Versuch',rows().at(-1).id,'retry');
 state.offline=true;await save(add('offline'));
 check('W11 Netzfehler speichert lokal',await ev(()=>lsGet('journal').pending.length),1);
 state.offline=false;await ev(()=>sync());check('W11 erneuter Abgleich',rows().at(-1).id,'offline');
 check('K3 Verschieben, Löschen, Feldkonflikt in beiden Richtungen',await ev(day=>{
   const base=clone(view);
   const actions=[{t:'del'},{t:'set',patch:{g:22}},{t:'set',patch:{g:99}},{t:'set',patch:{},moveTo:'2024-01-03'}].map(o=>({...o,p:'alpha',day,id:'local'}));
   for(const a of actions)for(const b of actions){
     if(a===b)continue;
     const other=clone(base);applyOp(other,a);
     try{reconcile(base,other,[b]);return false}catch{}
   }return true
 },d));
 state.doc.log.alpha[d]=rows().filter(x=>x.id!=='local');state.rev++;
 await save({t:'set',day:d,id:'local',p:'alpha',patch:{g:99}});
 check('K3 gelöschtes Ziel bleibt als Konflikt lokal',await ev(()=>[store.blocked,lsGet('journal').pending.length]),[true,1]);
 const rev=state.rev;await ev(()=>sync());check('K3 keine heimliche Konfliktauflösung',state.rev,rev);
 await go('einstellungen');check('K3 Konflikt sichtbar',await p.locator('[data-act=resolve]').isVisible());
}).catch(e=>{console.error(e);process.exitCode=1});
