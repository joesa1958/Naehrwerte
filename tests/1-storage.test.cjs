const run=require('./browser.cjs');
const doc=require('./data/naehrwerte.beispiel.json');
const op={t:'add',day:'2024-01-05',p:'alpha',e:{id:'migration',meal:'abend',name:'Test',g:null,n:[100,0,0,0,0,0,0,0],est:true}};
run('Speicher',async({ctx,p,check,state,ev,ready,add,url})=>{
 check('V57-Offenstand genau einmal übernommen',state.doc.log.alpha[op.day].length,1);
 check('Altwerte unverändert',state.doc.log.beta,doc.log.beta);
 await p.reload();await ready();check('Neustart ohne Doppelbuchung',state.rev,2);
 const second=await ctx.newPage();await second.goto(url);await second.waitForSelector('text=bereits geöffnet');
 check('K4 zweites Fenster gesperrt',await second.evaluate(()=>!writer));await second.close();
 check('K4 Person des Entwurfs bleibt gebunden',await ev(()=>{localStorage.setItem(LS+'who','"beta"');return who()}),'alpha');
 check('W2 falsche Version, Struktur und Datum gesperrt',await ev(()=>[ {...view,v:3},{...view,log:[]},{...view,log:{alpha:{'2025-02-29':[]}}}].every(x=>{try{Journal.validate(x);return false}catch{return true}})));
 check('W9 verschlüsselter Rundlauf und Fremdkonto',await ev(async()=>{
   const key='synthetische Pruefung',x=await Journal.seal(view,key,store.owner);
   if(JSON.stringify(await Journal.open(x,key,store.owner))!==JSON.stringify(view))return false;
   try{await Journal.open(x,key,'other');return false}catch{}
   x.data='AAAA'+x.data.slice(4);try{await Journal.open(x,key,store.owner);return false}catch{return true}
 }));
 check('W9 alten JSON-Export prüfen',await ev(async()=>JSON.stringify(await Journal.open(view))===JSON.stringify(view)));
 check('K2 Speicherfehler sichtbar, Stand rettbar',await ev(a=>{
   const write=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')};
   try{commit(a);clearTimeout(syncTimer);return !!$('#diskError')&&memoryOnly&&lsGet('journal').pending.length===0&&store.pending.length===1}
   finally{Storage.prototype.setItem=write}
 },add()));
 check('K2 erneute Speicherung',await ev(()=>persist()&&lsGet('journal').pending.length===1));
 check('K1 Trennen blockiert',await ev(()=>logout()===false&&connected()));
 check('K1 ungültige Sitzung behält Auftrag',await ev(async()=>{
   auth.access=null;tokenRequest=async()=>{throw Object.assign(Error(),{code:'invalid_grant'})};
   lsSet('health',{alpha:{}});lsSet('gutessenToken','dummy');
   try{await accessToken()}catch{}
   return !connected()&&lsGet('journal').pending.length===1&&!!document.querySelector('[data-act=backup]');
 }));
 check('W1 sensible Zwischenspeicher entfernt',await ev(()=>!lsGet('health')&&!lsGet('gutessenToken')&&!lsGet('refresh')));
 check('K1 anderes Konto bleibt gesperrt',await ev(async()=>{try{await bindAccount({account_id:'wrong'},true);return false}catch{return true}}));
 await ev(()=>{lsSet('refresh','mock');lsSet('who','alpha')});await p.reload();await ready();
 check('K1 Wiederanmeldung holt Auftrag nach',state.doc.log.alpha['2024-01-02'].length,1);
 state.doc=null;const before=state.puts.length;await ev(()=>sync());
 check('W2 keine automatische Neuerstellung',state.puts.length,before);
},{seed:{base:doc,rev:'r1',pending:[op]}}).catch(e=>{console.error(e);process.exitCode=1});
